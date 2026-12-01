// Dependency-free motion maths. Every pose is a pure function of progress t (0 = in the folder,
// 1 = in the timeline), so a drag reverses or retargets at any moment by moving t the other way.
export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Smooth easing: cubic-bezier(0.22, 1, 0.36, 1) for natural, fluid motion
export function cubicBezier(x1, y1, x2, y2) {
  return function (t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let s = t;
    for (let i = 0; i < 6; i++) {
      const f = 3 * (1 - s) * (1 - s) * s * x1 + 3 * (1 - s) * s * s * x2 + s * s * s - t;
      const df = 3 * (1 - s) * (1 - s) * x1 + 6 * (1 - s) * s * (x2 - x1) + 3 * s * s * (1 - x2);
      if (Math.abs(df) < 1e-5) break;
      s -= f / df;
    }
    s = clamp01(s);
    return 3 * (1 - s) * (1 - s) * s * y1 + 3 * (1 - s) * s * s * y2 + s * s * s;
  };
}

export const easeOutSmooth = cubicBezier(0.22, 1, 0.36, 1);
export const easeCinematic = easeInOutCubic;

export const rectOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
const centerOf = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

export function bezierAt(P, s) {
  const u = 1 - s;
  const a = u * u * u, b = 3 * u * u * s, c = 3 * u * s * s, d = s * s * s;
  return { x: a * P.p0.x + b * P.p1.x + c * P.p2.x + d * P.p3.x, y: a * P.p0.y + b * P.p1.y + c * P.p2.y + d * P.p3.y };
}

// Route a dragged file takes: leaves the folder sideways, then rises into its slot from below.
export function dragPath(S, D) {
  const dx = D.x - S.x, dy = D.y - S.y;
  return { p0: S, p1: { x: S.x + dx * 0.6, y: S.y }, p2: { x: D.x, y: D.y - dy * 0.55 }, p3: D };
}

// Grab (0..0.22): file lifts out of the folder and grows to carry size (450–600ms), cursor appears.
// Travel (0.15..0.85): along the curve with smooth ease and subtle tilt (900–1200ms).
// Drop (0.78..1): shrinks into the measured slot, cursor lets go (450–600ms).
export function dragPose(src, dst, t, { carry = { w: 84, h: 24 }, tilt = 6 } = {}) {
  const grab = smoothstep(0, 0.22, t), drop = smoothstep(0.78, 1, t);
  const hold = grab * (1 - drop);
  const travel = clamp01((t - 0.15) / 0.70);
  const s = easeInOutCubic(travel);
  const path = dragPath(centerOf(src), centerOf(dst));
  const c = bezierAt(path, s);
  const w = lerp(lerp(src.w, carry.w, grab), dst.w, drop);
  const h = lerp(lerp(src.h, carry.h, grab), dst.h, drop);
  return {
    x: c.x - w / 2, y: c.y - h / 2 - 10 * hold, w, h,
    rot: tilt * hold * (0.6 + 0.4 * Math.sin(Math.PI * s)), hold, s, path,
  };
}

// Whole gesture, one parameter t (0 = file in its folder .. 1 = file placed and Play pressed):
//   0 .. DROP      grab the file in its folder (450–600ms), carry along curve (900–1200ms), drop into slot (450–600ms)
//   DROP .. GLIDE  empty cursor travels to Play button with cubic-bezier(0.22, 1, 0.36, 1) arc (900–1200ms)
//   GLIDE .. PRESS click button (depresses deliberately), cursor lets go
// Reversing scrolling replays the exact sequence smoothly in reverse (retrieval 900–1200ms, placement 450–600ms).
export const SEQ = { drop: 0.64, glide: 0.86, press: 0.93 };
export function sequencePose(src, dst, btn, t) {
  const td = clamp01(t / SEQ.drop);
  const d = dragPose(src, dst, td);
  const hold = { x: d.x + d.w * 0.94, y: d.y + d.h * 0.62 }; // pointer grips the file's lower-right edge
  let tip = hold;
  if (btn) {
    const g = easeOutSmooth(clamp01((t - SEQ.drop) / (SEQ.glide - SEQ.drop)));
    tip = {
      x: lerp(hold.x, btn.x + btn.w * 0.6, g),
      y: lerp(hold.y, btn.y + btn.h * 0.68, g) - 12 * Math.sin(Math.PI * g), // a natural arc, like a deliberate hand moving
    };
  }
  const peak = SEQ.glide + 0.03;
  const press = smoothstep(SEQ.glide, peak, t) * (1 - smoothstep(peak, SEQ.press, t));
  const pick = smoothstep(0.05, 0.09, t) * (1 - smoothstep(0.09, 0.14, t)); // deliberate click on the file in the folder
  return {
    ...d, tip, press,
    cursorScale: 1 - 0.28 * Math.max(press, pick),
    cursorOpacity: smoothstep(0.02, 0.1, t) * (1 - smoothstep(SEQ.press, 1, t)),
    trailOpacity: smoothstep(0.12, 0.3, td) * (1 - smoothstep(0.84, 0.96, td)),
  };
}

// Plain interpolation between two rects (used by the Contact stacking flight).
export function flightPose(src, dst, t, { arc = 22, pop = 0.07, rot = 0 } = {}) {
  const e = easeInOutCubic(clamp01(t));
  const bell = Math.sin(Math.PI * e);
  return {
    x: lerp(src.x, dst.x, e), y: lerp(src.y, dst.y, e) - bell * arc,
    w: lerp(src.w, dst.w, e), h: lerp(src.h, dst.h, e),
    scale: 1 + bell * pop, rot: lerp(0, rot, e), lift: bell,
  };
}

// Where card i of an n-card row sits. `region` = the free part of the timeline ({ left, width } in % of the zone).
// Cards sit side by side with a gap, shrinking to fit, so they can never overlap each other or a placed container.
export function stackRect(zone, region, i, n, k) {
  const rx = zone.x + (zone.w * region.left) / 100, rw = (zone.w * region.width) / 100;
  const w = Math.max(8, Math.min(k.w, (rw - 2 * k.pad - (n - 1) * k.gap) / n));
  return { x: rx + k.pad + i * (w + k.gap), y: zone.y + 1, w, h: Math.max(8, zone.h - 2) };
}