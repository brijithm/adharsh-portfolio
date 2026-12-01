// heroSequence — the single choreography controller for the Hero editing performance.
//
// ONE continuous async script drives everything, state by state. Each state finishes before the next
// begins, and there is exactly one frame pump: every awaited frame advances the player clock once
// (player.tick), publishes the needle (store.emitFrame) and resumes whoever is waiting. There are no
// competing intervals and no CSS-keyframe timelines steering the show.
//
// The controller never touches the DOM or React directly. It talks to:
//   store   — heroWorkspaceStore   (UI state + fast playhead)
//   player  — heroPlayer           (the one authoritative playback clock)
//   env     — { nextFrame, isVisible, rectOf, cursor }  (injected, so it can be run headless in tests)
//
// States (in order):
//   INITIAL, PICKUP_FIRST, DROP_FIRST, PLAY_FIRST, PICKUP_SECOND, DROP_SECOND, SELECT_1X, PLAY_SECOND,
//   RETURN_SECOND, PICKUP_THIRD, DROP_THIRD, SELECT_2X, PLAY_THIRD, REWIND_THIRD, RESUME_THIRD,
//   PICKUP_FOURTH, DROP_FOURTH, SELECT_1X_AGAIN, PLAY_FOURTH, REVEAL_UNDO, CLICK_UNDO,
//   RESET_TIMELINE, RETURN_CURSOR, RESTART
import { HERO_SEQ as C, CARRY } from './heroSequenceConfig.js';

export const CANCELLED = Symbol('hero-sequence-cancelled');

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const centre = (r, fx = 0.5, fy = 0.5) => ({ x: r.x + r.w * fx, y: r.y + r.h * fy });
const durFor = ([near, far], d) => Math.round(lerp(near, far, clamp01(d / 1000)));
const fitScale = (r) => Math.min(r.w / CARRY.w, r.h / CARRY.h);
const tipFor = (cardCentre) => ({ x: cardCentre.x - CARRY.dx, y: cardCentre.y - CARRY.dy });

const CYAN = 'rgba(6,182,212,0.95)';
const RED = 'rgba(229,9,20,0.95)';

export function createHeroSequence({ store, player, env }) {
  const cursor = env.cursor;
  let cancelled = false;
  let waiters = [];
  let pos = { x: 0, y: 0 };      // cursor tip
  let swing = 1;                 // alternates the bow of each curved path
  let tilt = 0;                  // carried-card tilt (smoothed by velocity)

  // ───────────────────────── the one frame pump ─────────────────────────
  async function pump() {
    while (!cancelled) {
      const raw = await env.nextFrame();
      const visible = env.isVisible();
      const dt = visible ? raw : 0;           // hidden / off-screen: everything holds still
      player.setSuspended(!visible);
      player.tick(dt);
      store.emitFrame();
      const ws = waiters; waiters = [];
      ws.forEach((r) => r(dt));
    }
    const ws = waiters; waiters = [];
    ws.forEach((r) => r(0));
  }

  const frame = async () => {
    const dt = await new Promise((r) => waiters.push(r));
    if (cancelled) throw CANCELLED;
    return dt;
  };
  async function wait(ms) { let t = 0; while (t < ms) t += await frame(); }
  async function tween(ms, fn, ease = easeInOut) {
    let t = 0;
    fn(ease(0));
    while (t < ms) { t += await frame(); fn(ease(clamp01(t / ms))); }
  }
  // fire-and-forget task that still obeys cancellation
  const spawn = (fn) => fn().catch((e) => { if (e !== CANCELLED) console.error('[hero]', e); });

  const phase = async (name, fn) => { store.set({ phase: name }); await fn(); };
  const R = (id) => {
    const r = env.rectOf(id);
    if (!r) throw new Error(`[hero] target "${id}" is not in the DOM`);
    return r;
  };

  // ───────────────────────── cursor primitives ─────────────────────────
  const place = (p) => { pos = p; cursor.setPos(p.x, p.y); };
  const click = (p, color) => cursor.ripple(p.x, p.y, color);

  // Curved, eased travel toward a LIVE target (re-measured every frame). With `carry`, the file rides
  // the cursor hotspot: pose + glowing trail are updated on the same frame.
  async function travel(getTarget, range, { carry = null, onProgress = null } = {}) {
    const from = { ...pos };
    const ms = durFor(range, dist(from, getTarget()));
    swing = -swing;
    let prevX = from.x;
    await tween(ms, (e) => {
      const to = getTarget();
      const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy) || 1;
      const bow = Math.min(90, d * 0.16) * swing;
      const cx = (from.x + to.x) / 2 + (-dy / d) * bow;
      const cy = (from.y + to.y) / 2 + (dx / d) * bow;
      const u = 1 - e;
      place({
        x: u * u * from.x + 2 * u * e * cx + e * e * to.x,
        y: u * u * from.y + 2 * u * e * cy + e * e * to.y,
      });
      if (carry) {
        tilt += (Math.max(-6, Math.min(6, (pos.x - prevX) * 0.8)) - tilt) * 0.18;
        prevX = pos.x;
        cursor.setCarry(carry.cutIndex, { dx: CARRY.dx, dy: CARRY.dy, scale: 1, rot: 2 + tilt, opacity: 1 });
        cursor.trail(pos.x + CARRY.dx, pos.y + CARRY.dy);
      }
      if (onProgress) onProgress(e);
    });
  }

  // Mouse-down on a file: it lifts out of its source rect into the carry pose (250–450 ms).
  async function lift(cutIndex, fromRect) {
    const c = centre(fromRect);
    const sx = c.x - pos.x, sy = c.y - pos.y, ss = fitScale(fromRect);
    await tween(C.pickupMs, (e) => {
      cursor.setCarry(cutIndex, {
        dx: lerp(sx, CARRY.dx, e), dy: lerp(sy, CARRY.dy, e),
        scale: lerp(ss, 1, e), rot: lerp(0, 2, e), opacity: 1,
      });
      cursor.trail(pos.x + lerp(sx, CARRY.dx, e), pos.y + lerp(sy, CARRY.dy, e));
    }, easeOut);
  }

  // Mouse-up over a target rect: the carried card settles into it (300–500 ms), then disappears.
  async function drop(cutIndex, toRect, onMid) {
    const c = centre(toRect);
    const ex = c.x - pos.x, ey = c.y - pos.y, es = fitScale(toRect);
    const t0 = tilt;
    let fired = false;
    await tween(C.placeMs, (e) => {
      cursor.setCarry(cutIndex, {
        dx: lerp(CARRY.dx, ex, e), dy: lerp(CARRY.dy, ey, e),
        scale: lerp(1, es, e), rot: lerp(2 + t0, 0, e), opacity: 1 - smooth(0.6, 1, e),
      });
      if (!fired && e >= 0.55) { fired = true; onMid && onMid(); }
    }, easeOut);
    if (!fired) onMid && onMid();
    cursor.setCarry(null);
    tilt = 0;
  }

  // ───────────────────────── composite gestures ─────────────────────────
  const binPoint = (i) => { const r = R(`hpml-card-${i}`); return centre(r, 0.56, 0.46); };

  async function pickFromBin(cutIndex) {
    await travel(() => binPoint(cutIndex), C.move);          // natural curved approach
    store.set({ hoverCardIndex: cutIndex });                  // hover feedback
    await wait(C.hoverMs);                                    // short pause before selecting
    cursor.setPressed(true);                                  // mouse-down
    click(pos, CYAN);
    store.set({ activeMediaCardIndex: cutIndex });            // card lifts + cyan glow
    await wait(C.pressMs + 80);
    store.set({ draggedClipIndex: cutIndex, hoverCardIndex: null });
    await lift(cutIndex, R(`hpml-card-${cutIndex}`));         // file rides the cursor
  }

  async function carryToTimeline(cutIndex, spec) {
    const start = store.timelineEnd();
    store.set({ dropTarget: { start, length: spec.length }, slotHot: false });
    await frame();                                            // let the drop slot render before measuring
    const slot = () => R('htl-drop-target');
    let hot = false;
    await travel(() => tipFor(centre(slot())), C.carry, {
      carry: { cutIndex },
      onProgress: (e) => { if (!hot && e > 0.58) { hot = true; store.set({ slotHot: true }); } },
    });
    await wait(230);                                          // positions the file precisely
    cursor.setPressed(false);                                 // mouse-up
    click(pos, CYAN);
    let clip = null;
    await drop(cutIndex, slot(), () => {
      clip = store.addClip({ cutIndex, start, length: spec.length });
      store.set({ dropTarget: null, slotHot: false, draggedClipIndex: null, activeMediaCardIndex: null });
    });
    await wait(C.settleMs);
    return clip;
  }

  async function clickControl(id, key, action) {
    await travel(() => centre(R(id)), C.move);
    await wait(170);                                          // brief pause over the button
    cursor.setPressed(true);
    click(pos, RED);
    store.set({ pressedControl: key });
    await wait(C.pressMs * 0.6);
    cursor.setPressed(false);
    if (action) await action();                               // the click lands on mouse-up
    await wait(C.pressMs * 0.5);
    store.set({ pressedControl: null });
  }

  async function parkBeside(id, dx, dy) {                     // step aside so the footage stays unobstructed
    const r = R(id);
    const p = { x: r.x + r.w / 2 + dx, y: r.y + r.h / 2 + dy };
    await travel(() => p, [420, 620]);
  }

  async function untilStopped() { while (player.isPlaying()) await frame(); }
  const homePoint = () => { const r = R('hpml-panel'); return { x: r.x + r.w * 0.62, y: r.y + 20 }; };

  // ───────────────────────── one full performance ─────────────────────────
  async function cycle(first) {
    const fx = C.clips;
    let clip1, clip2, clip3, clip4;

    await phase('INITIAL', async () => {
      store.reset(); player.reset();
      cursor.setCarry(null); cursor.setPressed(false);
      if (first) { place(homePoint()); cursor.show(true); }
      await wait(first ? 1100 : 300);
    });

    // ── SCENE 01 ── first video / 3 s
    await phase('PICKUP_FIRST', () => pickFromBin(fx.first.cut));
    await phase('DROP_FIRST', async () => { clip1 = await carryToTimeline(fx.first.cut, fx.first); });
    await phase('PLAY_FIRST', async () => {
      player.setClip(clip1);
      await clickControl('htl-play-btn', 'play', () => { player.setStopAt(clip1.length); player.play(); });
      spawn(() => parkBeside('htl-play-btn', 34, 22));
      await untilStopped();                                   // needle runs 00:00 -> end of clip 1
    });

    // ── SCENE 02 ── second video / 1x / 8 s
    await phase('PICKUP_SECOND', () => pickFromBin(fx.second.cut));
    await phase('DROP_SECOND', async () => {
      clip2 = await carryToTimeline(fx.second.cut, fx.second);
      player.setClip(clip2);                                  // needle already sits at the start of clip 2
    });
    await phase('SELECT_1X', () => clickControl('htl-speed-1x', 'speed-1x', () => player.setSpeed(1)));
    await phase('PLAY_SECOND', async () => {
      await clickControl('htl-play-btn', 'play', () => { player.setStopAt(clip2.length); player.play(); });
      spawn(() => parkBeside('htl-play-btn', 34, 22));
      await untilStopped();
    });
    await phase('RETURN_SECOND', async () => {
      const rect = () => R(`htl-clip-${clip2.id}`);
      await travel(() => centre(rect()), C.move);
      await wait(260);
      cursor.setPressed(true);                                // mouse-down on the timeline clip
      click(pos, CYAN);
      store.patchClip(clip2.id, { mode: 'lifted' });          // the clip lifts out of the timeline
      await wait(C.pressMs);
      await lift(fx.second.cut, rect());
      store.set({ returningCuts: [fx.second.cut] });          // destination card highlights
      const card = () => R(`hpml-card-${fx.second.cut}`);
      await travel(() => tipFor(centre(card())), C.carry, { carry: { cutIndex: fx.second.cut } });
      await wait(230);
      cursor.setPressed(false);                               // release over the original card
      click(pos, CYAN);
      await drop(fx.second.cut, card(), () => {
        store.patchClip(clip2.id, { mode: 'leaving' });       // file is home; the timeline clip fades out
      });
      await wait(C.settleMs);
      store.removeClip(clip2.id);
      store.set({ returningCuts: [] });
      player.setClip(null);
      const from = store.playhead.sec, to = store.timelineEnd();   // timeline reflows: needle follows
      await tween(C.playheadGlideMs, (e) => player.setPlayhead(lerp(from, to, e)));
    });

    // ── SCENE 03 ── third video / 2x / fast cut
    await phase('PICKUP_THIRD', () => pickFromBin(fx.third.cut));
    await phase('DROP_THIRD', async () => {
      clip3 = await carryToTimeline(fx.third.cut, fx.third);  // lands in the vacated 2nd position
      player.setClip(clip3);                                  // needle starts at that clip's left edge
    });
    await phase('SELECT_2X', () => clickControl('htl-speed-2x', 'speed-2x', () => player.setSpeed(2)));
    await phase('PLAY_THIRD', async () => {
      await clickControl('htl-play-btn', 'play', () => { player.setStopAt(C.fastPlaySourceSec); player.play(); });
      spawn(() => parkBeside('htl-play-btn', 34, 22));
      await untilStopped();                                   // 9 s of footage at 2x ≈ 4.5 s
    });
    await phase('REWIND_THIRD', async () => {
      await clickControl('htl-rewind-btn', 'rewind', async () => {
        store.set({ isRewinding: true, rewindLabel: `-${C.rewindSeconds}s` });
        const from = player.getClipTime(), to = Math.max(0, from - C.rewindSeconds);
        await tween(C.rewindTweenMs, (e) => player.seekClip(lerp(from, to, e)));   // the footage itself seeks back
        await wait(240);
        store.set({ isRewinding: false });
      });
    });
    await phase('RESUME_THIRD', async () => {
      await clickControl('htl-play-btn', 'play', () => { player.setStopAt(null); player.play(); });
      spawn(() => parkBeside('htl-play-btn', 34, 22));
      await untilStopped();
    });

    // ── SCENE 04 ── fourth video: automatic cut, no drag
    await phase('PICKUP_FOURTH', () => pickFromBin(fx.fourth.cut));
    await phase('DROP_FOURTH', async () => {
      clip4 = await carryToTimeline(fx.fourth.cut, fx.fourth);   // dragged and dropped like the others
      player.setClip(clip4);                                     // needle sits at the start of clip 4
    });
    await phase('SELECT_1X_AGAIN', () => clickControl('htl-speed-1x', 'speed-1x', () => player.setSpeed(1)));
    await phase('PLAY_FOURTH', async () => {
      await clickControl('htl-play-btn', 'play', () => { player.setStopAt(clip4.length); player.play(); });
      spawn(() => parkBeside('htl-play-btn', 34, 22));
      await untilStopped();                                      // 10 s at 1x, needle 13 -> 23
    });

    // ── SCENE 05 ── undo, reset, repeat
    await phase('REVEAL_UNDO', async () => {
      store.set({ showUndoButton: true });
      const r = R('htl-speed-2x');
      const beside = { x: r.x + r.w + 14, y: r.y + r.h * 0.5 };
      await travel(() => beside, C.move);
      await wait(420);
    });
    await phase('CLICK_UNDO', async () => {
      await clickControl('htl-undo-btn', 'undo', null);
    });
    await phase('RESET_TIMELINE', async () => {
      const clips = [...store.get().timeline].reverse();      // last clip leaves first
      const fromSec = store.playhead.sec;
      player.setClip(null);                                   // the needle is now free to glide home
      const flights = clips.map((c, i) => spawnFlight(c, i * C.flyBackStaggerMs));
      const glide = spawn(async () => {
        await wait(C.flyBackStaggerMs);
        await tween(C.flyBackMs + 200, (e) => player.setPlayhead(lerp(fromSec, 0, e)));
      });
      await Promise.all([...flights, glide]);
      player.reset();                                         // 00:00, 1x, stopped, no active clip
      store.set({ showUndoButton: false, activeCutIndex: 0, speed: 1 });
      await wait(260);
    });
    await phase('RETURN_CURSOR', async () => {
      await travel(homePoint, [900, 1200]);
      await wait(900);                                        // pauses naturally before the loop restarts
    });
    await phase('RESTART', async () => {});
  }

  // One timeline clip flying back to its own media card.
  function spawnFlight(c, delayMs) {
    return spawn(async () => {
      await wait(delayMs);
      const from = R(`htl-clip-${c.id}`);
      const st = store.get();
      store.set({ flyingCuts: [...st.flyingCuts, c.cutIndex] });
      store.patchClip(c.id, { mode: 'leaving' });
      const ghost = cursor.ghost(c.cutIndex, from);
      const dest = () => R(`hpml-card-${c.cutIndex}`);
      const swingSign = swing = -swing;
      await tween(C.flyBackMs, (e) => {
        const d = dest();
        const a = centre(from), b = centre(d);
        const bell = Math.sin(Math.PI * e);
        ghost.set({
          x: lerp(a.x, b.x, e) - lerp(from.w, d.w, e) / 2,
          y: lerp(a.y, b.y, e) - lerp(from.h, d.h, e) / 2 - bell * 46 * swingSign,
          w: lerp(from.w, d.w, e), h: lerp(from.h, d.h, e),
          opacity: 1 - smooth(0.82, 1, e),
        });
      });
      ghost.remove();
      store.set({
        flyingCuts: store.get().flyingCuts.filter((i) => i !== c.cutIndex),
        returningCuts: [...store.get().returningCuts, c.cutIndex],
      });
      store.removeClip(c.id);
      await wait(C.settleMs + 60);
      store.set({ returningCuts: store.get().returningCuts.filter((i) => i !== c.cutIndex) });
    });
  }

  // ───────────────────────── lifecycle ─────────────────────────
  async function run({ maxCycles = Infinity } = {}) {
    cancelled = false;
    const pumping = pump();
    let n = 0;
    try {
      while (!cancelled && n < maxCycles) {
        try {
          await cycle(n === 0);
          n++;
        } catch (e) {
          if (e === CANCELLED) break;
          console.error('[hero] sequence error — restarting the cycle', e);
          store.reset(); player.reset();
          cursor.setCarry(null); cursor.setPressed(false);
          await wait(1500);
        }
      }
    } catch (e) {
      if (e !== CANCELLED) console.error('[hero]', e);
    } finally {
      cancelled = true;
      await pumping;
    }
  }

  function stop() {
    cancelled = true;
    const ws = waiters; waiters = [];
    ws.forEach((r) => r(0));
    player.pause();
  }

  return { run, stop, getCursorPos: () => pos };
}