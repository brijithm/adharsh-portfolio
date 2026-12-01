// Headless test of the real Hero choreography (controller + player + store) on a virtual clock.
// Run:  node scripts/test-hero-sequence.mjs     (exits 1 if anything is out of spec)
import { heroWorkspaceStore as store } from '../src/components/hero/heroWorkspaceStore.js';
import { createHeroPlayer } from '../src/components/hero/heroPlayer.js';
import { createHeroSequence } from '../src/components/hero/heroSequence.js';

const DT = 1000 / 60;
let vt = 0;
const player = createHeroPlayer(store);
const SPAN = 24, laneX = 1150, laneW = 600;

const rects = {
  'hpml-panel': { x: 40, y: 560, w: 740, h: 300 },
  'htl-play-btn': { x: 1150, y: 270, w: 36, h: 36 }, 'htl-rewind-btn': { x: 1090, y: 270, w: 36, h: 36 },
  'htl-speed-1x': { x: 1250, y: 270, w: 52, h: 36 }, 'htl-speed-2x': { x: 1310, y: 270, w: 52, h: 36 },
  'htl-undo-btn': { x: 1370, y: 270, w: 36, h: 36 },
};
for (let i = 0; i < 6; i++) rects[`hpml-card-${i}`] = { x: 50 + (i % 3) * 245, y: 640 + Math.floor(i / 3) * 120, w: 235, h: 112 };
const rectOf = (id) => {
  const tl = store.get().timeline;
  if (id === 'htl-drop-target') { const d = store.get().dropTarget; return d ? { x: laneX + (d.start / SPAN) * laneW, y: 160, w: (d.length / SPAN) * laneW, h: 60 } : null; }
  if (id.startsWith('htl-clip-')) { const c = tl.find((c) => `htl-clip-${c.id}` === id); return c ? { x: laneX + (c.start / SPAN) * laneW, y: 160, w: (c.length / SPAN) * laneW, h: 60 } : null; }
  return rects[id] || null;
};

const phases = [], windows = [], jumps = [];
let open = null, was = false, lastPhase = '', lastSec = 0, rewind = null;
const cursor = { setPos() {}, setPressed() {}, show() {}, setCarry() {}, trail() {}, ripple() {}, ghost: () => ({ set() {}, remove() {} }) };
const env = {
  nextFrame: async () => {
    vt += DT; await Promise.resolve();
    const s = store.get();
    if (s.phase !== lastPhase) { lastPhase = s.phase; phases.push({ phase: s.phase, sec: store.playhead.sec, tl: s.timeline.map((c) => `${c.cutIndex}@${c.start}+${c.length}`).join(',') , speed: s.speed, undo: s.showUndoButton}); }
    return DT;
  },
  isVisible: () => true, rectOf, cursor,
};
store.subscribe((s) => {
  if (s.isPlaying && !was) open = { phase: s.phase, t0: vt, p0: store.playhead.sec, speed: s.speed };
  if (!s.isPlaying && was && open) { windows.push({ ...open, t1: vt, p1: store.playhead.sec }); open = null; }
  was = s.isPlaying;
});
store.onFrame(() => {
  const s = store.get(), sec = store.playhead.sec, d = sec - lastSec;
  if (s.phase === 'REWIND_THIRD' && s.isRewinding) { rewind = rewind || { from: lastSec }; rewind.to = sec; }
  if (!['RETURN_SECOND', 'REWIND_THIRD', 'RESET_TIMELINE', 'INITIAL'].includes(s.phase) && Math.abs(d) > 0.2) jumps.push(`${s.phase} ${d.toFixed(2)}`);
  lastSec = sec;
});

await createHeroSequence({ store, player, env }).run({ maxCycles: 2 });

let fails = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`); if (!ok) fails++; };
const near = (a, b, e = 0.06) => Math.abs(a - b) <= e;
const order = ['INITIAL','PICKUP_FIRST','DROP_FIRST','PLAY_FIRST','PICKUP_SECOND','DROP_SECOND','SELECT_1X','PLAY_SECOND','RETURN_SECOND','PICKUP_THIRD','DROP_THIRD','SELECT_2X','PLAY_THIRD','REWIND_THIRD','RESUME_THIRD','PICKUP_FOURTH','DROP_FOURTH','SELECT_1X_AGAIN','PLAY_FOURTH','REVEAL_UNDO','CLICK_UNDO','RESET_TIMELINE','RETURN_CURSOR','RESTART'];
const names = phases.map((p) => p.phase);
check('two full cycles, every state in order', JSON.stringify(names.slice(0, order.length)) === JSON.stringify(order) && JSON.stringify(names.slice(order.length, order.length * 2)) === JSON.stringify(order), `(${names.length} states)`);
const at = (n) => phases.find((p) => p.phase === n);
const w = windows;
check('scene 1: 3 s at 1x, needle 0 -> end of clip 1 (3)', near(w[0].t1 - w[0].t0, 3000, 80) && near(w[0].p0, 0) && near(w[0].p1, 3));
check('scene 2: 8 s at 1x, needle starts at clip 2 start (3) -> 11', near(w[1].t1 - w[1].t0, 8000, 80) && near(w[1].p0, 3) && near(w[1].p1, 11) && w[1].speed === 1);
check('scene 3: 2x, 4.5 s real time, needle starts at the re-flowed clip start (3) -> 12', w[2].speed === 2 && near(w[2].t1 - w[2].t0, 4500, 80) && near(w[2].p0, 3) && near(w[2].p1, 12));
check('rewind moved the needle back exactly 3 s (12 -> 9)', rewind && near(rewind.from, 12) && near(rewind.to, 9));
check('resume plays from the rewound position (9 -> 13)', near(w[3].p0, 9) && near(w[3].p1, 13) && w[3].speed === 2);
check('scene 4: fourth clip is dragged in (cursor), 1x clicked, plays 10 s from 13 -> 23', near(w[4].t1 - w[4].t0, 10000, 80) && near(w[4].p0, 13) && near(w[4].p1, 23) && w[4].speed === 1 && at('DROP_FOURTH').tl === '0@0+3,2@3+10' && at('SELECT_1X_AGAIN').tl === '0@0+3,2@3+10,3@13+10');
check('after scene 2 return, timeline reflowed to clip 1 only', at('PICKUP_THIRD').tl === '0@0+3' && near(at('PICKUP_THIRD').sec, 3));
check('third clip sits in position 2 (3..13)', at('SELECT_2X').tl === '0@0+3,2@3+10');
check('undo hidden until scene 5, visible at REVEAL_UNDO', !at('CLICK_UNDO') || (at('REVEAL_UNDO').undo && !at('PLAY_FOURTH').undo));
check('reset: empty timeline, needle 0, 1x, undo hidden', at('RETURN_CURSOR').tl === '' && at('RETURN_CURSOR').sec === 0 && at('RETURN_CURSOR').speed === 1 && !at('RETURN_CURSOR').undo);
check('needle never jumps outside glides / rewind / reset', jumps.length === 0, jumps.join('; '));
console.log(`\nvirtual time ${(vt / 1000).toFixed(1)} s for 2 cycles`);
process.exit(fails ? 1 : 0);