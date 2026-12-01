// Scroll-driven editing engine: hero timeline + folder -> island drags + playback.
// Scroll position is the single source of truth. Drags are a *reconciliation* of "files the scroll
// position asks for" against "files actually on the timeline", so staying on one scroll position can
// never insert twice, and reversing direction simply retargets the running drag back to its folder.
import { flushSync } from 'react-dom';
import { SECTIONS } from '../data/sections.js';
import { heroCuts } from '../data/media.js';
import { CLIP_SEQUENCE, CLIP_BY_ID, EDITOR_CONFIG as C, STACK_CARD } from '../data/packets.js';
import { editorStore as store } from './editorStore.js';
import { bezierAt, clamp01, easeInOutCubic, flightPose, lerp, rectOf, sequencePose, smoothstep, stackRect } from './motion.js';

const HERO_TOTAL = heroCuts.reduce((sum, c) => sum + c.duration, 0);
const HERO_BOUNDS = (() => {
  let acc = 0;
  return heroCuts.map((c) => { const start = acc; acc += c.duration; return { start, end: acc }; });
})();
const CONTACT_INDEX = SECTIONS.findIndex((s) => s.id === C.contactId);
const WEIGHTS = SECTIONS.map((s) => s.weight ?? 1);
const WEIGHT_SUM = WEIGHTS.reduce((a, b) => a + b, 0);

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
// A scroll position can land a few ms either side of a cut boundary (pixel rounding), so the
// boundary test is nudged: a playhead sitting on a cut's first frame belongs to that cut.
const CUT_EPS = 0.03;
const cutIndexAt = (sec) => {
  for (let i = 0; i < HERO_BOUNDS.length; i++) if (sec + CUT_EPS < HERO_BOUNDS[i].end) return i;
  return HERO_BOUNDS.length - 1;
};

// ---- module state --------------------------------------------------------------------------
let running = false, rafId = 0, lastNow = 0, canFlush = false, resizeObserver = null;
let layout = { tops: [], heights: [], runway: 1, docEnd: 1, geom: [], spans: [] };
let thresholds = [];
let desired = 0;            // how many files the scroll position currently asks for
let lastY = 0;
let navLock = false;        // true while a direct-navigation click owns the scroll position
let motion = null;          // the one file being dragged: { idx, id, t, dir }  (t: 0 in folder .. 1 in slot)
let stackAnim = null;       // Contact stacking: { t, dir, ids, packetIds, vec, onDone }
let tween = null;           // programmatic scroll
let auto = null;            // auto-play that drives scroll: { mode: 'hero' | 'site', y, stopY }
let expectedY = 0;
const refs = { chip: new Map(), slot: new Map(), flyer: new Map(), packet: new Map() };
const singles = { stackZone: null, cursor: null, trailPath: null, trailArrow: null, playBtn: null, island: null, ghost: null, panel: null, heroNav: null };
let finalRect = null;        // where the island ends up (measured from a hidden ghost with the island's CSS)
const CURSOR_TIP = { x: 2, y: 1 }; // pointer tip inside the cursor svg (16x20 box)

const commit = (patch) => (canFlush ? flushSync(() => store.set(patch)) : store.set(patch));
const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
const countAt = (probeY) => { let n = 0; for (const t of thresholds) { if (t <= probeY) n++; else break; } return n; };

// ---- registration (called from React ref callbacks) ------------------------------------------
function register(kind, id, el) {
  const m = refs[kind];
  if (!m) return;
  if (el) m.set(id, el); else m.delete(id);
}
const registerSingle = (name, el) => { if (name in singles) singles[name] = el || null; };

// ---- layout / thresholds ---------------------------------------------------------------------
function sectionBox(id) {
  const el = document.getElementById(id);
  if (!el) return null;
  return el.parentElement?.classList?.contains('hero-runway') ? el.parentElement : el;
}
function measureLayout() {
  const y = window.scrollY, vh = window.innerHeight;
  const tops = [], heights = [];
  SECTIONS.forEach((s) => {
    const box = sectionBox(s.id);
    if (!box) { tops.push(Infinity); heights.push(0); return; }
    const r = box.getBoundingClientRect();
    tops.push(r.top + y); heights.push(r.height);
  });
  const heroEl = document.getElementById('hero');
  const runwayEl = heroEl?.parentElement?.classList?.contains('hero-runway') ? heroEl.parentElement : null;
  const runway = runwayEl && heroEl ? runwayEl.offsetHeight - heroEl.offsetHeight : (heights[0] || vh) * 0.6;
  const docEnd = Math.max(1, maxScroll() + vh * C.probe);
  layout = { tops, heights, runway: Math.max(0, runway), docEnd };

  let prev = -Infinity;
  thresholds = CLIP_SEQUENCE.map((c) => {
    prev = Math.max(prev, tops[c.sectionIndex] + (c.at ?? 0) * heights[c.sectionIndex]);
    return prev;
  });
  // Each container is as long as its page (percent of the whole scroll), with a floor so a short page
  // still gets a usable container; the playhead then crosses container i exactly while page i scrolls.
  const spans = CLIP_SEQUENCE.map((c, i) => {
    const start = Math.min(docEnd, tops[c.sectionIndex]);
    const next = CLIP_SEQUENCE[i + 1] ? Math.min(docEnd, tops[CLIP_SEQUENCE[i + 1].sectionIndex]) : docEnd;
    return { start, end: Math.max(start, next) };
  });
  const min = C.minContainerPct / 100;
  const raw = spans.map((sp) => (sp.end - sp.start) / docEnd);
  const small = raw.map((w) => w < min);
  const fixed = small.filter(Boolean).length * min;
  const big = raw.reduce((a, w, i) => (small[i] ? a : a + w), 0);
  const widths = raw.map((w, i) => (small[i] ? min : big > 0 ? (w * (1 - fixed)) / big : w));
  let acc = 0;
  const geomFrac = widths.map((w) => { const g = { left: acc, width: w }; acc += w; return g; });
  layout.geom = geomFrac; layout.spans = spans;
  const geom = geomFrac.map((g) => ({ left: g.left * 100, width: g.width * 100 }));
  if (JSON.stringify(geom) !== JSON.stringify(store.get().slotGeom)) store.set({ slotGeom: geom });
  if (singles.ghost) finalRect = rectOf(singles.ghost);
}

// ---- hero navbar -> island morph, scrubbed by scroll (so it reverses when scrolling back up) -------
function applyMorph(y, vh) {
  if (!finalRect && singles.ghost) finalRect = rectOf(singles.ghost);
  const morphStart = layout.runway > 0 ? (layout.runway - C.morphStartVh * vh) : 0;
  const morphSpan = layout.runway > 0 ? (C.morphSpanVh * vh) : Math.max(1, 0.45 * vh);
  const m = clamp01((y - morphStart) / morphSpan);
  const e = easeInOutCubic(m), F = finalRect, nav = singles.heroNav, isl = singles.island, pan = singles.panel;
  if (isl && F && F.w) {
    let H = nav ? rectOf(nav) : null; // the hero navbar's live position: the island grows out of it
    if (!H || !H.w) H = { x: F.x, y: -F.h, w: F.w, h: F.h };
    else if (H.y < 8 && H.y > -H.h * 2) H = { ...H, y: 8 };
    isl.style.transform = `translate3d(${lerp(H.x, F.x, e)}px, ${lerp(H.y, F.y, e)}px, 0)`;
    isl.style.width = `${lerp(H.w, F.w, e)}px`;
    isl.style.height = `${lerp(H.h, F.h, e)}px`;
    isl.style.borderRadius = `${lerp(8, 16, e)}px`; // segment-sized corners -> island corners
    isl.style.opacity = smoothstep(0, 0.12, m).toFixed(3);
    isl.style.visibility = m > 0.001 ? 'visible' : 'hidden';
    isl.style.setProperty('--morph', m.toFixed(3));
  }
  pan?.style.setProperty('--morph', m.toFixed(3));
  if (nav) nav.style.opacity = (1 - smoothstep(0.08, 0.5, m)).toFixed(3); // segments hand over to the containers
  return m;
}

// ---- drag layer (flying file, cursor, dashed trail) -------------------------------------------
function hideFlyer(id) { const f = refs.flyer.get(id); if (f) f.style.visibility = 'hidden'; }
function hideDrag(id) {
  if (id) hideFlyer(id);
  const { cursor, trailPath, trailArrow } = singles;
  if (cursor) { cursor.style.visibility = 'hidden'; cursor.style.opacity = '0'; }
  if (trailPath) trailPath.style.opacity = '0';
  if (trailArrow) trailArrow.style.opacity = '0';
  singles.playBtn?.style.setProperty('--press', '0');
}
function placeFlyer(id, p) {
  const f = refs.flyer.get(id);
  if (!f) return;
  f.style.width = `${p.w}px`;
  f.style.height = `${p.h}px`;
  f.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) rotate(${p.rot}deg) scale(${p.scale})`;
  f.style.setProperty('--lift', p.lift.toFixed(3));
  f.style.visibility = 'visible';
}
function placeCursor(p) {
  const el = singles.cursor;
  if (!el) return;
  el.style.transform = `translate3d(${p.tip.x - CURSOR_TIP.x}px, ${p.tip.y - CURSOR_TIP.y}px, 0) scale(${p.cursorScale.toFixed(3)})`;
  el.style.opacity = p.cursorOpacity.toFixed(3);
  el.style.visibility = 'visible';
}
function placeTrail(p, dir) {
  const { trailPath, trailArrow } = singles;
  if (!trailPath || !trailArrow) return;
  const end = dir > 0 ? 1 : 0, N = 26, pts = [];
  for (let k = 0; k <= N; k++) pts.push(bezierAt(p.path, p.s + (end - p.s) * (k / N))); // the route still ahead of the file
  trailPath.setAttribute('d', `M${pts.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' L')}`);
  const a = pts[N - 1], b = pts[N], ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  trailArrow.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
  trailPath.style.opacity = p.trailOpacity.toFixed(3); trailArrow.style.opacity = p.trailOpacity.toFixed(3);
}
function clearRowStyles() {
  refs.packet.forEach((el) => { el.style.transform = ''; el.style.opacity = ''; el.style.transition = ''; });
}

// ---- silent reconcile (no animation): used by direct navigation and initial load -------------
function snapTo(count) {
  if (motion) { hideDrag(motion.id); motion = null; }
  if (stackAnim) { stackAnim.ids.forEach(hideFlyer); stackAnim = null; }
  clearRowStyles();
  const ids = CLIP_SEQUENCE.slice(0, count).map((c) => c.id);
  const clips = {};
  CLIP_SEQUENCE.forEach((c) => { clips[c.id] = ids.includes(c.id) ? 'placed' : 'stored'; });
  const last = ids[ids.length - 1] ?? null;
  const lm = last ? CLIP_BY_ID[last] : null;
  commit({
    clips, timelineOrder: ids, stacked: false, animating: false,
    activeClipId: last, activePacketId: lm?.packetId ?? null, activeFolderId: lm?.folderId ?? null,
  });
}

// ---- Interactions 01 + 03: folder <-> island drags -------------------------------------------
function writeMotion() {
  const chip = refs.chip.get(motion.id), slot = refs.slot.get(motion.id);
  if (!chip || !slot) return;
  const src = rectOf(chip), dst = rectOf(slot);
  if (!src.w || !dst.w) { hideDrag(motion.id); return; } // folder panel not laid out (e.g. hidden on small screens)
  const btnEl = singles.playBtn, btn = btnEl ? rectOf(btnEl) : null;
  const p = sequencePose(src, dst, btn && btn.w ? btn : null, motion.t);
  placeFlyer(motion.id, { ...p, scale: 1 + 0.08 * p.hold, lift: p.hold });
  placeCursor(p);
  placeTrail(p, motion.dir);
  btnEl?.style.setProperty('--press', p.press.toFixed(3)); // the Play button depresses when the cursor clicks it
}
function beginMotion(idx, dir) {
  const s = store.get(), clip = CLIP_SEQUENCE[idx];
  motion = { idx, id: clip.id, t: dir > 0 ? 0 : 1, dir };
  commit({
    timelineOrder: dir > 0 ? [...s.timelineOrder, clip.id] : s.timelineOrder, // slot is reserved up front
    clips: { ...s.clips, [clip.id]: 'flying' },
    animating: true, activeClipId: clip.id, activePacketId: clip.packetId, activeFolderId: clip.folderId,
  });
  writeMotion();
}
function finishMotion(target) {
  const { id } = motion;
  motion = null;
  hideDrag(id);
  const s = store.get();
  if (target === 1) {
    commit({ clips: { ...s.clips, [id]: 'placed' }, animating: false, playing: auto?.mode === 'site' }); // only playing if auto-scroll is actually running
  } else {
    // the slot is only released now that the file is back in its folder
    const order = s.timelineOrder.filter((x) => x !== id);
    const last = order[order.length - 1] ?? null;
    const lm = last ? CLIP_BY_ID[last] : null;
    commit({
      clips: { ...s.clips, [id]: 'stored' }, timelineOrder: order, animating: false,
      activeClipId: last, activePacketId: lm?.packetId ?? null, activeFolderId: lm?.folderId ?? null,
    });
  }
}
function tickReconcile(dt) {
  if (stackAnim || store.get().stacked) return;
  if (!motion) {
    if (navLock) return;
    const s = store.get();
    const slots = s.timelineOrder.length;
    if (slots === desired) return;
    if (!s.dockVisible) { snapTo(desired); return; } // nothing visible to animate
    if (slots < desired) beginMotion(slots, 1); else beginMotion(slots - 1, -1);
    return;
  }
  // a drag is running: its target always follows the live scroll position (retarget / reverse)
  const target = motion.idx < desired ? 1 : 0;
  motion.dir = target === 1 ? 1 : -1;
  const more = target === 1 ? desired - (motion.idx + 1) : motion.idx - desired;
  const factor = 1 + 0.6 * Math.max(0, more); // catch up faster when several files are queued
  const step = ((dt * 1000) / (reduced() ? 160 : C.insertMs)) * factor;
  motion.t = clamp01(motion.t + (target === 1 ? step : -step));
  writeMotion();
  if (target === 1 && motion.t >= 1) finishMotion(1);
  else if (target === 0 && motion.t <= 0) finishMotion(0);
}

// ---- Interaction 02 (Contact): empty folders, collect, stack into the island ------------------
function measureVectors(packetIds) {
  const vec = {};
  const zone = singles.stackZone;
  if (!zone) return vec;
  const z = rectOf(zone);
  packetIds.forEach((pid) => {
    const el = refs.packet.get(pid);
    if (!el) return;
    const keep = el.style.transform;
    el.style.transform = '';
    const r = rectOf(el);
    el.style.transform = keep;
    vec[pid] = { dx: z.x + z.w / 2 - (r.x + r.w / 2), dy: z.y + z.h / 2 - (r.y + r.h / 2) };
  });
  return vec;
}
function stackRegion() { // the free part of the timeline: right of the last placed container
  const st = store.get(), g = st.slotGeom[st.timelineOrder.length];
  return g ? { left: g.left, width: 100 - g.left } : { left: 0, width: 100 };
}
function stackTarget(i, n) { return stackRect(rectOf(singles.stackZone), stackRegion(), i, n, STACK_CARD); }

function writeStack() {
  const a = stackAnim;
  if (!a || !singles.stackZone) return;
  const n = a.ids.length, S = C.stackStagger;
  a.ids.forEach((id, i) => {
    const chip = refs.chip.get(id);
    if (!chip) return;
    const src = rectOf(chip);
    if (!src.w) return;
    const lt = clamp01(a.t * (1 + S * (n - 1)) - i * S);
    placeFlyer(id, flightPose(src, stackTarget(i, n), lt, { rot: 0, arc: 28 }));
  });
  // Folders in refs.packet remain untouched so the persistent folder container stays visible across all pages.
}
function startStack(ids, onDone) {
  const packetIds = [...new Set(ids.map((id) => CLIP_BY_ID[id].packetId))];
  stackAnim = { t: 0, dir: 1, ids, packetIds, vec: measureVectors(packetIds), onDone };
  const clips = { ...store.get().clips };
  ids.forEach((id) => { clips[id] = 'stacking'; });
  commit({ clips, animating: true });
  writeStack();
}
function beginUnstack() {
  const s = store.get();
  const ids = CLIP_SEQUENCE.filter((c) => s.clips[c.id] === 'stacked').map((c) => c.id);
  if (!ids.length) { commit({ stacked: false }); return; }
  const packetIds = [...new Set(ids.map((id) => CLIP_BY_ID[id].packetId))];
  stackAnim = { t: 1, dir: -1, ids, packetIds, vec: measureVectors(packetIds) };
  const clips = { ...s.clips };
  ids.forEach((id) => { clips[id] = 'stacking'; });
  commit({ clips, stacked: false, animating: true });
  writeStack();
}
function tickStack(dt) {
  const a = stackAnim;
  if (!a) return;
  a.t = clamp01(a.t + a.dir * ((dt * 1000) / (reduced() ? 200 : C.stackMs)));
  writeStack();
  if (a.dir > 0 && a.t >= 1) {
    a.ids.forEach(hideFlyer);
    const clips = { ...store.get().clips };
    a.ids.forEach((id) => { clips[id] = 'stacked'; });
    stackAnim = null;
    commit({ clips, stacked: true, animating: false });
    a.onDone?.();
  } else if (a.dir < 0 && (a.t <= 0 || store.get().morph <= 0.05)) {
    a.ids.forEach(hideFlyer);
    clearRowStyles();
    const clips = { ...store.get().clips };
    a.ids.forEach((id) => { clips[id] = 'stored'; });
    stackAnim = null;
    commit({ clips, stacked: false, animating: false });
  }
}

// ---- programmatic scrolling ------------------------------------------------------------------
function tweenScroll(to, done) {
  const from = window.scrollY;
  to = Math.min(maxScroll(), Math.max(0, to));
  const dist = Math.abs(to - from);
  if (dist < 2) { tween = null; done?.(); return; }
  tween = { from, to, start: performance.now(), dur: Math.min(1800, Math.max(800, dist * 0.7)), done };
  expectedY = from;
}
function tickTween(now) {
  if (!tween) return;
  const k = clamp01((now - tween.start) / tween.dur);
  const y = tween.from + (tween.to - tween.from) * easeInOutCubic(k);
  expectedY = y;
  window.scrollTo({ top: y, behavior: 'instant' });
  if (k >= 1) { const d = tween.done; tween = null; d?.(); }
}
function interrupt() { // the visitor took over the scroll position
  tween = null; auto = null; navLock = false;
  store.set({ heroPlaying: false, playing: false, navMode: 'scroll' });
}
function endDirect() { navLock = false; store.set({ navMode: 'scroll' }); }
const targetY = (index) => (index <= 0 ? 0 : Math.min(maxScroll(), layout.tops[index]));

// ---- auto-play: scroll position == playhead, so playing just advances the scroll ---------------
function startAuto(mode, stopY = Infinity) {
  auto = { mode, y: window.scrollY, stopY };
  expectedY = auto.y;
  store.set(mode === 'hero' ? { heroPlaying: true, playing: false } : { playing: true, heroPlaying: false });
}
function stopAuto() {
  auto = null;
  const s = store.get();
  if (s.heroPlaying || s.playing) store.set({ heroPlaying: false, playing: false });
}
function tickAuto(dt) {
  if (!auto) return;
  const s = store.get();
  const pps = auto.mode === 'hero' ? (layout.runway / HERO_TOTAL) * s.heroSpeed : C.autoPxPerSec * s.speed;
  const limit = Math.min(auto.mode === 'hero' ? layout.runway : maxScroll(), auto.stopY);
  auto.y = Math.min(limit, auto.y + pps * dt);
  expectedY = auto.y;
  window.scrollTo({ top: auto.y, behavior: 'instant' });
  if (auto.y >= limit || (auto.mode === 'site' && auto.y >= maxScroll() - 2)) stopAuto();
}

// ---- Interaction 02: direct navigation -------------------------------------------------------
function navigate(id) {
  const index = SECTIONS.findIndex((s) => s.id === id);
  if (index < 0) return;
  measureLayout();
  stopAuto();
  tween = null;
  navLock = true;
  commit({ navMode: 'direct' });
  if (index === CONTACT_INDEX) {
    navigateContact(() => { navLock = true; tweenScroll(targetY(index), endDirect); });
    return;
  }
  const y = targetY(index);
  desired = countAt(y + window.innerHeight * C.probe);
  snapTo(desired); // no drag animation: the timeline simply matches the destination
  tweenScroll(y, endDirect);
}
function navigateContact(go) {
  if (motion) finishMotion(motion.idx < desired ? 1 : 0);
  if (stackAnim) { stackAnim.dir = 1; stackAnim.onDone = go; return; }
  const s = store.get();
  if (s.stacked) { go(); return; }
  const remaining = CLIP_SEQUENCE.filter((c) => s.clips[c.id] === 'stored').map((c) => c.id);
  if (!remaining.length) { go(); return; }
  desired = s.timelineOrder.length;
  startStack(remaining, go);
}

// ---- hero timeline ---------------------------------------------------------------------------
const secToY = (sec) => (sec / HERO_TOTAL) * layout.runway;
function heroPlayPause() {
  if (auto?.mode === 'hero') { stopAuto(); return; }
  stopAuto();
  tween = null;
  if (store.get().heroProgress >= 0.999) window.scrollTo({ top: 0, behavior: 'instant' });
  startAuto('hero');
}
function heroSelectCut(i) {
  const b = HERO_BOUNDS[i];
  if (!b) return;
  stopAuto();
  tweenScroll(secToY(b.start), () => startAuto('hero', secToY(b.end - 0.06))); // plays that cut only; stops just inside it
}
function heroStep(dir) {
  const wasPlaying = auto?.mode === 'hero';
  stopAuto();
  const { heroTime: t, heroCutIndex: idx } = store.get();
  let target;
  if (dir > 0) target = HERO_BOUNDS[idx + 1]?.start ?? HERO_TOTAL;
  else target = t - HERO_BOUNDS[idx].start > 1.2 ? HERO_BOUNDS[idx].start : HERO_BOUNDS[idx - 1]?.start ?? 0;
  tweenScroll(secToY(target), () => { if (wasPlaying && target < HERO_TOTAL) startAuto('hero'); });
}
const heroToggleSpeed = () => store.set({ heroSpeed: store.get().heroSpeed === 1 ? 2 : 1 });

// ---- island controls: play auto-scrolls the site; forward / rewind move page by page -----------
function playPause() {
  if (auto?.mode === 'site') { stopAuto(); return; }
  stopAuto();
  tween = null;
  if (window.scrollY >= maxScroll() - 2) window.scrollTo({ top: 0, behavior: 'instant' }); // replay from the top
  startAuto('site');
}
function pageStep(dir) {
  const wasPlaying = auto?.mode === 'site';
  stopAuto();
  const idx = store.get().activeNavIndex;
  let target;
  if (dir > 0) target = idx + 1 < SECTIONS.length ? targetY(idx + 1) : maxScroll();
  else {
    const into = window.scrollY + window.innerHeight * C.probe - layout.tops[idx];
    target = into > window.innerHeight * 0.5 ? targetY(idx) : targetY(Math.max(0, idx - 1)); // restart this page, else the previous one
  }
  // an ordinary scroll: files are dragged out / pulled back as the thresholds are crossed
  tweenScroll(target, () => { if (wasPlaying && target < maxScroll() - 2) startAuto('site'); });
}
const toggleSpeed = () => store.set({ speed: store.get().speed === 1 ? 2 : 1 });

// ---- scroll tracking -------------------------------------------------------------------------
function onScroll() {
  const y = window.scrollY, h = window.innerHeight;
  if ((tween || auto) && Math.abs(y - expectedY) > 3) interrupt();
  const prev = store.get();
  const direction = y > lastY + 0.5 ? 'down' : y < lastY - 0.5 ? 'up' : prev.direction;
  lastY = y;
  const probe = y + h * C.probe;
  const { tops, heights } = layout;
  let index = 0;
  for (let i = 0; i < tops.length; i++) if (tops[i] <= probe) index = i;
  if (y >= maxScroll() - 2) index = tops.length - 1; // bottom of the page counts as the last section

  const heroProgress = clamp01(y / layout.runway);
  const heroTime = heroProgress * HERO_TOTAL;
  const frac = index === 0 ? heroProgress : clamp01((probe - tops[index]) / Math.max(1, heights[index]));
  const before = WEIGHTS.slice(0, index).reduce((a, b) => a + b, 0);
  const navPlayhead = (before + frac * WEIGHTS[index]) / WEIGHT_SUM;
  const morph = applyMorph(y, h);
  const dockVisible = morph >= 0.99; // flights only run once the island has fully formed

  if (!navLock) {
    // two-sided band: a file is picked at its page start and only returns after passing it by hysteresisPx
    const hi = countAt(probe), lo = countAt(probe + C.hysteresisPx);
    if (hi > desired) desired = hi; else if (lo < desired) desired = lo;
    if (prev.stacked && !stackAnim && index < CONTACT_INDEX) beginUnstack();
    else if (stackAnim && stackAnim.dir < 0 && index >= CONTACT_INDEX) stackAnim.dir = 1; // retarget
  }
  // playhead: inside the container of the page being read, proportional to how far through that page we are
  const ci = CLIP_SEQUENCE.findIndex((c) => c.sectionIndex === index), sp = layout.spans[ci], gm = layout.geom[ci];
  const atEnd = y >= maxScroll() - 2;
  const pageFrac = sp ? (atEnd ? 1 : clamp01((probe - sp.start) / Math.max(1, sp.end - sp.start))) : 0;
  const playhead = atEnd ? 1 : clamp01(gm ? gm.left + gm.width * pageFrac : probe / layout.docEnd);
  store.set({
    scrollProgress: clamp01(y / maxScroll()), playhead, direction,
    section: SECTIONS[index].id, activeNavIndex: index,
    heroProgress, heroTime, heroCutIndex: cutIndexAt(heroTime), navPlayhead, dockVisible, morph,
  });
}

function onPointerDown(e) {
  if (!auto || auto.mode !== 'site') return;
  // Clicks inside the island controls keep their own behaviour
  if (e.target?.closest?.('.isl')) return;
  stopAuto();
}
// Debounce resize via RAF: prevents measureLayout (which calls getBoundingClientRect on every
// section) from firing on every micro-layout change the ResizeObserver triggers during
// scroll-induced sticky positioning updates.
let resizeRaf = 0;
const onResize = () => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => { measureLayout(); onScroll(); });
};

function tick(now) {
  if (!running) return;
  rafId = requestAnimationFrame(tick);
  canFlush = true;
  const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
  lastNow = now;
  tickTween(now); tickAuto(dt); tickStack(dt); tickReconcile(dt);
}

function start() {
  if (running) return stop;
  running = true; canFlush = false;
  store.reset();
  motion = null; stackAnim = null; tween = null; auto = null; navLock = false;
  measureLayout();
  lastY = window.scrollY;
  desired = countAt(window.scrollY + window.innerHeight * C.probe);
  snapTo(desired); // first load (or a reload mid-page) puts the timeline in place silently
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  if (typeof window !== 'undefined') window.addEventListener('pointerdown', onPointerDown, { passive: true });
  if (typeof ResizeObserver !== 'undefined') { resizeObserver = new ResizeObserver(onResize); resizeObserver.observe(document.body); }
  lastNow = performance.now();
  rafId = requestAnimationFrame(tick);
  return stop;
}
function stop() {
  if (!running) return;
  running = false; canFlush = false;
  cancelAnimationFrame(rafId);
  cancelAnimationFrame(resizeRaf); resizeRaf = 0;
  window.removeEventListener('scroll', onScroll);
  window.removeEventListener('resize', onResize);
  if (typeof window !== 'undefined') window.removeEventListener('pointerdown', onPointerDown);
  resizeObserver?.disconnect(); resizeObserver = null;
  refs.flyer.forEach((_, id) => hideFlyer(id));
  hideDrag();
  clearRowStyles();
  motion = null; stackAnim = null; tween = null; auto = null; navLock = false;
}

export const editorEngine = {
  start, register, registerSingle, navigate,
  play: playPause, forward: () => pageStep(1), rewind: () => pageStep(-1), toggleSpeed,
  heroPlayPause, heroForward: () => heroStep(1), heroRewind: () => heroStep(-1), heroToggleSpeed, heroSelectCut,
  debug: () => ({ desired, motion: motion && { ...motion }, stackAnim: !!stackAnim, navLock, auto: auto && { ...auto }, layout, thresholds }),
};
if (typeof window !== 'undefined' && import.meta.env?.DEV) window.__editor = { store, engine: editorEngine };