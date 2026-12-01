// heroSequenceConfig.js — every number the Hero editing performance depends on.
// Edit here; nothing else in the Hero needs to change.

export const HERO_SEQ = {
  // Timeline scale ---------------------------------------------------------
  // The filmstrip + ruler show this many seconds edge to edge (ruler 00:00 .. 00:24).
  timelineSpan: 24,
  rulerStep: 3,

  // Timeline clips -----------------------------------------------------------
  // `length` = seconds the clip occupies on the timeline (= seconds of its footage that play).
  // Cut indexes follow heroCuts order in src/data/cinematicMedia.js (0 = A008_C014 ... 5 = A005_C023).
  clips: {
    first:  { cut: 0, length: 3 },
    second: { cut: 1, length: 8 },
    third:  { cut: 2, length: 10 },
    fourth: { cut: 3, length: 10 },
  },

  // Scene 03: fast-cut playback. 9 s of footage at 2x = 4.5 s of real time, then rewind, then resume.
  fastPlaySourceSec: 9,
  rewindSeconds: 3,
  rewindTweenMs: 520,

  // Timings (ms). Distance-based ranges are [near, far].
  move:  [700, 1200],   // empty cursor travel
  carry: [900, 1400],   // carrying a file
  pickupMs: 380,
  placeMs: 420,
  pressMs: 190,
  hoverMs: 360,
  settleMs: 340,
  flyBackMs: 1000,      // undo: each clip flying home
  flyBackStaggerMs: 190,
  playheadGlideMs: 620,
};

// The carried miniature card (matches .hcur-drag-card). One source of truth for JS + CSS.
export const CARRY = { w: 118, h: 66, dx: -51, dy: -35 }; // dx/dy = card centre relative to the cursor tip