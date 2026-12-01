// Headless simulation of the browser: fake window/document/rAF/layout, real engine + store.
// Run from the project root:  node scripts/editor-sim.mjs
let now = 0, rafCb = null, dispatched = 0;
const listeners = {};
const style = () => ({ visibility: 'hidden', opacity: '', transform: '', setProperty(k, v) { this[k] = v; } });
const win = {
  scrollY: 0, innerHeight: 800,
  addEventListener: (t, f) => { (listeners[t] ||= new Set()).add(f); },
  removeEventListener: (t, f) => listeners[t]?.delete(f),
  scrollTo: ({ top }) => { win.scrollY = Math.min(MAXY, Math.max(0, top)); },
  matchMedia: () => ({ matches: false }),
};
const TOPS = [0, 2080, 2980, 3880, 4780, 5680], HEIGHTS = [2080, 900, 900, 900, 900, 700], DOC_H = 6380, MAXY = DOC_H - 800;
const box = (i) => ({ getBoundingClientRect: () => ({ left: 0, top: TOPS[i] - win.scrollY, width: 1000, height: HEIGHTS[i] }) });
const runway = { classList: { contains: (c) => c === 'hero-runway' }, offsetHeight: 2080, ...box(0) };
const els = {
  hero: { parentElement: runway, offsetHeight: 800, classList: { contains: () => false } },
  'signature-cuts': { parentElement: null, ...box(1) }, 'clip-archive': { parentElement: null, ...box(2) },
  'the-editor': { parentElement: null, ...box(3) }, skills: { parentElement: null, ...box(4) }, contact: { parentElement: null, ...box(5) },
};
for (const k of Object.keys(els)) els[k].classList ||= { contains: () => false };
globalThis.window = win;
globalThis.document = { documentElement: { get scrollHeight() { return DOC_H; } }, body: {}, getElementById: (id) => els[id] ?? null };
globalThis.performance = { now: () => now };
globalThis.requestAnimationFrame = (cb) => { rafCb = cb; return 1; };
globalThis.cancelAnimationFrame = () => { rafCb = null; };

const { editorEngine: E } = await import('../src/lib/editorEngine.js');
const { editorStore: S } = await import('../src/lib/editorStore.js');
const { CLIP_SEQUENCE: SEQ } = await import('../src/data/packets.js');
const { dragPose, sequencePose, stackRect, SEQ: PHASE } = await import('../src/lib/motion.js');
const { STACK_CARD } = await import('../src/data/packets.js');

// fake DOM refs (what the React ref callbacks register)
const flyers = {}, rows = {}, cursor = style(), trail = { style: style(), d: '', setAttribute(k, v) { if (k === 'd') this.d = v; } }, arrow = { style: style(), setAttribute() {} };
const chipRect = (c) => ({ left: 1300, top: 150 + c.order * 50, width: 24, height: 14 });
SEQ.forEach((c) => {
  E.register('chip', c.id, { getBoundingClientRect: () => chipRect(c) });
  flyers[c.id] = style(); E.register('flyer', c.id, { style: flyers[c.id] });
  rows[c.packetId] = { style: style(), getBoundingClientRect: () => ({ left: 1250, top: 140 + c.order * 50, width: 280, height: 44 }) };
  E.register('packet', c.packetId, rows[c.packetId]);
});
const islandEl = { style: style() }, panelEl = { style: style() };
const heroNavEl = { style: style(), getBoundingClientRect: () => ({ left: 700, top: 60 - Math.max(0, win.scrollY - 1280), width: 440, height: 48 }) };
E.registerSingle('island', islandEl); E.registerSingle('panel', panelEl); E.registerSingle('heroNav', heroNavEl);
E.registerSingle('ghost', { getBoundingClientRect: () => ({ left: 190, top: 12, width: 620, height: 44 }) });
const playBtn = { style: style(), getBoundingClientRect: () => ({ left: 880, top: 16, width: 26, height: 22 }) };
E.registerSingle('playBtn', playBtn);
E.registerSingle('stackZone', { getBoundingClientRect: () => ({ left: 200, top: 40, width: 800, height: 36 }) });
E.registerSingle('cursor', { style: cursor }); E.registerSingle('trailPath', trail); E.registerSingle('trailArrow', arrow);
const syncSlots = () => SEQ.forEach((c) => {
  const on = S.get().timelineOrder.includes(c.id), g = S.get().slotGeom[c.order];
  E.register('slot', c.id, on && g ? { getBoundingClientRect: () => ({ left: 200 + g.left * 8, top: 40, width: Math.max(1, g.width * 8), height: 36 }) } : null);
});
S.subscribe(syncSlots);

// ---- harness -----------------------------------------------------------------------------
let violations = [], flyingSeen = false, flyerVisibleSeen = false, stackingSeen = false, placedEvents = [], removedEvents = [];
let prevPhase = {};
const ID = SEQ.map((c) => c.id), AFTER_HERO = ID.slice(1);
function invariants() {
  const s = S.get(), order = s.timelineOrder;
  if (new Set(order).size !== order.length) violations.push('duplicate in timelineOrder');
  if (order.some((id, i) => id !== ID[i])) violations.push(`timelineOrder not a prefix: ${order}`);
  if (ID.filter((id) => s.clips[id] === 'flying').length > 1) violations.push('multiple flying');
  ID.forEach((id) => {
    const ph = s.clips[id], inOrder = order.includes(id);
    if ((ph === 'placed' || ph === 'flying') !== inOrder) violations.push(`${id} phase ${ph} vs order ${inOrder}`);
    if (ph === 'flying') flyingSeen = true;
    if (ph === 'stacking') stackingSeen = true;
    if (prevPhase[id] !== 'placed' && ph === 'placed') placedEvents.push(id);
    if (prevPhase[id] === 'flying' && ph === 'stored') removedEvents.push(id);
    prevPhase[id] = ph;
  });
  if (SEQ.some((c) => flyers[c.id].visibility === 'visible')) flyerVisibleSeen = true;
}
function frame(ms = 16) {
  now += ms;
  if (win.scrollY !== dispatched) { dispatched = win.scrollY; listeners.scroll?.forEach((f) => f()); }
  rafCb?.(now);
  invariants();
}
const run = (n) => { for (let i = 0; i < n * 3; i++) frame(); }; // each gesture now takes ~2.8s, so every wait is 3x longer
const scrollBy = (y, px = 12) => { while (Math.abs(win.scrollY - y) > 0.5) { win.scrollY += Math.sign(y - win.scrollY) * Math.min(px, Math.abs(y - win.scrollY)); frame(); } };
let stopFn = null;
const reset = () => {
  stopFn?.(); win.scrollY = 0; dispatched = 0; violations = []; flyingSeen = flyerVisibleSeen = stackingSeen = false; placedEvents = []; removedEvents = [];
  prevPhase = Object.fromEntries(ID.map((id) => [id, 'stored'])); stopFn = E.start(); syncSlots(); invariants(); placedEvents = []; run(2);
};
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('  FAIL:', msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg} — got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);

console.log('0. geometry: every container is as long as its page, on one timeline');
reset();
{ const g = S.get().slotGeom; eq(g.length, 6, 'one container per page'); ok(g[0].left === 0, 'hero starts at 0');
  ok(g.every((x, i) => i === 0 || Math.abs(x.left - (g[i - 1].left + g[i - 1].width)) < 1e-9), 'containers adjoin, each ends where the next page starts');
  ok(Math.abs(g[5].left + g[5].width - 100) < 1e-9, 'last container ends at 100%');
  ok(g.every((x) => x.width >= 6.5 - 1e-9), 'every container is at least 6.5% wide (short Contact page no longer collapses)');
  ok(g[1].width > 0 && Math.abs(g[1].width / g[2].width - 1) < 1e-6, 'equal-length pages get equal containers'); }
{ // the playhead crosses container i exactly while page i scrolls, never early or late
  const g = S.get().slotGeom, ph = [], pages = []; let bad = 0, back = 0, last = -1;
  for (let y = 0; y <= MAXY; y += 20) { win.scrollY = y; frame(); const idx = S.get().activeNavIndex, p = S.get().playhead * 100; if (p < last - 1e-9) back++; last = p; if (p < g[idx].left - 1e-6 || p > g[idx].left + g[idx].width + 1e-6) bad++; }
  eq(bad, 0, 'playhead stays inside the container of the page being read'); eq(back, 0, 'playhead never moves backwards while scrolling down');
  win.scrollY = MAXY; frame(); ok(S.get().playhead > 0.999, 'playhead reaches the end at the bottom'); reset(); }
ok(true, 'geometry done');
console.log('0b. Contact files line up in the free region and never overlap');
{ const zone = { x: 200, y: 40, w: 500, h: 22 }; let bad = 0, overlap = 0;
  for (const region of [{ left: 93.5, width: 6.5 }, { left: 80, width: 20 }, { left: 40, width: 60 }, { left: 0, width: 100 }]) for (let n = 1; n <= Math.floor(region.width / 6.5); n++) for (let i = 0; i < n; i++) { // a region always holds one >=6.5% container per remaining file
    const r = stackRect(zone, region, i, n, STACK_CARD), rx = zone.x + zone.w * region.left / 100;
    if (r.x < rx - 1e-9 || r.x + r.w > zone.x + zone.w + 1e-9 || r.y < zone.y || r.y + r.h > zone.y + zone.h) bad++;
    if (i > 0) { const q = stackRect(zone, region, i - 1, n, STACK_CARD); if (q.x + q.w > r.x + 1e-9) overlap++; } }
  eq(bad, 0, 'every card sits inside the free region and inside the track'); eq(overlap, 0, 'no two cards overlap, for any region width or card count'); }
{ // after a real Contact click with files placed, the placed slots and the pile region are disjoint
  reset(); scrollBy(3100, 12); run(120); E.navigate('contact'); run(450);
  const st = S.get(), g = st.slotGeom, placed = st.timelineOrder.length, region = { left: g[placed].left };
  ok(placed >= 1 && st.stacked && ID.slice(placed).every((id) => st.clips[id] === 'stacked'), 'pile holds exactly the files that were not placed');
  ok(g[placed - 1].left + g[placed - 1].width <= region.left + 1e-9, 'last placed container ends where the pile region begins'); }
console.log('0c. hero navbar -> island morph: scroll-scrubbed and reversible');
reset();
{ const num = (v) => parseFloat(v); const tx = () => /translate3d\((-?[\d.]+)px, (-?[\d.]+)px/.exec(islandEl.style.transform) || [];
  eq(islandEl.style.visibility, 'hidden', 'island hidden while the hero navbar is the navbar'); eq(S.get().morph, 0, 'morph 0 at the top'); eq(heroNavEl.style.opacity, '1.000', 'hero navbar fully visible');
  win.scrollY = 1240; frame();
  { const m = S.get().morph, w = num(islandEl.style.width), x = +tx()[1];
    ok(m > 0.3 && m < 0.7, `mid-scroll morph is partial (${m.toFixed(2)})`); ok(w > 440 && w < 620, `island is between navbar width and island width (${w.toFixed(0)}px)`);
    ok(x < 700 && x > 190, `island is travelling from the navbar toward the top (${x.toFixed(0)}px)`); eq(islandEl.style.visibility, 'visible', 'island is showing'); ok(+heroNavEl.style.opacity < 1, 'hero navbar is fading out'); }
  win.scrollY = 1700; frame();
  eq(S.get().morph, 1, 'morph complete'); eq(islandEl.style.width, '620px', 'island has its final width'); eq(+tx()[1], 190, 'island at its final x'); eq(+tx()[2], 12, 'island at its final y'); ok(S.get().dockVisible, 'drag engine allowed once formed'); eq(heroNavEl.style.opacity, '0.000', 'hero navbar handed over');
  let last = -1, mono = true; reset(); for (let y = 0; y <= 1800; y += 30) { win.scrollY = y; frame(); const m = S.get().morph; if (m < last - 1e-9) mono = false; last = m; } ok(mono, 'morph only grows while scrolling down');
  for (let y = 1800; y >= 0; y -= 30) { win.scrollY = y; frame(); } eq(S.get().morph, 0, 'scrolling back up un-morphs completely'); eq(islandEl.style.visibility, 'hidden', 'island hides again'); eq(heroNavEl.style.opacity, '1.000', 'hero navbar is back'); }
reset();
eq(S.get().timelineOrder, ['CLIP_01'], 'hero container is in place at load, no animation'); ok(!flyerVisibleSeen, 'nothing flying at load');

console.log('1. drag pose is exactly measured: starts on the folder file, ends on the slot');
{ const src = { x: 1300, y: 150, w: 24, h: 14 }, dst = { x: 340, y: 40, w: 90, h: 36 };
  const a = dragPose(src, dst, 0), b = dragPose(src, dst, 1), m = dragPose(src, dst, 0.5);
  ok(Math.abs(a.x - src.x) < 1e-6 && Math.abs(a.y - src.y) < 1e-6 && a.w === 24 && a.h === 14, 't=0 sits on the folder file');
  ok(Math.abs(b.x - dst.x) < 1e-6 && Math.abs(b.y - dst.y) < 1e-6 && b.w === 90 && b.h === 36, 't=1 sits on the slot');
  ok(m.w > 75 && m.rot > 3 && m.hold > 0.99, 'mid-drag the file is carried larger and tilted'); }

console.log('2b. gesture: grab, drag, drop, glide to Play, press, then it plays');
reset(); { const tips = [], presses = []; let sawPlayingBefore = false;
  const cur = () => { const m = /translate3d\((-?[\d.]+)px, (-?[\d.]+)px/.exec(cursor.transform || ''); return m ? { x: +m[1] + 2, y: +m[2] + 1 } : null; };
  win.scrollY = 1900; dispatched = 0; for (let i = 0; i < 700; i++) { frame(); const m = E.debug().motion; if (m) { const c = cur(); if (c) tips.push({ t: m.t, ...c }); presses.push(+(playBtn.style['--press'] ?? 0)); if (S.get().playing) sawPlayingBefore = true; } }
  const near = tips.filter((q) => q.t > 0.87 && q.t < 0.92); const btn = { x: 880 + 26 * 0.6, y: 16 + 22 * 0.68 };
  ok(near.length > 0 && near.every((q) => Math.hypot(q.x - btn.x, q.y - btn.y) < 6), 'cursor reaches the Play button');
  ok(Math.max(...presses) > 0.95, 'the Play button is pressed (depresses)'); ok(!sawPlayingBefore, 'playing only starts after the press, not before');
  ok(S.get().playing === false, 'manual scroll stays paused (playing is false)'); ok(playBtn.style['--press'] === '0', 'press released afterwards');
  const early = tips.filter((q) => q.t < 0.05); ok(early.length === 0 || early.every((q) => q.x > 1200), 'gesture starts at the folder, far from the island');
  const sMid = sequencePose({ x: 1300, y: 150, w: 18, h: 10 }, { x: 340, y: 40, w: 90, h: 26 }, { x: 880, y: 16, w: 26, h: 22 }, PHASE.drop);
  ok(Math.abs(sMid.x - 340) < 1e-6 && sMid.hold === 0, 'file is exactly in its slot when the drop ends'); }

console.log('2c. scrolling up replays the gesture in reverse (cursor returns, file goes back to its folder)');
{ const seen = []; win.scrollY = 1650; dispatched = 0; for (let i = 0; i < 700; i++) { frame(); const m = E.debug().motion; if (m) seen.push(m.dir); }
  ok(seen.length > 0 && seen.every((d) => d === -1), 'reverse gesture runs backwards the whole way'); eq(S.get().timelineOrder, ['CLIP_01'], 'file back in its folder, slot released'); }

console.log('2. scroll down: each page\'s file is dragged out once, in order');
reset(); scrollBy(MAXY, 10); run(200);
eq(S.get().timelineOrder, ID, 'all files on timeline'); eq(placedEvents, AFTER_HERO, 'placed exactly once each, in order');
ok(ID.every((id) => S.get().clips[id] === 'placed'), 'all placed'); ok(S.get().stacked === false, 'no stacking during ordinary scroll'); ok(S.get().scrollProgress > 0.99, 'duration bar at end');
ok(S.get().playhead > 0.99, 'playhead at end'); eq(violations, [], 'invariants');
ok(flyerVisibleSeen && trail.d.startsWith('M'), 'cursor-drag layer was drawn');

console.log('3. staying at one position never duplicates / retriggers');
{ const before = placedEvents.length; run(300); eq(placedEvents.length, before, 'no extra placements while idle'); }

console.log('4. scroll up pulls files back to their own folders in reverse order');
scrollBy(0, 10); run(300);
{ const rev = [...AFTER_HERO].reverse(); ok(removedEvents.length >= 3 && removedEvents.every((id, i) => id === rev[i]), `animated returns happen in reverse insertion order (${removedEvents.join(',')}); once the island has slid away the rest snap silently`); } eq(S.get().timelineOrder, ['CLIP_01'], 'only the hero container remains');
ok(AFTER_HERO.every((id) => S.get().clips[id] === 'stored'), 'all stored again'); eq(violations, [], 'invariants');

console.log('5. scrolling back down drags the same file again');
placedEvents = []; scrollBy(2400, 10); run(200); eq(placedEvents[0], 'CLIP_02', 'CLIP_02 dragged again'); eq(S.get().timelineOrder.slice(0, 2), ['CLIP_01', 'CLIP_02'], 'in slot order');

console.log('6. direction change mid-drag retargets (rewinds) without duplicates');
reset(); scrollBy(1800, 12); run(8);
ok(E.debug().motion && E.debug().motion.id === 'CLIP_02', 'CLIP_02 in flight'); { const tMid = E.debug().motion.t;
win.scrollY = 1500; run(3); ok(E.debug().motion && E.debug().motion.t < tMid && E.debug().motion.dir === -1, 'drag reverses toward the folder'); }
ok(S.get().timelineOrder.includes('CLIP_02'), 'slot held until the file is back in its folder'); run(120);
eq(S.get().timelineOrder, ['CLIP_01'], 'returned'); eq(S.get().clips.CLIP_02, 'stored', 'stored in its folder');
scrollBy(2200, 12); run(150); eq(S.get().timelineOrder, ['CLIP_01', 'CLIP_02'], 'dragged again after reversing'); eq(violations, [], 'invariants');

console.log('7. rapid random scrolling never corrupts the timeline');
reset(); { let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  for (let i = 0; i < 500; i++) { win.scrollY = Math.min(MAXY, Math.max(0, win.scrollY + (rnd() - 0.5) * 600)); run(1 + Math.floor(rnd() * 6)); }
  eq(violations, [], 'invariants under random walk'); run(400);
  const probe = win.scrollY + 320, order = S.get().timelineOrder.length, th = E.debug().thresholds;
  const hi = th.filter((t) => t <= probe).length, lo = th.filter((t) => t <= probe + 28).length;
  ok(order >= hi && order <= lo, `settled count ${order} within [${hi},${lo}]`); }

console.log('8. folder click (direct navigation): no drag animation');
reset(); E.navigate('the-editor');
ok(S.get().navMode === 'direct', 'navigation-click state set'); eq(S.get().timelineOrder, ID.slice(0, 4), 'timeline matches destination immediately');
run(160); ok(!flyingSeen && !flyerVisibleSeen && !stackingSeen && cursor.visibility === 'hidden', 'no file, cursor or trail ever shown'); eq(win.scrollY, 3880, 'arrived'); eq(S.get().navMode, 'scroll', 'back to scroll mode'); eq(S.get().section, 'the-editor', 'section updated');
E.navigate('hero'); run(160); eq(S.get().timelineOrder, ['CLIP_01'], 'hero click returns to the hero container silently'); ok(!flyingSeen && !flyerVisibleSeen, 'still no flyers'); eq(violations, [], 'invariants');

console.log('9. Contact click: stacks remaining files into island, folders remain visible and accessible');
reset(); E.navigate('contact');
run(30); ok(stackingSeen && SEQ.some((c) => flyers[c.id].visibility === 'visible'), 'files travelling toward the island');
run(160); eq(S.get().stacked, true, 'stacked'); ok(AFTER_HERO.every((id) => S.get().clips[id] === 'stacked'), 'every remaining file stacked'); eq(S.get().timelineOrder, ['CLIP_01'], 'hero container untouched');
ok(SEQ.every((c) => rows[c.packetId].style.opacity !== '0'), 'folders remain visible'); ok(!flyingSeen, 'no scroll-drag used');
run(250); eq(win.scrollY, MAXY, 'contact transition completed (page bottom)'); eq(S.get().section, 'contact', 'section = contact');

console.log('10. leaving Contact by scrolling up returns the stack, then scroll rules resume');
scrollBy(4500, 12); run(400);
eq(S.get().stacked, false, 'unstacked'); ok(SEQ.every((c) => rows[c.packetId].style.opacity === ''), 'folders restored');
eq(S.get().timelineOrder, ID.slice(0, 5), 'timeline filled by scroll rules afterwards'); eq(violations, [], 'invariants');

console.log('11. Contact with some files already placed only stacks the rest');
reset(); scrollBy(3100, 12); run(120); { const placedNow = S.get().timelineOrder.slice();
ok(placedNow.length > 1 && placedNow.length < 6, `partially filled (${placedNow.length})`); E.navigate('contact'); run(450);
eq(S.get().timelineOrder, placedNow, 'placed files untouched'); eq(ID.filter((id) => S.get().clips[id] === 'stacked'), ID.slice(placedNow.length), 'only stored ones stacked'); }

console.log('12. island controls: play auto-scrolls, pause, 2x, forward / rewind page by page');
reset(); E.play(); run(60); ok(S.get().playing && win.scrollY > 0, 'play advances the playhead'); const y1 = win.scrollY;
E.play(); ok(!S.get().playing, 'pause'); run(40); eq(win.scrollY, y1, 'pause holds the playhead');
reset(); E.play(); run(60); const slow = win.scrollY; reset(); E.toggleSpeed(); E.play(); run(60); ok(win.scrollY > slow * 1.8, '2x runs about twice as fast'); E.toggleSpeed();
reset(); E.forward(); run(200); eq(win.scrollY, 2080, 'forward -> start of the next page'); E.forward(); run(200); eq(win.scrollY, 2980, 'forward again'); ok(S.get().timelineOrder.length >= 3, 'files were dragged on the way');
E.rewind(); run(300); eq(win.scrollY, 2080, 'rewind (page start reached) -> previous page'); run(200); eq(S.get().timelineOrder, ['CLIP_01', 'CLIP_02'], 'later file pulled back into its folder');
reset(); E.play(); run(3000); eq(S.get().playing, false, 'play stops at the end'); ok(win.scrollY >= MAXY - 1, 'reached the end');
reset(); E.play(); run(40); win.scrollY += 400; run(2); eq(S.get().playing, false, 'user scroll pauses auto-play (no fighting)');
reset(); E.play(); run(40); ok(S.get().playing, 'playing before page click'); listeners['pointerdown']?.forEach((fn) => fn({ target: { closest: () => null } })); eq(S.get().playing, false, 'page click pauses auto-play');
reset(); E.play(); run(40); listeners['pointerdown']?.forEach((fn) => fn({ target: { closest: (sel) => sel === '.isl' ? {} : null } })); ok(S.get().playing, 'click inside island does not pause via pointerdown');

console.log('13. hero: scroll == playhead, auto-play, cut selection');
reset(); E.heroPlayPause(); run(60); ok(S.get().heroPlaying && win.scrollY > 0, 'auto-play advances scroll'); ok(S.get().heroTime > 0, 'hero time follows');
win.scrollY += 300; run(2); eq(S.get().heroPlaying, false, 'user scroll pauses auto-play');
reset(); E.heroToggleSpeed(); E.heroPlayPause(); run(2000); eq(S.get().heroPlaying, false, 'stops at end of sequence'); ok(S.get().heroProgress > 0.99, 'reached end');
reset(); E.heroSelectCut(2); run(1500); ok(Math.abs(S.get().heroTime - 34.94) < 0.1, `plays cut 3 only (${S.get().heroTime.toFixed(2)}s)`); eq(S.get().heroCutIndex, 2, 'still showing cut 3');
E.heroRewind(); run(200); eq(S.get().heroCutIndex, 2, 'rewind deep in a cut restarts it'); E.heroRewind(); run(200); eq(S.get().heroCutIndex, 1, 'rewind at a cut start -> previous cut'); E.heroForward(); run(200); eq(S.get().heroCutIndex, 2, 'forward -> next cut');
reset(); scrollBy(600, 10); ok(S.get().navPlayhead > 0 && S.get().navPlayhead < 1 / 6, 'hero nav playhead advances inside the Hero segment');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);