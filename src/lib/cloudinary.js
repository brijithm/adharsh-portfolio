import manifest from '../data/cloudinaryManifest.json' with { type: 'json' };

// Public cloud name — only public identifier, never API key/secret.
const ENV = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
const CLOUD_NAME =
  ENV.VITE_CLOUDINARY_CLOUD_NAME ||
  manifest?.cloudName ||
  '';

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
  if (!cloudName || !publicId) return null;
  const cleanId = publicId.replace(/^\/+/, '').replace(/\.[^/.]+$/, '');
  return `https://res.cloudinary.com/${cloudName}/video/upload/f_auto,q_${quality}/${cleanId}.mp4`;
}

// Auto-generated poster thumbnail from the video at 1.0s mark (zero extra media upload needed)
export function cloudinaryPosterUrl(publicId, { cloudName = CLOUD_NAME, width = 720, offsetSec = '1.0' } = {}) {
  if (!cloudName || !publicId) return null;
  const cleanId = publicId.replace(/^\/+/, '').replace(/\.[^/.]+$/, '');
  return `https://res.cloudinary.com/${cloudName}/video/upload/so_${offsetSec},f_auto,q_auto,w_${width}/${cleanId}.jpg`;
}

// Resolves a curated key (e.g. 'ai-wedding.mp4') or Works relative path to hosted Cloudinary URL + poster.
// Falls back to local /media/curated/<key> ONLY in local Vite dev mode when not yet uploaded.
export function resolveHostedVideo(curatedKey, worksRelPath = null) {
  const entry =
    (curatedKey && manifest?.byKey?.[curatedKey]) ||
    (worksRelPath && manifest?.byPath?.[worksRelPath]) ||
    null;

  if (entry && entry.publicId && (entry.status === 'uploaded' || entry.status === 'skipped')) {
    const cloud = CLOUD_NAME || entry.cloudName;
    if (cloud) {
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
        publicId: entry.publicId,
        hosted: true,
      };
    }
  }

  // Fallback for pre-upload local dev only (Vercel production has no Works/ middleware)
  if (ENV.DEV && curatedKey) {
    return {
      videoUrl: `/media/curated/${curatedKey}`,
      thumbnail: null,
      publicId: null,
      hosted: false,
    };
  }

  // If VITE_CLOUDINARY_CLOUD_NAME is configured in Vercel before manifest refresh, derive predictable publicId
  if (CLOUD_NAME && worksRelPath) {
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

