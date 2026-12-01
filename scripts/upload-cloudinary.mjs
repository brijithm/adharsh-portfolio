#!/usr/bin/env node
/**
 * Automated Cloudinary Uploader & Manifest Generator for Adharsh's Portfolio.
 *
 * Features:
 * - Loads credentials safely from `.env.local` / `.env` / process.env (never exposes secrets in src/)
 * - Recursively discovers `.mp4` files in `./Works/`
 * - Prefers matching optimized files in `./Works_Compressed/` when present, otherwise uploads from `./Works/`
 * - Generates predictable public IDs: `adharsh-portfolio/<category-slug>/<file-slug>`
 * - Deduplicates against existing Cloudinary resources + manifest (use `--force` to overwrite)
 * - Uses chunked `upload_large` (20 MB chunks) with progress reporting & 3x exponential retry
 * - Supports `--dry-run` to audit/discover all assets without uploading
 * - Outputs complete manifest to `src/data/cloudinaryManifest.json`
 *
 * Usage:
 *   node scripts/upload-cloudinary.mjs --dry-run
 *   node scripts/upload-cloudinary.mjs
 *   node scripts/upload-cloudinary.mjs --force
 */

import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { CURATED_WORKS_FILES } from '../src/data/curatedMedia.js';

const require = createRequire(import.meta.url);
const cjsHttps = require('node:https');

const ROOT = process.cwd();
const WORKS_DIR = path.resolve(ROOT, 'Works');
const COMPRESSED_DIR = path.resolve(ROOT, 'Works_Compressed');
const MANIFEST_PATH = path.resolve(ROOT, 'src/data/cloudinaryManifest.json');
const VIDEO_EXTS = new Set(['.mp4']);

const RAW_ARGS = process.argv.slice(2);
const ARGS = new Set(RAW_ARGS);
const DRY_RUN = ARGS.has('--dry-run');
const FORCE = ARGS.has('--force');

function getArgValue(flag) {
  const pref = `${flag}=`;
  const eqArg = RAW_ARGS.find((a) => a.startsWith(pref));
  if (eqArg) return eqArg.slice(pref.length);
  const idx = RAW_ARGS.indexOf(flag);
  if (idx >= 0 && RAW_ARGS[idx + 1] && !RAW_ARGS[idx + 1].startsWith('--')) {
    return RAW_ARGS[idx + 1];
  }
  return null;
}

const ONLY_FILTER = getArgValue('--only');

// Load .env / .env.local cleanly without extra dependencies
function loadEnvFiles() {
  for (const fname of ['.env.local', '.env']) {
    const fpath = path.resolve(ROOT, fname);
    if (!fs.existsSync(fpath)) continue;
    const lines = fs.readFileSync(fpath, 'utf8').split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

const slugify = (str) =>
  String(str || '')
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

function discoverWorksVideos(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];

  function walk(current) {
    const entries = fs.readdirSync(current, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      const full = path.join(current, ent.name);
      if (ent.isDirectory()) {
        walk(full);
      } else if (ent.isFile() && VIDEO_EXTS.has(path.extname(ent.name).toLowerCase())) {
        const rel = path.relative(ROOT, full).replace(/\\/g, '/');
        const relFromWorks = path.relative(WORKS_DIR, full).replace(/\\/g, '/');
        const category = relFromWorks.includes('/') ? relFromWorks.split('/')[0] : 'General';
        const origStat = fs.statSync(full);

        // Prefer matching optimized file under Works_Compressed/ when present and non-empty
        const compressedAbs = path.resolve(COMPRESSED_DIR, relFromWorks);
        let hasCompressed = false;
        let compressedStat = null;
        if (fs.existsSync(compressedAbs)) {
          const st = fs.statSync(compressedAbs);
          if (st.isFile() && st.size > 0) {
            hasCompressed = true;
            compressedStat = st;
          }
        }

        const uploadAbsPath = hasCompressed ? compressedAbs : full;
        const sourcePath = hasCompressed
          ? path.relative(ROOT, compressedAbs).replace(/\\/g, '/')
          : rel;
        const bytes = hasCompressed ? compressedStat.size : origStat.size;

        results.push({
          absPath: uploadAbsPath,
          originalAbsPath: full,
          relativePath: rel,
          sourcePath,
          sourceType: hasCompressed ? 'compressed' : 'original',
          category,
          originalFilename: ent.name,
          bytes,
          originalBytes: origStat.size,
          publicId: `adharsh-portfolio/${slugify(category)}/${slugify(ent.name)}`,
        });
      }
    }
  }

  walk(dir);
  return results;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mb = (bytes) => (bytes / (1024 * 1024)).toFixed(1);

const SENSITIVE_HEADER_KEYS = new Set([
  'authorization',
  'proxy-authorization',
  'cookie',
  'set-cookie',
  'x-api-key',
  'api-key',
  'api_key',
  'api-secret',
  'api_secret',
]);

function sanitizeHeaders(headers) {
  if (!headers || typeof headers !== 'object') return {};
  const clean = {};
  for (const [k, v] of Object.entries(headers)) {
    const lower = k.toLowerCase();
    if (SENSITIVE_HEADER_KEYS.has(lower)) continue;
    clean[lower] = Array.isArray(v) ? v.join(', ') : String(v);
  }
  return clean;
}

function redactSecrets(text, secrets = []) {
  let out = String(text ?? '');
  for (const s of secrets) {
    if (s && s.length >= 4) {
      out = out.split(s).join('[REDACTED]');
    }
  }
  out = out.replace(/(Authorization|Basic|Bearer)\s+[^\s,;]+/gi, '$1 [REDACTED]');
  out = out.replace(/(api_key|api_secret|signature)=([^&\s]+)/gi, '$1=[REDACTED]');
  return out;
}

function extractErrorDetails(err) {
  const nested = err?.error && typeof err.error === 'object' ? err.error : null;
  const rawHeaders = err?.response?.headers || err?.headers || nested?.headers || {};
  const headers = sanitizeHeaders(rawHeaders);

  const message = err?.message || nested?.message || (typeof err === 'string' ? err : 'Unknown error');
  const httpCode = err?.http_code ?? nested?.http_code ?? err?.statusCode ?? err?.response?.status ?? null;
  const name = err?.name || nested?.name || null;

  let responseBody = err?.response?.data ?? err?.response?.body ?? err?.body ?? null;
  if (!responseBody && nested) {
    const { message: nMsg, http_code: nCode, name: nName, request_id: nReq } = nested;
    responseBody = {
      error: {
        ...(nMsg ? { message: nMsg } : {}),
        ...(nName ? { name: nName } : {}),
        ...(nCode != null ? { http_code: nCode } : {}),
        ...(nReq ? { request_id: nReq } : {}),
      },
    };
  }

  const cldError = headers['x-cld-error'] || null;
  const requestId =
    err?.request_id ||
    nested?.request_id ||
    headers['x-request-id'] ||
    headers['x-cld-request-id'] ||
    headers['cf-ray'] ||
    null;

  return { message, httpCode, name, cldError, requestId, headers, responseBody };
}

function pickDiagnosticHeaders(headers) {
  const relevantPrefixes = ['x-cld-', 'x-request-id', 'x-featureratelimit-', 'cf-ray', 'retry-after', 'server', 'date', 'content-type', 'via', 'x-cache'];
  const picked = {};
  for (const [k, v] of Object.entries(headers || {})) {
    const lower = k.toLowerCase();
    if (relevantPrefixes.some((p) => lower === p || lower.startsWith(p))) {
      picked[lower] = v;
    }
  }
  return picked;
}

// Cloudinary's uploader.js discards HTTP body & headers for status codes outside [200,400,401,404,420,429,500]
// (including 403). Passively tap CJS https responses >= 400 during the upload call without altering any request data.
async function runWithHttpErrorCapture(fn) {
  const origRequest = cjsHttps.request;
  let lastFailure = null;

  cjsHttps.request = function diagnosticHttpsRequest(...args) {
    const req = origRequest.apply(this, args);
    req.once('response', (res) => {
      if (!res?.statusCode || res.statusCode < 400) return;
      const headers = sanitizeHeaders(res.headers);
      let rawBody = '';
      let settled = false;
      let resolveBody;
      const bodyPromise = new Promise((resolve) => {
        resolveBody = resolve;
      });
      const finish = () => {
        if (settled) return;
        settled = true;
        let parsedBody = rawBody || null;
        try {
          if (rawBody) parsedBody = JSON.parse(rawBody);
        } catch {
          parsedBody = rawBody || null;
        }
        resolveBody({
          statusCode: res.statusCode,
          cldError: headers['x-cld-error'] || null,
          requestId: headers['x-request-id'] || headers['x-cld-request-id'] || headers['cf-ray'] || null,
          headers: pickDiagnosticHeaders(headers),
          body: parsedBody,
        });
      };
      res.on('data', (chunk) => {
        if (rawBody.length < 16384) rawBody += chunk.toString('utf8');
      });
      res.once('end', finish);
      res.once('close', finish);
      setTimeout(finish, 1500).unref();
      lastFailure = { bodyPromise };
    });
    return req;
  };

  try {
    return await fn();
  } catch (err) {
    let capturedHttp = null;
    if (lastFailure?.bodyPromise) {
      capturedHttp = await lastFailure.bodyPromise;
    }
    throw { err, capturedHttp };
  } finally {
    cjsHttps.request = origRequest;
  }
}

function logCloudinaryDiagnostics(err, capturedHttp, secrets = []) {
  const details = extractErrorDetails(err);
  const red = (v) => redactSecrets(typeof v === 'string' ? v : JSON.stringify(v, null, 2), secrets);

  const cldError = details.cldError || capturedHttp?.cldError || null;
  const requestId = details.requestId || capturedHttp?.requestId || null;
  const diagHeaders = {
    ...pickDiagnosticHeaders(details.headers),
    ...(capturedHttp?.headers || {}),
  };
  const responseBody = details.responseBody || capturedHttp?.body || null;

  console.error('    ✗ Cloudinary Error Diagnostics:');
  console.error(`      error.message:   ${red(details.message)}`);
  console.error(`      error.http_code: ${details.httpCode ?? capturedHttp?.statusCode ?? 'N/A'}`);
  console.error(`      error.name:      ${details.name ?? 'N/A'}`);

  if (cldError) {
    console.error(`      X-Cld-Error:     ${red(cldError)}`);
  }

  if (requestId) {
    console.error(`      Request ID:      ${red(requestId)}`);
  }

  if (Object.keys(diagHeaders).length > 0) {
    console.error(`      Headers:         ${red(JSON.stringify(diagHeaders))}`);
  }

  if (responseBody) {
    const bodyMsg =
      typeof responseBody === 'object' && responseBody?.error?.message
        ? responseBody.error.message
        : null;
    if (bodyMsg) {
      console.error(`      Body error.msg:  ${red(bodyMsg)}`);
    }
    console.error(`      Response body:   ${red(responseBody)}`);
  }

  return { details, cldError, requestId, responseBody };
}

async function checkRemoteExists(cloudinary, publicId) {
  try {
    const res = await cloudinary.api.resource(publicId, { resource_type: 'video' });
    return res;
  } catch (err) {
    const code = err?.error?.http_code || err?.http_code;
    if (code === 404) return null;
    throw err;
  }
}

async function uploadWithRetry(cloudinary, file, ctx, maxAttempts = 3) {
  const { apiKey, apiSecret } = ctx;
  const secrets = [apiKey, apiSecret];

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const t0 = Date.now();
      const result = await runWithHttpErrorCapture(
        () =>
          new Promise((resolve, reject) => {
            cloudinary.uploader.upload_large(
              file.absPath,
              {
                resource_type: 'video',
                public_id: file.publicId,
                overwrite: FORCE,
                invalidate: FORCE,
                unique_filename: false,
                use_filename: false,
                chunk_size: 20 * 1024 * 1024, // 20 MB chunks for large videos
                timeout: 600000,
              },
              (err, res) => {
                if (err) reject(err);
                else resolve(res);
              }
            );
          })
      );
      const elapsedSec = ((Date.now() - t0) / 1000).toFixed(1);
      return { ok: true, result, elapsedSec };
    } catch (wrapped) {
      const err = wrapped?.err ?? wrapped;
      const capturedHttp = wrapped?.capturedHttp ?? null;
      const details = extractErrorDetails(err);
      const httpCode = details.httpCode ?? capturedHttp?.statusCode ?? null;
      // Do not retry non-transient 4xx plan/size/auth errors
      if (httpCode && httpCode >= 400 && httpCode < 500 && httpCode !== 429) {
        const logged = logCloudinaryDiagnostics(err, capturedHttp, secrets);
        const bodyMsg =
          typeof logged.responseBody === 'object' && logged.responseBody?.error?.message
            ? logged.responseBody.error.message
            : null;
        const summaryMsg = bodyMsg || logged.cldError || details.message;
        return {
          ok: false,
          error: redactSecrets(`${summaryMsg} (HTTP ${httpCode}${logged.requestId ? `, req=${logged.requestId}` : ''})`, secrets),
        };
      }
      if (attempt < maxAttempts) {
        const waitMs = attempt * 3000;
        console.log(`    ↻ Retry ${attempt}/${maxAttempts - 1} in ${waitMs / 1000}s (${redactSecrets(details.message, secrets)})`);
        await sleep(waitMs);
      } else {
        const logged = logCloudinaryDiagnostics(err, capturedHttp, secrets);
        const bodyMsg =
          typeof logged.responseBody === 'object' && logged.responseBody?.error?.message
            ? logged.responseBody.error.message
            : null;
        const summaryMsg = bodyMsg || logged.cldError || details.message;
        return { ok: false, error: redactSecrets(summaryMsg, secrets) };
      }
    }
  }
  return { ok: false, error: 'Unknown upload failure' };
}

async function main() {
  loadEnvFiles();

  if (!fs.existsSync(WORKS_DIR)) {
    console.error(`ERROR: Expected Works/ directory not found at: ${WORKS_DIR}`);
    process.exit(1);
  }

  const discovered = discoverWorksVideos(WORKS_DIR);
  const files = ONLY_FILTER
    ? discovered.filter(
        (f) =>
          f.relativePath.toLowerCase() === ONLY_FILTER.replace(/\\/g, '/').toLowerCase() ||
          f.relativePath.toLowerCase().includes(ONLY_FILTER.replace(/\\/g, '/').toLowerCase())
      )
    : discovered;

  if (ONLY_FILTER && files.length === 0) {
    console.error(`ERROR: No MP4 in Works/ matched --only "${ONLY_FILTER}"`);
    process.exit(1);
  }
  const pathToCuratedKey = Object.fromEntries(
    Object.entries(CURATED_WORKS_FILES).map(([key, rel]) => [rel.replace(/\\/g, '/'), key])
  );
  const discoveredPathSet = new Set(discovered.map((f) => f.relativePath));
  const missingCurated = Object.entries(CURATED_WORKS_FILES).filter(
    ([, rel]) => !discoveredPathSet.has(rel.replace(/\\/g, '/'))
  );

  let existingManifest = { assets: [], byPath: {}, byKey: {} };
  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      existingManifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    } catch {
      existingManifest = { assets: [], byPath: {}, byKey: {} };
    }
  }

  const compressedCount = files.filter((f) => f.sourceType === 'compressed').length;
  const originalCount = files.length - compressedCount;

  console.log(`\nDiscovered ${files.length} MP4 file(s) in Works/`);
  console.log(
    `Source selection: ${compressedCount} from Works_Compressed/ [COMPRESSED], ${originalCount} from Works/ [ORIGINAL]`
  );
  console.log(
    `curatedMedia.js verification: ${Object.keys(CURATED_WORKS_FILES).length - missingCurated.length}/${Object.keys(CURATED_WORKS_FILES).length} curated path(s) present on disk`
  );
  if (missingCurated.length > 0) {
    for (const [key, rel] of missingCurated) {
      console.warn(`  ! Missing curated file: ${key} -> ${rel}`);
    }
  }
  console.log('');

  if (DRY_RUN) {
    files.forEach((f, idx) => {
      const key = pathToCuratedKey[f.relativePath] || '(unmapped in curatedMedia)';
      const srcTag = f.sourceType === 'compressed' ? 'COMPRESSED' : 'ORIGINAL';
      const cached = existingManifest.byPath?.[f.relativePath];
      const willSkip =
        !FORCE &&
        cached &&
        (cached.status === 'uploaded' || cached.status === 'skipped') &&
        cached.bytes === f.bytes &&
        cached.secureUrl;
      const actionTag = FORCE ? 'FORCE UPLOAD' : willSkip ? 'SKIP (manifest)' : 'UPLOAD';
      console.log(
        `[${String(idx + 1).padStart(2, '0')}/${files.length}] [${actionTag}] [${srcTag}] ${f.sourcePath} (${mb(f.bytes)} MB) -> ${f.publicId}  [${key}]`
      );
    });
    console.log('\n=== Dry Run Summary ===');
    console.log(`Discovered: ${files.length}`);
    console.log(`Compressed (Works_Compressed/): ${compressedCount}`);
    console.log(`Original   (Works/):            ${originalCount}`);
    console.log('--dry-run complete. No files uploaded.');
    return;
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.VITE_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    console.error('Missing Cloudinary credentials.');
    console.error('Create `.env.local` (see `.env.example`) with:');
    console.error('  VITE_CLOUDINARY_CLOUD_NAME=...');
    console.error('  CLOUDINARY_CLOUD_NAME=...');
    console.error('  CLOUDINARY_API_KEY=...');
    console.error('  CLOUDINARY_API_SECRET=...');
    process.exit(1);
  }

  const { v2: cloudinary } = await import('cloudinary');
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
    hide_sensitive: true,
    debug: true,
  });

  const secrets = [apiKey, apiSecret];
  const uploadCtx = { cloudName, apiKey, apiSecret };

  const assets = [];
  const byKey = {};
  const byPath = {};
  let uploaded = 0;
  let skipped = 0;
  let failed = 0;

  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const curatedKey = pathToCuratedKey[f.relativePath] || null;
    const prefix = `[${String(i + 1).padStart(2, '0')}/${files.length}]`;

    // Check existing manifest or remote Cloudinary asset to skip duplicates safely
    const cached = existingManifest.byPath?.[f.relativePath];
    let remote = null;
    if (!FORCE) {
      if (
        cached &&
        (cached.status === 'uploaded' || cached.status === 'skipped') &&
        cached.bytes === f.bytes &&
        cached.secureUrl &&
        cached.cloudName === cloudName
      ) {
        remote = cached;
      } else {
        try {
          const res = await checkRemoteExists(cloudinary, f.publicId);
          if (res && res.secure_url) {
            remote = {
              secureUrl: res.secure_url,
              duration: res.duration ?? null,
              width: res.width ?? null,
              height: res.height ?? null,
            };
          }
        } catch (err) {
          const d = extractErrorDetails(err);
          console.warn(
            `${prefix} Warning: remote check failed for ${f.publicId} (HTTP ${d.httpCode ?? 'N/A'}, ${d.name ?? 'Error'}${d.requestId ? `, req=${d.requestId}` : ''}: ${redactSecrets(d.message, secrets)}); attempting upload.`
          );
          if (d.cldError) console.warn(`    X-Cld-Error: ${redactSecrets(d.cldError, secrets)}`);
        }
      }
    }

    let entry;
    const srcTag = f.sourceType === 'compressed' ? 'COMPRESSED' : 'ORIGINAL';
    if (remote) {
      skipped++;
      console.log(`${prefix} SKIP (exists) [${srcTag}]: ${f.sourcePath} (${mb(f.bytes)} MB) -> ${f.publicId}`);
      entry = {
        curatedKey,
        originalFilename: f.originalFilename,
        relativePath: f.relativePath,
        sourcePath: f.sourcePath,
        sourceType: f.sourceType,
        category: f.category,
        cloudName,
        publicId: f.publicId,
        secureUrl: remote.secureUrl,
        duration: remote.duration ?? null,
        width: remote.width ?? null,
        height: remote.height ?? null,
        aspect: remote.width && remote.height ? (remote.width > remote.height ? '16:9' : remote.width < remote.height ? '9:16' : '1:1') : null,
        bytes: f.bytes,
        originalBytes: f.originalBytes,
        status: 'skipped',
      };
    } else {
      console.log(`${prefix} Uploading [${srcTag}] ${f.sourcePath} (${mb(f.bytes)} MB)...`);
      const res = await uploadWithRetry(cloudinary, f, uploadCtx);
      if (res.ok) {
        uploaded++;
        const r = res.result;
        console.log(`    ✓ Uploaded in ${res.elapsedSec}s -> ${r.secure_url}`);
        entry = {
          curatedKey,
          originalFilename: f.originalFilename,
          relativePath: f.relativePath,
          sourcePath: f.sourcePath,
          sourceType: f.sourceType,
          category: f.category,
          cloudName,
          publicId: r.public_id || f.publicId,
          secureUrl: r.secure_url,
          duration: r.duration ?? null,
          width: r.width ?? null,
          height: r.height ?? null,
          aspect: r.width && r.height ? (r.width > r.height ? '16:9' : r.width < r.height ? '9:16' : '1:1') : null,
          bytes: f.bytes,
          originalBytes: f.originalBytes,
          status: 'uploaded',
        };
      } else {
        failed++;
        console.error(`    ✗ FAILED: ${res.error}`);
        entry = {
          curatedKey,
          originalFilename: f.originalFilename,
          relativePath: f.relativePath,
          sourcePath: f.sourcePath,
          sourceType: f.sourceType,
          category: f.category,
          cloudName,
          publicId: f.publicId,
          secureUrl: null,
          duration: null,
          width: null,
          height: null,
          aspect: null,
          bytes: f.bytes,
          originalBytes: f.originalBytes,
          status: 'failed',
          error: res.error,
        };
      }
    }

    assets.push(entry);
    byPath[entry.relativePath] = entry;
    if (curatedKey) byKey[curatedKey] = entry;

    if (!ONLY_FILTER) {
      const snapshot = {
        generatedAt: new Date().toISOString(),
        cloudName,
        summary: {
          discovered: files.length,
          compressed: compressedCount,
          original: originalCount,
          uploaded,
          skipped,
          failed,
        },
        assets,
        byKey,
        byPath,
      };
      fs.writeFileSync(MANIFEST_PATH, JSON.stringify(snapshot, null, 2) + '\n', 'utf8');
    }
  }

  console.log('\n=== Upload Summary ===');
  console.log(`Discovered: ${files.length} (${compressedCount} compressed, ${originalCount} original)`);
  console.log(`Uploaded:   ${uploaded}`);
  console.log(`Skipped:    ${skipped}`);
  console.log(`Failed:     ${failed}`);
  console.log(`Manifest:   ${ONLY_FILTER ? '(not modified in --only diagnostic mode)' : MANIFEST_PATH}`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
