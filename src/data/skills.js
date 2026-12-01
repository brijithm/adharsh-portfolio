import { curatedUrl } from './curatedMedia.js';

// Exact five portfolio skill categories aligned with Works/ curated assets.
export const SKILL_CATEGORIES = [
  {
    id: 'ai-videos',
    name: 'AI Videos',
    tagline: 'Generative visuals woven seamlessly into real narrative edits.',
    description:
      'Blending AI-assisted visual synthesis with live-action pacing, consistent color grading, and atmospheric sound design so synthetic frames feel cinematic and grounded.',
    landscape: [
      {
        id: 'sk-ai-l1',
        title: 'AI Wedding Sequence',
        category: 'AI Videos',
        aspect: '16:9',
        duration: 24,
        videoUrl: curatedUrl('ai-wedding.mp4'),
        thumbnail: null,
        description:
          'Widescreen AI-enhanced wedding concept balancing stylized atmosphere with real-world narrative pacing and smooth tonal transitions.',
      },
    ],
    portrait: [],
  },
  {
    id: 'commercial-reels',
    name: 'Commercial Reels',
    tagline: 'Conversion-focused brand films & vertical ad edits.',
    description:
      'High-impact commercial storytelling across both 16:9 widescreen masters and 9:16 vertical ad formats built for strong visual hooks and brand polish.',
    landscape: [
      {
        id: 'sk-comm-l1',
        title: 'Theatre Commercial 4K',
        category: 'Commercial Reels',
        aspect: '16:9',
        duration: 23,
        videoUrl: curatedUrl('comm-theatre-4k.mp4'),
        thumbnail: null,
        description:
          'Theatrical 4K master spot driven by tight sound risers, punchy visual rhythm, and clean cinema luminance.',
      },
      {
        id: 'sk-comm-l2',
        title: 'Jewels Campaign Film',
        category: 'Commercial Reels',
        aspect: '16:9',
        duration: 31,
        videoUrl: curatedUrl('comm-jewels.mp4'),
        thumbnail: null,
        description:
          'Macro product storytelling accentuating gleam, shallow depth-of-field pacing, and refined luxury tone.',
      },
      {
        id: 'sk-comm-l3',
        title: 'GV Brand Highlight',
        category: 'Commercial Reels',
        aspect: '16:9',
        duration: 40,
        videoUrl: curatedUrl('comm-gv-reel.mp4'),
        thumbnail: null,
        description:
          'Commercial widescreen edit pairing kinetic camera motion with crisp editorial pacing.',
      },
      {
        id: 'sk-comm-l4',
        title: 'DMK Feature Spot',
        category: 'Commercial Reels',
        aspect: '16:9',
        duration: 42,
        videoUrl: curatedUrl('comm-dmk.mp4'),
        thumbnail: null,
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
        videoUrl: curatedUrl('comm-vj-reel-2.mp4'),
        thumbnail: null,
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
        videoUrl: curatedUrl('comm-aajeedh.mp4'),
        thumbnail: null,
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
        videoUrl: curatedUrl('comm-reel-1.mp4'),
        thumbnail: null,
        description:
          'Vertical brand commercial tailored with an instant visual hook and snappy scene handoffs.',
      },
      {
        id: 'sk-comm-p4',
        title: 'Sample 10 4K',
        category: 'Commercial Reels',
        aspect: '9:16',
        duration: 43,
        videoUrl: curatedUrl('comm-sample-10.mp4'),
        thumbnail: null,
        description:
          '4K vertical spot built around clean negative space and bold commercial framing.',
      },
      {
        id: 'sk-comm-p5',
        title: 'Manase Teaser Crop',
        category: 'Commercial Reels',
        aspect: '9:16',
        duration: 29,
        videoUrl: curatedUrl('comm-manase.mp4'),
        thumbnail: null,
        description:
          'Cinematic vertical teaser re-composed specifically for mobile full-screen immersion.',
      },
    ],
  },
  {
    id: 'content-creation',
    name: 'Content Creation',
    tagline: 'Retention-engineered social stories, podcasts & creator cuts.',
    description:
      'Creator and retail short-form edits designed around conversational tempo, engaging visual pacing, and platform-native framing.',
    landscape: [],
    portrait: [
      {
        id: 'sk-cc-p1',
        title: 'Green Trends V2',
        category: 'Content Creation',
        aspect: '9:16',
        duration: 30,
        videoUrl: curatedUrl('cc-green-trends.mp4'),
        thumbnail: null,
        description:
          'Lifestyle salon content featuring crisp audio mixing, fast before/after reveals, and vibrant natural color.',
      },
      {
        id: 'sk-cc-p2',
        title: 'Podcast 2 PM Cut',
        category: 'Content Creation',
        aspect: '9:16',
        duration: 28,
        videoUrl: curatedUrl('cc-podcast.mp4'),
        thumbnail: null,
        description:
          'Tight conversational podcast clip shaped to maximize storytelling clarity without losing natural cadence.',
      },
      {
        id: 'sk-cc-p3',
        title: 'Reliance Digital Spot',
        category: 'Content Creation',
        aspect: '9:16',
        duration: 42,
        videoUrl: curatedUrl('cc-reliance.mp4'),
        thumbnail: null,
        description:
          'Tech retail showcase highlighting product features with quick cutaway timing and energetic pacing.',
      },
      {
        id: 'sk-cc-p4',
        title: 'Tea Shop Story HD',
        category: 'Content Creation',
        aspect: '9:16',
        duration: 43,
        videoUrl: curatedUrl('cc-teashop.mp4'),
        thumbnail: null,
        description:
          'Warm, human-first brand story leaning into ambient textures, expressive close-ups, and clean pacing.',
      },
      {
        id: 'sk-cc-p5',
        title: 'Mens Wear Campaign',
        category: 'Content Creation',
        aspect: '9:16',
        duration: 46,
        videoUrl: curatedUrl('cc-menswear.mp4'),
        thumbnail: null,
        description:
          'Apparel reel structured around confident wardrobe transitions and crisp rhythmic audio cues.',
      },
    ],
  },
  {
    id: 'montage-reels',
    name: 'Montage Reels',
    tagline: 'Beat-driven speed ramps, event energy & atmospheric flow.',
    description:
      'Pure visual momentum: velocity curves, optical flow transitions, and percussive sound design cut frame-by-frame to music.',
    landscape: [],
    portrait: [
      {
        id: 'sk-mon-p1',
        title: 'Bike Speed Montage',
        category: 'Montage Reels',
        aspect: '9:16',
        duration: 18,
        videoUrl: curatedUrl('montage-bike.mp4'),
        thumbnail: null,
        description:
          'Aggressive velocity ramps, engine Foley layering, and seamless whip transitions cut on the snare.',
      },
      {
        id: 'sk-mon-p2',
        title: 'Final Teaser',
        category: 'Montage Reels',
        aspect: '9:16',
        duration: 19,
        videoUrl: curatedUrl('montage-teaser.mp4'),
        thumbnail: null,
        description:
          'Compact vertical hype cut accelerating smoothly through high-contrast event moments.',
      },
      {
        id: 'sk-mon-p3',
        title: 'Onam X SMCE',
        category: 'Montage Reels',
        aspect: '9:16',
        duration: 33,
        videoUrl: curatedUrl('montage-onam.mp4'),
        thumbnail: null,
        description:
          'Campus celebration aftermovie driven by crowd energy, color continuity, and rhythmic cross-cuts.',
      },
      {
        id: 'sk-mon-p4',
        title: 'Pongal 2K26',
        category: 'Montage Reels',
        aspect: '9:16',
        duration: 29,
        videoUrl: curatedUrl('montage-pongal.mp4'),
        thumbnail: null,
        description:
          '4K festive montage rich in warm highlights and fluid motion-matched transitions.',
      },
    ],
  },
  {
    id: 'motion-graphics',
    name: 'Motion Graphics',
    tagline: 'Custom keyframed typography, UI animations & VFX polish.',
    description:
      'After Effects compositing, custom easing curves, tracked callouts, and layered visual graphics built to amplify clarity and visual style.',
    landscape: [],
    portrait: [
      {
        id: 'sk-mg-p1',
        title: 'After Effects Cut 01',
        category: 'Motion Graphics',
        aspect: '9:16',
        duration: 41,
        videoUrl: curatedUrl('mg-ae-cut1.mp4'),
        thumbnail: null,
        description:
          'Graph-editor-tuned typography and graphic overlays synchronized cleanly with voice and beat accents.',
      },
      {
        id: 'sk-mg-p2',
        title: 'Final Upload Mograph',
        category: 'Motion Graphics',
        aspect: '9:16',
        duration: 22,
        videoUrl: curatedUrl('mg-final-upload.mp4'),
        thumbnail: null,
        description:
          'Crisp motion compositing sequence pairing subtle depth blur with sharp vector motion cues.',
      },
    ],
  },
];

// Backward-compatible exports
export const SKILLS = SKILL_CATEGORIES;
export const SKILL_MEDIA = SKILL_CATEGORIES.flatMap((cat) => [...cat.landscape, ...cat.portrait]);
