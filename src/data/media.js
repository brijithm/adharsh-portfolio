import { CINEMATIC_CUTS } from './cinematicMedia.js';

const item = (
  id,
  title,
  category,
  aspect,
  duration,
  timelinePosition = null,
  filename = null,
  tag = '4K 60FPS',
  thumbnail = null,
  description = 'Editorial visual storytelling shaped with deliberate pacing and digital polish.'
) => ({
  id,
  title,
  category,
  aspect,
  thumbnail,
  duration,
  description,
  timelinePosition,
  filename: filename || `${title.replace(/\s+/g, '_').toUpperCase()}.mp4`,
  tag,
  videoUrl: null,
  externalLink: null,
});

export const heroCuts = CINEMATIC_CUTS.map((c, i) =>
  item(
    c.id,
    c.title,
    'hero',
    c.aspect,
    c.duration,
    i,
    c.filename,
    c.tag,
    c.thumb,
    `${c.sceneTitle} — Visual storytelling sequence cut for narrative flow.`
  )
);

export const signatureLandscape = [
  item(
    'sig-l-1',
    'Commercial Brand Film',
    'Brand Development',
    '16:9',
    30,
    null,
    null,
    '4K 60FPS',
    null,
    'Brand-focused visual storytelling shaped through thoughtful editing, creative direction, and strategic narrative pacing.'
  ),
  item(
    'sig-l-2',
    'Motion & Visual Direction',
    'Motion Graphics',
    '16:9',
    24,
    null,
    null,
    '4K 60FPS',
    null,
    'Animated visual elements and dynamic graphic compositions crafted to communicate ideas with clarity.'
  ),
  item(
    'sig-l-3',
    'AI-Assisted Film Study',
    'Creative Technology',
    '16:9',
    41,
    null,
    null,
    '4K 60FPS',
    null,
    'Experimental visual storytelling combining AI-powered creative workflows with grounded editorial rhythm.'
  ),
];

export const signaturePortrait = [
  item(
    'sig-p-1',
    'Vertical Campaign Cut',
    'Digital Marketing',
    '9:16',
    18,
    null,
    null,
    '4K 60FPS',
    null,
    'Digital marketing reel structured for immediate audience attention and purposeful brand communication.'
  ),
  item(
    'sig-p-2',
    'Creator Narrative Reel',
    'Content Creation',
    '9:16',
    22,
    null,
    null,
    '4K 60FPS',
    null,
    'Engaging visual content and creator-focused storytelling shaped around conversational rhythm.'
  ),
  item(
    'sig-p-3',
    'Rhythm Montage Edit',
    'Video Editing',
    '9:16',
    15,
    null,
    null,
    '4K 60FPS',
    null,
    'Rhythm-driven montage balancing transitions, pacing, and cohesive visual energy.'
  ),
];

export const archiveLandscape = [
  item(
    'arc-l-1',
    'Spatial Atmosphere Study',
    'Real Estate',
    '16:9',
    21,
    null,
    null,
    '4K 60FPS',
    null,
    'Property-focused visuals highlighting architectural spaces, detail, and ambient atmosphere.'
  ),
  item(
    'arc-l-2',
    'Editorial Narrative Cut',
    'Video Editing',
    '16:9',
    22,
    null,
    null,
    '4K 60FPS',
    null,
    'Shaping raw footage into clear, emotionally grounded visual storytelling.'
  ),
  item(
    'arc-l-3',
    'Digital Brand Experience',
    'Brand Development',
    '16:9',
    23,
    null,
    null,
    '4K 60FPS',
    null,
    'Visual communication piece aligning brand identity with purposeful creative direction.'
  ),
  item(
    'arc-l-4',
    'Composite Motion Pass',
    'Motion Graphics',
    '16:9',
    24,
    null,
    null,
    '4K 60FPS',
    null,
    'Dynamic graphic overlays and fluid motion design built for modern digital experiences.'
  ),
];

export const archivePortrait = [
  {
    ...item(
      'arc-p-1',
      'Brand Identity Story',
      'Brand Development',
      '9:16',
      16,
      null,
      null,
      '4K 60FPS',
      null,
      'Portrait visual identity edit crafted to communicate brand personality and clarity.'
    ),
    likeCount: 0,
  },
  {
    ...item(
      'arc-p-2',
      'Digital Campaign Reel',
      'Digital Marketing',
      '9:16',
      17,
      null,
      null,
      '4K 60FPS',
      null,
      'Strategic short-form content designed to engage audiences and communicate core brand value.'
    ),
    likeCount: 0,
  },
  {
    ...item(
      'arc-p-3',
      'Motion Frame Study',
      'Motion Graphics',
      '9:16',
      18,
      null,
      null,
      '4K 60FPS',
      null,
      'Portrait motion composition layering typography, rhythm, and subtle visual depth.'
    ),
    likeCount: 0,
  },
  {
    ...item(
      'arc-p-4',
      'AI Workflow Experiment',
      'AI Videos',
      '9:16',
      19,
      null,
      null,
      '4K 60FPS',
      null,
      'Vertical visual experiment exploring emerging AI-powered creative processes.'
    ),
    likeCount: 0,
  },
];
