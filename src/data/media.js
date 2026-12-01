import { CINEMATIC_CUTS } from './cinematicMedia.js';

const item = (id, title, category, aspect, duration, timelinePosition = null, filename = null, tag = '4K 60FPS', thumbnail = null) => ({
  id,
  title,
  category,
  aspect,
  thumbnail,
  duration,
  description: 'Client video asset for sequence timeline.',
  timelinePosition,
  filename: filename || `${title.replace(/\s+/g, '_').toUpperCase()}.mp4`,
  tag,
  videoUrl: null,
  externalLink: null,
});

export const heroCuts = CINEMATIC_CUTS.map((c, i) =>
  item(c.id, c.title, 'hero', c.aspect, c.duration, i, c.filename, c.tag, c.thumb)
);

export const signatureLandscape = [
  item('sig-l-1', 'Signature L1', 'signature', '16:9', 30),
  item('sig-l-2', 'Signature L2', 'signature', '16:9', 24),
  item('sig-l-3', 'Signature L3', 'signature', '16:9', 41),
];

export const signaturePortrait = [
  item('sig-p-1', 'Signature P1', 'signature', '9:16', 18),
  item('sig-p-2', 'Signature P2', 'signature', '9:16', 22),
  item('sig-p-3', 'Signature P3', 'signature', '9:16', 15),
];

export const archiveLandscape = [1, 2, 3, 4].map((n) =>
  item(`arc-l-${n}`, `Archive L${n}`, 'archive', '16:9', 20 + n)
);

export const archivePortrait = [1, 2, 3, 4].map((n) => ({
  ...item(`arc-p-${n}`, `Archive P${n}`, 'archive', '9:16', 15 + n),
  likeCount: 0,
}));
