import { CURATED_WORKS_FILES } from './curatedMedia.js';
import { resolveHostedVideo } from '../lib/cloudinary.js';

const hosted = (key) => {
  const res = resolveHostedVideo(key, CURATED_WORKS_FILES[key]);
  return {
    curatedKey: key,
    publicId: res.publicId,
    videoUrl: res.videoUrl,
    thumbnail: res.thumbnail,
  };
};

// Exact five portfolio skill categories aligned with Works/ curated assets.
// NOTE: `capabilities[].level` percentages are SUGGESTED EDITABLE BASELINES (0-100) awaiting owner confirmation.
export const SKILL_CATEGORIES = [
  {
    id: 'ai-videos',
    name: 'AI Videos',
    editorialLabel: 'DIGITAL CREATIVITY · AI WORKFLOWS',
    tagline: 'Exploring emerging tools and AI-powered workflows for visual storytelling.',
    description:
      'Blending AI-assisted creative workflows with live-action pacing, consistent color grading, and atmospheric sound design to expand visual storytelling possibilities.',
    capabilities: [
      { name: 'AI-Powered Workflows', level: 88, note: 'Prompt-to-cut synthesis & visual experimentation' },
      { name: 'Visual Continuity & Color Grading', level: 90, note: 'Consistent mood across hybrid footage' },
      { name: 'Atmospheric Sound Design', level: 85, note: 'Spatial risers & editorial ambience' },
    ],
    landscape: [
      {
        id: 'sk-ai-l1',
        title: 'AI Wedding Sequence',
        category: 'AI Videos',
        aspect: '16:9',
        duration: 24,
        ...hosted('ai-wedding.mp4'),
        description:
          'Widescreen AI-enhanced wedding concept balancing stylized atmosphere with real-world narrative pacing and smooth tonal transitions.',
      },
    ],
    portrait: [],
  },
  {
    id: 'commercial-reels',
    name: 'Commercial Reels',
    editorialLabel: 'CREATIVE DIRECTION · BRANDING',
    tagline: 'Brand-focused visual storytelling and digital marketing edits.',
    description:
      'Combining creative direction, visual communication, and strategic pacing across widescreen 16:9 masters and 9:16 vertical campaigns built to capture attention and express brand personality.',
    capabilities: [
      { name: 'Brand Development & Direction', level: 92, note: 'Visual positioning & narrative cohesion' },
      { name: 'Digital Marketing Pacing', level: 90, note: 'Hook retention across 16:9 & 9:16 spots' },
      { name: 'Cinema Luminance & Beat Sync', level: 88, note: 'Commercial polish & audio-driven cuts' },
    ],
    landscape: [
      {
        id: 'sk-comm-l1',
        title: 'Theatre Commercial 4K',
        category: 'Commercial Reels',
        aspect: '16:9',
        duration: 23,
        ...hosted('comm-theatre-4k.mp4'),
        description:
          'Theatrical 4K master spot driven by tight sound risers, punchy visual rhythm, and clean cinema luminance.',
      },
      {
        id: 'sk-comm-l2',
        title: 'Jewels Campaign Film',
        category: 'Commercial Reels',
        aspect: '16:9',
        duration: 31,
        ...hosted('comm-jewels.mp4'),
        description:
          'Macro product storytelling accentuating gleam, shallow depth-of-field pacing, and refined luxury tone.',
      },
      {
        id: 'sk-comm-l3',
        title: 'GV Brand Highlight',
        category: 'Commercial Reels',
        aspect: '16:9',
        duration: 40,
        ...hosted('comm-gv-reel.mp4'),
        description:
          'Commercial widescreen edit pairing kinetic camera motion with crisp editorial pacing.',
      },
      {
        id: 'sk-comm-l4',
        title: 'DMK Feature Spot',
        category: 'Commercial Reels',
        aspect: '16:9',
        duration: 42,
        ...hosted('comm-dmk.mp4'),
        description:
          'Structured multi-scene feature film anchored by clear dialogue timing and visual continuity.',
      },
      {
        id: 'sk-comm-p2',
        title: 'VJ Feature Reel',
        category: 'Commercial Reels',
        aspect: '16:9',
        rotate: -90,
        duration: 30,
        ...hosted('comm-vj-reel-2.mp4'),
        description:
          'Personality-driven commercial reel rotated upright into widescreen framing, balancing spoken clarity with rhythmic B-roll intercuts.',
      },
      {
        id: 'sk-comm-p3',
        title: 'Aajeedh Promo',
        category: 'Commercial Reels',
        aspect: '16:9',
        rotate: -90,
        duration: 38,
        ...hosted('comm-aajeedh.mp4'),
        description:
          'Music-anchored stage promo rotated anti-clockwise into widescreen 16:9, graded for moody stage lighting and sharp beat sync.',
      },
    ],
    portrait: [
      {
        id: 'sk-comm-p1',
        title: 'Ad Reel 01',
        category: 'Commercial Reels',
        aspect: '9:16',
        duration: 32,
        ...hosted('comm-reel-1.mp4'),
        description:
          'Vertical brand commercial tailored with an instant visual hook and snappy scene handoffs.',
      },
      {
        id: 'sk-comm-p4',
        title: 'Campaign Showcase 4K',
        category: 'Commercial Reels',
        aspect: '9:16',
        duration: 43,
        ...hosted('comm-sample-10.mp4'),
        description:
          '4K vertical brand spot built around clean negative space and purposeful commercial framing.',
      },
      {
        id: 'sk-comm-p5',
        title: 'Manase Teaser Crop',
        category: 'Commercial Reels',
        aspect: '9:16',
        duration: 29,
        ...hosted('comm-manase.mp4'),
        description:
          'Cinematic vertical teaser re-composed specifically for mobile full-screen immersion.',
      },
    ],
  },
  {
    id: 'content-creation',
    name: 'Content Creation',
    editorialLabel: 'BRAND & CONTENT CREATION',
    tagline: 'Engaging visual content, creator edits, and audience-first storytelling.',
    description:
      'Developing engaging digital content designed around conversational cadence, purposeful pacing, and platform-native framing that connects brands and creators with audiences.',
    capabilities: [
      { name: 'Audience-First Storytelling', level: 93, note: 'Conversational pacing & relatable flow' },
      { name: 'Platform-Native Framing (9:16)', level: 95, note: 'Mobile-first composition & hook design' },
      { name: 'Dialogue Clarity & Audio Mix', level: 89, note: 'Crisp vocal foreground & rhythm balancing' },
    ],
    landscape: [],
    portrait: [
      {
        id: 'sk-cc-p1',
        title: 'Green Trends V2',
        category: 'Content Creation',
        aspect: '9:16',
        duration: 30,
        ...hosted('cc-green-trends.mp4'),
        description:
          'Lifestyle salon content featuring crisp audio mixing, fast before/after reveals, and vibrant natural color.',
      },
      {
        id: 'sk-cc-p2',
        title: 'Podcast 2 PM Cut',
        category: 'Content Creation',
        aspect: '9:16',
        duration: 28,
        ...hosted('cc-podcast.mp4'),
        description:
          'Tight conversational podcast clip shaped to maximize storytelling clarity without losing natural cadence.',
      },
      {
        id: 'sk-cc-p3',
        title: 'Reliance Digital Spot',
        category: 'Content Creation',
        aspect: '9:16',
        duration: 42,
        ...hosted('cc-reliance.mp4'),
        description:
          'Tech retail showcase highlighting product features with quick cutaway timing and energetic pacing.',
      },
      {
        id: 'sk-cc-p4',
        title: 'Tea Shop Story HD',
        category: 'Content Creation',
        aspect: '9:16',
        duration: 43,
        ...hosted('cc-teashop.mp4'),
        description:
          'Warm, human-first brand story leaning into ambient textures, expressive close-ups, and clean pacing.',
      },
      {
        id: 'sk-cc-p5',
        title: 'Mens Wear Campaign',
        category: 'Content Creation',
        aspect: '9:16',
        duration: 46,
        ...hosted('cc-menswear.mp4'),
        description:
          'Apparel reel structured around confident wardrobe transitions and crisp rhythmic audio cues.',
      },
    ],
  },
  {
    id: 'montage-reels',
    name: 'Montage Reels',
    editorialLabel: 'EDITING & POST-PRODUCTION',
    tagline: 'Rhythm-driven visual storytelling combining pacing, transitions, and energy.',
    description:
      'Transforming raw footage into engaging momentum through velocity curves, fluid transitions, and sound-synced editorial pacing.',
    capabilities: [
      { name: 'Velocity Ramping & Rhythm', level: 94, note: 'Speed curves tailored to musical phrasing' },
      { name: 'Match-Cut & Whip Transitions', level: 92, note: 'Seamless movement between scene peaks' },
      { name: 'Foley & Sound-Synced Pacing', level: 88, note: 'Impact hits, crowd energy & transitions' },
    ],
    landscape: [],
    portrait: [
      {
        id: 'sk-mon-p1',
        title: 'Bike Speed Montage',
        category: 'Montage Reels',
        aspect: '9:16',
        duration: 18,
        ...hosted('montage-bike.mp4'),
        description:
          'Aggressive velocity ramps, engine Foley layering, and seamless whip transitions cut on the snare.',
      },
      {
        id: 'sk-mon-p2',
        title: 'Event Momentum Teaser',
        category: 'Montage Reels',
        aspect: '9:16',
        duration: 19,
        ...hosted('montage-teaser.mp4'),
        description:
          'Compact vertical teaser edit accelerating smoothly through high-contrast event moments.',
      },
      {
        id: 'sk-mon-p3',
        title: 'Onam X SMCE',
        category: 'Montage Reels',
        aspect: '9:16',
        duration: 33,
        ...hosted('montage-onam.mp4'),
        description:
          'Campus celebration aftermovie driven by crowd energy, color continuity, and rhythmic cross-cuts.',
      },
      {
        id: 'sk-mon-p4',
        title: 'Pongal 2K26',
        category: 'Montage Reels',
        aspect: '9:16',
        duration: 29,
        ...hosted('montage-pongal.mp4'),
        description:
          '4K festive montage rich in warm highlights and fluid motion-matched transitions.',
      },
    ],
  },
  {
    id: 'motion-graphics',
    name: 'Motion Graphics',
    editorialLabel: 'MOTION & ANIMATION',
    tagline: 'Dynamic graphic compositions, typography, and layered visual movement.',
    description:
      'Enhancing visual storytelling through animated elements, custom easing curves, tracked callouts, and layered graphic compositions that amplify message clarity.',
    capabilities: [
      { name: 'Keyframe Easing & Animation', level: 87, note: 'Bespoke motion curves & visual rhythm' },
      { name: 'Kinetic Typography', level: 89, note: 'Voice-synced callouts & message hierarchy' },
      { name: 'Layered Motion Compositing', level: 85, note: 'Depth blur, vector cues & integrated frames' },
    ],
    landscape: [],
    portrait: [
      {
        id: 'sk-mg-p1',
        title: 'Motion Typography Cut',
        category: 'Motion Graphics',
        aspect: '9:16',
        duration: 41,
        ...hosted('mg-ae-cut1.mp4'),
        description:
          'Keyframe-tuned typography and graphic overlays synchronized cleanly with voice and rhythm.',
      },
      {
        id: 'sk-mg-p2',
        title: 'Layered Composite Sequence',
        category: 'Motion Graphics',
        aspect: '9:16',
        duration: 22,
        ...hosted('mg-final-upload.mp4'),
        description:
          'Motion compositing sequence pairing subtle depth blur with clean vector motion cues.',
      },
    ],
  },
];

// Backward-compatible exports
export const SKILLS = SKILL_CATEGORIES;
export const SKILL_MEDIA = SKILL_CATEGORIES.flatMap((cat) => [...cat.landscape, ...cat.portrait]);
