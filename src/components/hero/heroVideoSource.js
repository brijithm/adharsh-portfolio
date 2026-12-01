// heroVideoSource.js — THE ONE PLACE the Hero asks "what footage does this cut play?".
//
// DUMMY FOR NOW: no real client videos are mapped yet (src/data/assets.js -> ASSETS = {}), so this
// returns { kind: 'dummy' } and the preview plays a simulated clip (animated still frame) on the
// exact same clock a real <video> would use.
//
// TO GO LIVE: put the files in /public/media/hero/ and map them in src/data/assets.js:
//   'hero-1': { videoUrl: '/media/hero/A008_C014.mp4', thumbnail: '/media/hero/A008_C014.jpg' },
//   ...through 'hero-6'. Nothing else changes: this function starts returning { kind: 'video' }.
import { resolveMedia } from '../../data/assets.js';

export function getHeroVideoSource(cut) {
  const m = resolveMedia(cut);
  if (m.videoUrl) {
    return { kind: 'video', url: m.videoUrl, thumbnail: m.thumbnail || cut.thumbnail, duration: m.duration };
  }
  return { kind: 'dummy', url: null, thumbnail: m.thumbnail || cut.thumbnail, duration: m.duration };
}