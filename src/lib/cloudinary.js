import manifest from '../data/cloudinaryManifest.json' with { type: 'json' };

function normalizeCloudName(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  if (/^(your[_-]|placeholder|undefined|null)/i.test(trimmed)) return '';
  return trimmed;
}

// Read VITE_CLOUDINARY_CLOUD_NAME directly while staying safe in Node ESM tests where import.meta.env is undefined.
let rawEnvCloudName = '';
try {
  rawEnvCloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';
} catch {
  rawEnvCloudName = '';
}

// Public cloud name — only public identifier, never API key/secret.
const CLOUD_NAME =
  normalizeCloudName(rawEnvCloudName) ||
  normalizeCloudName(manifest?.cloudName);

export function buildPublicId(category, filename) {
  const slug = (str) =>
    String(str || '')
      .replace(/\.[^/.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  return `adharsh-portfolio/${slug(category)}/${slug(filename)}`;
}

// Optimized Cloudinary video delivery URL (f_auto + q_auto keeps crisp source quality at lower bandwidth)
export function cloudinaryVideoUrl(publicId, { cloudName = CLOUD_NAME, quality = 'auto:good' } = {}) {
  const cleanCloud = normalizeCloudName(cloudName);
  if (!cleanCloud || !publicId) return null;
  const cleanId = publicId.replace(/^\/+/, '').replace(/\.[^/.]+$/, '');
  return `https://res.cloudinary.com/${cleanCloud}/video/upload/f_auto,q_${quality}/${cleanId}.mp4`;
}

// Auto-generated poster thumbnail from the video at 1.0s mark (zero extra media upload needed)
export function cloudinaryPosterUrl(publicId, { cloudName = CLOUD_NAME, width = 720, offsetSec = '1.0' } = {}) {
  const cleanCloud = normalizeCloudName(cloudName);
  if (!cleanCloud || !publicId) return null;
  const cleanId = publicId.replace(/^\/+/, '').replace(/\.[^/.]+$/, '');
  return `https://res.cloudinary.com/${cleanCloud}/video/upload/so_${offsetSec},f_auto,q_auto,w_${width}/${cleanId}.jpg`;
}

// Resolves a curated key (e.g. 'ai-wedding.mp4') or Works relative path to its hosted Cloudinary URL + poster.
// Always uses the manifest's actual cloudName and publicId (or secureUrl) when present, never /media/curated/.
export function resolveHostedVideo(curatedKey, worksRelPath = null) {
  const entry =
    (curatedKey && manifest?.byKey?.[curatedKey]) ||
    (worksRelPath && manifest?.byPath?.[worksRelPath]) ||
    null;

  if (entry && entry.status !== 'failed' && (entry.publicId || entry.secureUrl)) {
    const cloud =
      normalizeCloudName(entry.cloudName) ||
      CLOUD_NAME ||
      normalizeCloudName(manifest?.cloudName);

    if (entry.publicId && cloud) {
      return {
        videoUrl: cloudinaryVideoUrl(entry.publicId, { cloudName: cloud }),
        thumbnail: cloudinaryPosterUrl(entry.publicId, { cloudName: cloud }),
        publicId: entry.publicId,
        hosted: true,
      };
    }

    if (entry.secureUrl) {
      return {
        videoUrl: entry.secureUrl,
        thumbnail: null,
        publicId: entry.publicId || null,
        hosted: true,
      };
    }
  }

  // Fallback ONLY when no manifest entry exists yet and a valid cloud name is configured
  if (!entry && CLOUD_NAME && worksRelPath) {
    const parts = worksRelPath.split('/');
    if (parts.length >= 3) {
      const pid = buildPublicId(parts[1], parts[parts.length - 1]);
      return {
        videoUrl: cloudinaryVideoUrl(pid, { cloudName: CLOUD_NAME }),
        thumbnail: cloudinaryPosterUrl(pid, { cloudName: CLOUD_NAME }),
        publicId: pid,
        hosted: true,
      };
    }
  }

  return {
    videoUrl: null,
    thumbnail: null,
    publicId: null,
    hosted: false,
  };
}

export function getCloudinaryStatus() {
  return {
    configured: Boolean(CLOUD_NAME),
    cloudName: CLOUD_NAME || null,
    manifestCount: manifest?.assets?.length || 0,
  };
}

