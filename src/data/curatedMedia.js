// Curated allowlist mapping safe public URLs (/media/curated/...) to exact selected files in Works/.
// Only explicit entries here are served by Vite — raw Works/ folders are never exposed wholesale.
export const CURATED_WORKS_FILES = {
  // AI Videos (16:9)
  'ai-wedding.mp4': 'Works/Ai Videos/Wedding.mp4',

  // Commercial Reels (16:9)
  'comm-theatre-4k.mp4': 'Works/Commercial Reels/Theatre_Ads_Final_4k.mp4',
  'comm-gv-reel.mp4': 'Works/Commercial Reels/GV Reel.mp4',
  'comm-jewels.mp4': 'Works/Commercial Reels/Jewels hd_1.mp4',
  'comm-dmk.mp4': 'Works/Commercial Reels/DMK SAMPLE 1.mp4',

  // Commercial Reels (9:16)
  'comm-reel-1.mp4': 'Works/Commercial Reels/REEL 1 (1).mp4',
  'comm-vj-reel-2.mp4': 'Works/Commercial Reels/VJ REEL 2.mp4',
  'comm-aajeedh.mp4': 'Works/Commercial Reels/aajeedh reel.mp4',
  'comm-sample-10.mp4': 'Works/Commercial Reels/SAMPLE-10.mp4',
  'comm-manase.mp4': 'Works/Commercial Reels/Manase teaser CROP (1).mp4',

  // Content Creation (9:16)
  'cc-green-trends.mp4': 'Works/Content Creation/Green Trends_Final_V2.mp4',
  'cc-podcast.mp4': 'Works/Content Creation/PODCAST 2 PM.mp4',
  'cc-reliance.mp4': 'Works/Content Creation/Relieance Digital Final.mp4',
  'cc-teashop.mp4': 'Works/Content Creation/Tea Shop_1 HD.mp4',
  'cc-menswear.mp4': 'Works/Content Creation/Kandipa Sollanuma Mens Wear _1.mp4',

  // Montage Reels (9:16)
  'montage-bike.mp4': 'Works/Montage Reels/bike_1.mp4',
  'montage-teaser.mp4': 'Works/Montage Reels/FINAL TEASER.mp4',
  'montage-onam.mp4': 'Works/Montage Reels/ONAM X SMCE.mp4',
  'montage-pongal.mp4': 'Works/Montage Reels/PONGAL 2k26.mp4',

  // Motion Graphics (9:16)
  'mg-ae-cut1.mp4': 'Works/Motion Graphics/Ae Cut1.mp4',
  'mg-final-upload.mp4': 'Works/Motion Graphics/Final Upload.mp4',
};

export const curatedUrl = (key) => `/media/curated/${key}`;
