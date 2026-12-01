import { editor } from '../../data/editor.js';
import { EDITOR_PHOTO } from '../../data/assets.js';

const W = 340;
const H = 480;

// ---- Tear settings -------------------------------------------------------
// Angle of the torn edge measured from HORIZONTAL, in degrees.
// The brief says "approximately 60°" — which axis is meant is still to be
// confirmed, so it is one constant here. Drop is clamped so any value works.
export const TEAR_ANGLE_DEG = 30;
// --------------------------------------------------------------------------

function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildTear() {
  const r = rng(7);
  const drop = Math.min(W * Math.tan((TEAR_ANGLE_DEG * Math.PI) / 180), H * 0.5);
  const y0 = H * 0.7 - drop / 2;
  const pts = [];
  const edge = [];
  for (let x = 0; x <= W; x += 5) {
    const base = y0 + (x / W) * drop;
    const wob = Math.sin(x * 0.04 + 1.3) * 7 + Math.sin(x * 0.11 + 0.4) * 4 + (r() - 0.5) * 6;
    pts.push([x, base + wob]);
    edge.push([x, base + wob + 4 + r() * 6 + Math.sin(x * 0.07) * 2]);
  }
  return { pts, edge };
}

const f = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
const { pts, edge } = buildTear();
const PHOTO_PATH = `M0,0 L${W},0 L${[...pts].reverse().map(f).join(' L')} Z`;
const RIBBON_PATH = `M${pts.map(f).join(' L')} L${[...edge].reverse().map(f).join(' L')} Z`;
const STITCH_PATH = `M${pts.filter((_, i) => i % 3 === 0).map((p) => f([p[0], p[1] - 14])).join(' L')}`;

// One connected card. The tear is only the photo's lower edge.
export default function EditorIdentityCard() {
  return (
    <aside className="idcard" aria-label="Editor identity card">
      <svg className="idcard__art" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Portrait">
        <defs>
          <clipPath id="idcard-clip"><path d={PHOTO_PATH} /></clipPath>
          <linearGradient id="idcard-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0e2633" />
            <stop offset="1" stopColor="#050505" />
          </linearGradient>
        </defs>
        <path d={RIBBON_PATH} fill="#d8d1c2" />
        <g clipPath="url(#idcard-clip)">
          {EDITOR_PHOTO ? (
            <image href={EDITOR_PHOTO} x="0" y="0" width={W} height={H} preserveAspectRatio="xMidYMid slice" />
          ) : (
            <>
              <rect width={W} height={H} fill="url(#idcard-bg)" />
              <circle cx="170" cy="140" r="56" fill="rgba(255,255,255,.07)" />
              <ellipse cx="170" cy="330" rx="130" ry="120" fill="rgba(255,255,255,.06)" />
            </>
          )}
        </g>
        <path d={STITCH_PATH} className="idcard__stitch" />
      </svg>

      <div className="idcard__details">
        <h3 className="idcard__name">{editor.name}</h3>
        <p className="idcard__role">{editor.role}</p>
        <p className="idcard__statement">{editor.statement}</p>
        <dl className="idcard__rows">
          {editor.details.map((d) => (
            <div key={d.label}><dt>{d.label}</dt><dd>{d.value}</dd></div>
          ))}
        </dl>
      </div>
    </aside>
  );
}
