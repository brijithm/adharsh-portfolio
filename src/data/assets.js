// ======================= PLUG POINTS =======================
// 1. Put files in /public/media/...  (e.g. /public/media/hero/cut01.mp4)
// 2. Map them to a media id below. Nothing else needs to change.
//
//   'hero-1': {
//     videoUrl: '/media/hero/cut01.mp4',
//     thumbnail: '/media/hero/cut01.jpg',
//     externalLink: 'https://www.instagram.com/...',   // Instagram / YouTube
//   },
//
// Media ids live in src/data/media.js and src/data/skills.js
export const ASSETS = {};

// Editor portrait for the identity card, e.g. '/media/editor/portrait.jpg'
export const EDITOR_PHOTO = null;

export const resolveMedia = (item) => ({ ...item, ...(ASSETS[item.id] || {}) });
