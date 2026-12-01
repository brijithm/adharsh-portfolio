#!/usr/bin/env node
/**
 * Safe Video Compression Script for Adharsh's Portfolio.
 *
 * Scans `Works/` recursively for `.mp4` files, inspects metadata with FFprobe,
 * compresses only files exceeding 95 MB into `Works_Compressed/` (preserving
 * directory layout, original resolution, aspect ratio, and orientation), and
 * verifies every output file with FFprobe.
 *
 * Original files in `Works/` are strictly read-only and never modified or deleted.
 *
 * Usage:
 *   node scripts/compress-videos.mjs --dry-run
 *   node scripts/compress-videos.mjs
 *   node scripts/compress-videos.mjs --only "Works/Real Estate/RealEstate (1).mp4"
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const WORKS_DIR = path.resolve(ROOT, 'Works');
const OUTPUT_DIR = path.resolve(ROOT, 'Works_Compressed');
const SIZE_LIMIT_MB = 95;
const SIZE_LIMIT_BYTES = SIZE_LIMIT_MB * 1024 * 1024; // Safe margin under Cloudinary's 100 MB limit

// Per-file workflow rules (preserving original asset untouched)
const VIDEO_RULES = {
  'Works/Real Estate/RealEstate (1).mp4': {
    trimSeconds: 30,
  },
};

const RAW_ARGS = process.argv.slice(2);
const ARGS = new Set(RAW_ARGS);
const DRY_RUN = ARGS.has('--dry-run');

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

const toMb = (bytes) => (bytes / (1024 * 1024)).toFixed(1);

function formatDuration(sec) {
  const s = Number(sec);
  if (!Number.isFinite(s) || s <= 0) return 'unknown';
  const mins = Math.floor(s / 60);
  const rem = (s % 60).toFixed(1).padStart(4, '0');
  return mins > 0 ? `${mins}m ${rem}s` : `${Number(rem).toFixed(1)}s`;
}

function checkBinary(binName) {
  const res = spawnSync(binName, ['-version'], {
    shell: false,
    encoding: 'utf8',
    windowsHide: true,
  });
  if (res.error || res.status !== 0) {
    const detail = res.error?.message || res.stderr || res.stdout || `exit code ${res.status}`;
    return { ok: false, error: detail.trim() };
  }
  const firstLine = (res.stdout || '').split(/\r?\n/)[0]?.trim() || binName;
  return { ok: true, version: firstLine };
}

function discoverMp4Files(dir) {
  if (!fs.existsSync(dir)) return [];
  const files = [];

  function walk(current) {
    const entries = fs.readdirSync(current, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      const abs = path.join(current, ent.name);
      if (ent.isDirectory()) {
        walk(abs);
      } else if (ent.isFile() && path.extname(ent.name).toLowerCase() === '.mp4') {
        const stat = fs.statSync(abs);
        const relFromWorks = path.relative(WORKS_DIR, abs);
        const relDisplay = path.relative(ROOT, abs).replace(/\\/g, '/');
        files.push({
          absPath: abs,
          relFromWorks,
          relDisplay,
          outputPath: path.resolve(OUTPUT_DIR, relFromWorks),
          outputDisplay: path.relative(ROOT, path.resolve(OUTPUT_DIR, relFromWorks)).replace(/\\/g, '/'),
          bytes: stat.size,
        });
      }
    }
  }

  walk(dir);
  return files;
}

function probeVideo(filePath) {
  const res = spawnSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-print_format',
      'json',
      '-show_format',
      '-show_streams',
      filePath,
    ],
    {
      shell: false,
      encoding: 'utf8',
      windowsHide: true,
      maxBuffer: 10 * 1024 * 1024,
    }
  );

  if (res.error) {
    return { ok: false, error: res.error.message };
  }
  if (res.status !== 0) {
    const errText = (res.stderr || res.stdout || `ffprobe exited with code ${res.status}`).trim();
    return { ok: false, error: errText };
  }

  try {
    const data = JSON.parse(res.stdout || '{}');
    const streams = Array.isArray(data.streams) ? data.streams : [];
    const fmt = data.format || {};
    const vStream = streams.find((s) => s.codec_type === 'video') || null;
    const aStream = streams.find((s) => s.codec_type === 'audio') || null;

    if (!vStream) {
      return { ok: false, error: 'No video stream found in file' };
    }

    const rotationSideData = Array.isArray(vStream.side_data_list)
      ? vStream.side_data_list.find((sd) => typeof sd.rotation === 'number')
      : null;
    const rotation =
      rotationSideData?.rotation ??
      (vStream.tags?.rotate != null ? Number(vStream.tags.rotate) : 0);

    const duration = Number(fmt.duration ?? vStream.duration ?? 0);
    const bitRate = Number(fmt.bit_rate ?? vStream.bit_rate ?? 0);

    return {
      ok: true,
      width: Number(vStream.width) || 0,
      height: Number(vStream.height) || 0,
      rotation: Number.isFinite(rotation) ? rotation : 0,
      videoCodec: vStream.codec_name || 'unknown',
      pixFmt: vStream.pix_fmt || 'unknown',
      fps: vStream.avg_frame_rate || vStream.r_frame_rate || 'unknown',
      audioCodec: aStream?.codec_name || 'none',
      audioBitrate: Number(aStream?.bit_rate || 0),
      duration: Number.isFinite(duration) ? duration : 0,
      bitRate: Number.isFinite(bitRate) ? bitRate : 0,
      formatName: fmt.format_name || 'unknown',
      fileSize: Number(fmt.size || 0),
    };
  } catch (err) {
    return { ok: false, error: `Failed to parse ffprobe JSON: ${err.message}` };
  }
}

function compressVideo(inputPath, outputPath, rule = {}) {
  // Guardrail: never allow output to point inside Works/ or match inputPath
  const resolvedIn = path.resolve(inputPath);
  const resolvedOut = path.resolve(outputPath);
  if (resolvedIn === resolvedOut || resolvedOut.startsWith(WORKS_DIR + path.sep)) {
    return { ok: false, error: `Refusing unsafe output path: ${resolvedOut}` };
  }

  fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });

  const parsed = path.parse(resolvedOut);
  const tempPath = path.join(parsed.dir, `${parsed.name}.compressing${parsed.ext}`);
  if (fs.existsSync(tempPath)) {
    fs.unlinkSync(tempPath);
  }

  // Exact spec: libx264, CRF 23, preset medium, yuv420p, AAC 192k, +faststart, no scaling
  const args = [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-i',
    resolvedIn,
  ];
  if (rule?.trimSeconds && Number(rule.trimSeconds) > 0) {
    args.push('-ss', '0', '-t', String(rule.trimSeconds));
  }
  args.push(
    '-c:v',
    'libx264',
    '-crf',
    '23',
    '-preset',
    'medium',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-movflags',
    '+faststart',
    tempPath
  );

  const res = spawnSync('ffmpeg', args, {
    shell: false,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 20 * 1024 * 1024,
  });

  if (res.error || res.status !== 0) {
    if (fs.existsSync(tempPath)) {
      try {
        fs.unlinkSync(tempPath);
      } catch {
        // Ignore cleanup errors on temp file
      }
    }
    const errText = (
      res.error?.message ||
      res.stderr ||
      res.stdout ||
      `ffmpeg exited with code ${res.status}`
    ).trim();
    return { ok: false, error: errText };
  }

  if (!fs.existsSync(tempPath)) {
    return { ok: false, error: 'FFmpeg reported success but output file was not created' };
  }

  if (fs.existsSync(resolvedOut)) {
    fs.unlinkSync(resolvedOut);
  }
  fs.renameSync(tempPath, resolvedOut);

  const stat = fs.statSync(resolvedOut);
  return { ok: true, outputBytes: stat.size };
}

function main() {
  if (!fs.existsSync(WORKS_DIR)) {
    console.error(`ERROR: Works directory not found at ${WORKS_DIR}`);
    process.exit(1);
  }

  const ffprobeCheck = checkBinary('ffprobe');
  if (!ffprobeCheck.ok) {
    console.error(`ERROR: ffprobe is not available in PATH: ${ffprobeCheck.error}`);
    process.exit(1);
  }

  const ffmpegCheck = checkBinary('ffmpeg');
  if (!ffmpegCheck.ok) {
    console.error(`ERROR: ffmpeg is not available in PATH: ${ffmpegCheck.error}`);
    process.exit(1);
  }

  console.log(`\nTools verified:`);
  console.log(`  - ${ffprobeCheck.version}`);
  console.log(`  - ${ffmpegCheck.version}`);
  console.log(`Mode: ${DRY_RUN ? 'DRY RUN (no files will be compressed or written)' : 'COMPRESS'}`);
  console.log(`Size threshold: > ${SIZE_LIMIT_MB} MB (${SIZE_LIMIT_BYTES.toLocaleString()} bytes)`);
  if (ONLY_FILTER) {
    console.log(`Filter (--only): ${ONLY_FILTER}`);
  }
  console.log(`Output root: ${OUTPUT_DIR}\n`);

  const discovered = discoverMp4Files(WORKS_DIR);
  const allFiles = ONLY_FILTER
    ? discovered.filter(
        (f) =>
          f.relDisplay.toLowerCase() === ONLY_FILTER.replace(/\\/g, '/').toLowerCase() ||
          f.relDisplay.toLowerCase().includes(ONLY_FILTER.replace(/\\/g, '/').toLowerCase())
      )
    : discovered;

  if (ONLY_FILTER && allFiles.length === 0) {
    console.error(`ERROR: No MP4 in Works/ matched --only "${ONLY_FILTER}"`);
    process.exit(1);
  }
  console.log(`Discovered ${allFiles.length} MP4 file(s) in scope (${discovered.length} total in Works/)\n`);

  const inspected = allFiles.map((file) => ({
    ...file,
    rule: VIDEO_RULES[file.relDisplay] || {},
    oversized: file.bytes > SIZE_LIMIT_BYTES,
    probe: probeVideo(file.absPath),
  }));

  const withinLimit = inspected.filter((f) => !f.oversized);
  const oversized = inspected.filter((f) => f.oversized);

  console.log(`Within <= ${SIZE_LIMIT_MB} MB (${withinLimit.length} file(s), skipped):`);
  for (const f of withinLimit) {
    const meta = f.probe.ok
      ? `${f.probe.width}x${f.probe.height}, ${f.probe.videoCodec}/${f.probe.audioCodec}, ${formatDuration(f.probe.duration)}`
      : `ffprobe error: ${f.probe.error}`;
    console.log(`  [SKIP] ${f.relDisplay} (${toMb(f.bytes)} MB) — ${meta}`);
  }

  console.log(`\nExceeding > ${SIZE_LIMIT_MB} MB (${oversized.length} file(s) queued for compression):`);
  const results = [];

  for (let i = 0; i < oversized.length; i++) {
    const f = oversized[i];
    const tag = `[${String(i + 1).padStart(2, '0')}/${oversized.length}]`;

    if (!f.probe.ok) {
      console.error(`${tag} ERROR probing ${f.relDisplay}: ${f.probe.error}`);
      results.push({
        file: f,
        status: 'PROBE_FAILED',
        error: f.probe.error,
        compressedBytes: null,
        verifyProbe: null,
      });
      continue;
    }

    const rotNote = f.probe.rotation ? `, rot=${f.probe.rotation}°` : '';
    const trimNote = f.rule?.trimSeconds ? `, trim=first ${f.rule.trimSeconds}s` : '';
    const srcMeta = `${f.probe.width}x${f.probe.height}${rotNote}, ${f.probe.videoCodec}/${f.probe.audioCodec}, ${f.probe.pixFmt}, ${formatDuration(f.probe.duration)}${trimNote}`;

    if (DRY_RUN) {
      console.log(`${tag} [DRY-RUN] ${f.relDisplay} (${toMb(f.bytes)} MB)`);
      console.log(`      Source: ${srcMeta}`);
      console.log(`      Target: ${f.outputDisplay}`);
      results.push({
        file: f,
        status: 'DRY_RUN',
        compressedBytes: null,
        verifyProbe: null,
      });
      continue;
    }

    console.log(`${tag} Compressing ${f.relDisplay} (${toMb(f.bytes)} MB | ${srcMeta})...`);
    const t0 = Date.now();
    const comp = compressVideo(f.absPath, f.outputPath, f.rule);
    const elapsedSec = ((Date.now() - t0) / 1000).toFixed(1);

    if (!comp.ok) {
      console.error(`      ✗ FFmpeg FAILED (${elapsedSec}s): ${comp.error}`);
      results.push({
        file: f,
        status: 'COMPRESS_FAILED',
        error: comp.error,
        compressedBytes: null,
        verifyProbe: null,
      });
      continue;
    }

    const verify = probeVideo(f.outputPath);
    if (!verify.ok) {
      console.error(`      ✗ FFprobe VERIFICATION FAILED: ${verify.error}`);
      results.push({
        file: f,
        status: 'VERIFY_FAILED',
        error: verify.error,
        compressedBytes: comp.outputBytes,
        verifyProbe: verify,
      });
      continue;
    }

    const savedPct = (((f.bytes - comp.outputBytes) / f.bytes) * 100).toFixed(1);
    const stillOverLimit = comp.outputBytes > SIZE_LIMIT_BYTES;
    const status = stillOverLimit ? 'OVER_95MB_WARNING' : 'VERIFIED_OK';

    if (stillOverLimit) {
      console.warn(
        `      ! Compressed in ${elapsedSec}s: ${toMb(f.bytes)} MB -> ${toMb(comp.outputBytes)} MB (${savedPct}% saved) | Duration: ${formatDuration(f.probe.duration)} -> ${formatDuration(verify.duration)} — STILL ABOVE ${SIZE_LIMIT_MB} MB (${verify.width}x${verify.height}, ${verify.videoCodec}/${verify.audioCodec}, ${verify.pixFmt})`
      );
    } else {
      console.log(
        `      ✓ Verified in ${elapsedSec}s: ${toMb(f.bytes)} MB -> ${toMb(comp.outputBytes)} MB (${savedPct}% saved) | Duration: ${formatDuration(f.probe.duration)} -> ${formatDuration(verify.duration)} (${verify.width}x${verify.height}, ${verify.videoCodec}/${verify.audioCodec}, ${verify.pixFmt})`
      );
    }

    results.push({
      file: f,
      status,
      compressedBytes: comp.outputBytes,
      verifyProbe: verify,
      elapsedSec,
    });
  }

  // Detailed Summary
  console.log('\n==================== Compression Summary ====================');
  console.log(`Scanned MP4s:        ${allFiles.length}`);
  console.log(`Skipped (<= ${SIZE_LIMIT_MB} MB): ${withinLimit.length}`);
  console.log(`Targeted (> ${SIZE_LIMIT_MB} MB): ${oversized.length}`);

  if (DRY_RUN) {
    const probeErrors = results.filter((r) => r.status === 'PROBE_FAILED').length;
    console.log(`Dry-run ready:       ${oversized.length - probeErrors}`);
    console.log(`Probe failures:      ${probeErrors}`);
    console.log('No files were written or modified.');
    if (probeErrors > 0) process.exitCode = 1;
    return;
  }

  let verifiedCount = 0;
  let overLimitCount = 0;
  let failedCount = 0;
  let totalOrigBytes = 0;
  let totalCompBytes = 0;

  console.log('');
  for (const r of results) {
    const origMb = toMb(r.file.bytes);
    const dur = r.file.probe.ok ? formatDuration(r.file.probe.duration) : 'unknown';

    if (r.status === 'VERIFIED_OK' || r.status === 'OVER_95MB_WARNING') {
      const compMb = toMb(r.compressedBytes);
      const savedPct = (((r.file.bytes - r.compressedBytes) / r.file.bytes) * 100).toFixed(1);
      totalOrigBytes += r.file.bytes;
      totalCompBytes += r.compressedBytes;

      if (r.status === 'VERIFIED_OK') {
        verifiedCount++;
      } else {
        overLimitCount++;
      }

      const verifyNote =
        r.status === 'OVER_95MB_WARNING'
          ? `WARNING (> ${SIZE_LIMIT_MB} MB, needs manual bitrate/preset review)`
          : 'VERIFIED';
      const finalDur = formatDuration(r.verifyProbe.duration);

      console.log(
        `- ${r.file.relDisplay}\n` +
          `  Size: ${origMb} MB -> ${compMb} MB (${savedPct}% saved) | Duration: ${dur} -> ${finalDur} | Output: ${r.verifyProbe.width}x${r.verifyProbe.height} ${r.verifyProbe.videoCodec}/${r.verifyProbe.audioCodec} ${r.verifyProbe.pixFmt} | Status: ${verifyNote}`
      );
    } else {
      failedCount++;
      console.log(
        `- ${r.file.relDisplay}\n` +
          `  Size: ${origMb} MB -> N/A | Duration: ${dur} | Status: ${r.status} (${r.error})`
      );
    }
  }

  console.log('\nTotals:');
  console.log(`  Verified <= ${SIZE_LIMIT_MB} MB: ${verifiedCount}`);
  console.log(`  Warning  >  ${SIZE_LIMIT_MB} MB: ${overLimitCount}`);
  console.log(`  Failed:              ${failedCount}`);
  if (totalOrigBytes > 0) {
    const totalSavedPct = (((totalOrigBytes - totalCompBytes) / totalOrigBytes) * 100).toFixed(1);
    console.log(
      `  Space saved:         ${toMb(totalOrigBytes)} MB -> ${toMb(totalCompBytes)} MB (${totalSavedPct}% reduction)`
    );
  }

  if (failedCount > 0) {
    process.exitCode = 1;
  }
}

main();
