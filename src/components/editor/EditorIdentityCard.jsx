import { useCallback, useEffect, useRef, useState } from 'react';
import { editor } from '../../data/editor.js';
import { EDITOR_PHOTO } from '../../data/assets.js';
import { editorEngine } from '../../lib/editorEngine.js';
import { RevealBlock } from '../MotionText.jsx';

const W = 340;
const H = 472;

export const TEAR_ANGLE_DEG = 30;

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
  const drop = Math.min(W * Math.tan((TEAR_ANGLE_DEG * Math.PI) / 180), H * 0.48);
  // Positioned ~1.5 cm (~60px SVG units) lower to leave generous upper portrait space
  const y0 = H * 0.75 - drop / 2;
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

// Mirrored top-right fan deck geometry & sideways pull bounds
const MAX_PULL_DESKTOP = 166;
const THRESHOLD_DESKTOP = 72;
const MAX_PULL_MOBILE = 104;
const THRESHOLD_MOBILE = 48;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// Mirrored fan-shaped card deck:
// - Front portrait card sits diagonally (~-3.5deg) in foreground
// - Rear card fans underneath toward the TOP-RIGHT (~+9.5deg), with its
//   highlighted top-right tip displaying the integrated directional arrow + HIRE ME below
// - Grabbing anywhere on the exposed rear card / corner arrow pulls the entire card
//   cohesively sideways while gently rotating down toward -5deg -> Contact
export default function EditorIdentityCard() {
  const [isHovered, setIsHovered] = useState(false);
  const [dragState, setDragState] = useState({
    active: false,
    dx: 0,
    dy: 0,
    baseX: 38,
    baseY: -24,
    baseRot: 9.5,
  });
  const [pullCompleted, setPullCompleted] = useState(false);

  const stackRef = useRef(null);
  const pointerRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    maxPull: MAX_PULL_DESKTOP,
    threshold: THRESHOLD_DESKTOP,
  });
  const navTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
    };
  }, []);

  const completePullToContact = useCallback(() => {
    setPullCompleted(true);
    setDragState((prev) => ({ ...prev, active: false, dx: 0, dy: 0 }));

    if (navTimerRef.current) clearTimeout(navTimerRef.current);
    navTimerRef.current = setTimeout(() => {
      editorEngine.navigate('contact');
      setPullCompleted(false);
      setIsHovered(false);
    }, 320);
  }, []);

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (pullCompleted) return;
    e.preventDefault();
    e.stopPropagation();

    const narrow = typeof window !== 'undefined' && window.innerWidth <= 640;
    const maxPull = narrow ? MAX_PULL_MOBILE : MAX_PULL_DESKTOP;
    const threshold = narrow ? THRESHOLD_MOBILE : THRESHOLD_DESKTOP;
    const baseX = isHovered ? (narrow ? 42 : 58) : (narrow ? 28 : 38);
    const baseY = isHovered ? (narrow ? -22 : -32) : (narrow ? -18 : -24);
    const baseRot = isHovered ? (narrow ? 10 : 12) : (narrow ? 8 : 9.5);

    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointerRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      maxPull,
      threshold,
    };

    setDragState({
      active: true,
      dx: 0,
      dy: 0,
      baseX,
      baseY,
      baseRot,
    });
  };

  const handlePointerMove = (e) => {
    if (!pointerRef.current.active) return;
    const rawDx = e.clientX - pointerRef.current.startX;
    const rawDy = e.clientY - pointerRef.current.startY;
    const clampedDx = clamp(rawDx, -12, pointerRef.current.maxPull);
    const clampedDy = clamp(rawDy * 0.28, -22, 22);
    setDragState((prev) =>
      prev.dx === clampedDx && prev.dy === clampedDy
        ? prev
        : { ...prev, dx: clampedDx, dy: clampedDy }
    );
  };

  const handlePointerFinish = (e) => {
    if (!pointerRef.current.active) return;
    const rawDx = e.clientX - pointerRef.current.startX;
    const reachedThreshold = rawDx >= pointerRef.current.threshold;
    pointerRef.current.active = false;
    pointerRef.current.pointerId = null;

    if (reachedThreshold) {
      completePullToContact();
    } else {
      setDragState((prev) => ({ ...prev, active: false, dx: 0, dy: 0 }));
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!pullCompleted) {
        completePullToContact();
      }
    }
  };

  const maxPull = pointerRef.current.maxPull || MAX_PULL_DESKTOP;
  const threshold = pointerRef.current.threshold || THRESHOLD_DESKTOP;
  const pullProgress = dragState.active ? clamp(dragState.dx / maxPull, 0, 1) : 0;
  const angleProgress = dragState.active ? clamp(dragState.dx / (threshold * 1.65), 0, 1) : 0;
  const pastThreshold = dragState.active && dragState.dx >= threshold;

  let rearStyle;
  let frontStyle;

  if (pullCompleted) {
    rearStyle = {
      transform: 'translate3d(186px, -6px, 0) rotate(-5deg) skewY(0deg)',
    };
    frontStyle = {
      transform: 'translate3d(-12px, 4px, 0) rotate(-5deg)',
    };
  } else if (dragState.active) {
    // Balanced upper-mid pivot + top compensation ensures top and bottom edges move cohesively right
    const topFollowBoost = 44 * angleProgress;
    const x = dragState.baseX + dragState.dx + topFollowBoost;
    const y = dragState.baseY * (1 - pullProgress * 0.65) + dragState.dy;
    const rot = dragState.baseRot + (-5 - dragState.baseRot) * angleProgress;
    const shear = -pullProgress * 1.4;

    const frictionX = -Math.min(8, Math.max(0, dragState.dx) * 0.05);
    const frictionRot = -5 - pullProgress * 0.8;

    rearStyle = {
      transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) skewY(${shear.toFixed(2)}deg)`,
    };
    frontStyle = {
      transform: `translate3d(${(-8 + frictionX).toFixed(1)}px, ${(4 + dragState.dy * 0.14).toFixed(1)}px, 0) rotate(${frictionRot.toFixed(2)}deg)`,
    };
  }

  return (
    <RevealBlock as="aside" variant="card" className="idcard-wrap" delayMs={70} aria-label="Editor stacked identity card">
      <div
        ref={stackRef}
        className={[
          'idcard-stack',
          isHovered ? 'is-hovered' : '',
          dragState.active ? 'is-dragging' : '',
          pastThreshold ? 'is-ready' : '',
          pullCompleted ? 'is-pulled' : '',
        ].filter(Boolean).join(' ')}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          if (!dragState.active && !pullCompleted) setIsHovered(false);
        }}
      >
        {/* REAR CARD: Fanned behind front print toward TOP-RIGHT; integrated arrow + HIRE ME */}
        <div
          className="idcard-rear"
          style={rearStyle}
          aria-label="Hire me card"
        >
          <div className="idcard-rear__surface">
            <button
              type="button"
              className="idcard-rear__corner"
              aria-label="Grab arrow and pull card right or press Enter to open Contact"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerFinish}
              onPointerCancel={handlePointerFinish}
              onKeyDown={handleKeyDown}
            >
              <span className="idcard-rear__tip-glow" aria-hidden="true" />
              <span className="idcard-rear__arrow" aria-hidden="true">
                <svg viewBox="0 0 28 14" width="24" height="12" fill="none">
                  <path
                    d="M1 7H25M20 2L26 7L20 12"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="idcard-rear__hire">HIRE ME</span>
              <span className="idcard-rear__copy">
                Let&apos;s create something meaningful.
              </span>
              <span className="idcard-rear__cue">
                {pullCompleted ? 'CONTACT →' : pastThreshold ? 'RELEASE →' : 'PULL →'}
              </span>
            </button>
          </div>
        </div>

        {/* FRONT CARD: Top card in the mirrored fan deck (~-3.5deg) */}
        <div className="idcard" style={frontStyle}>
          <div className="idcard__corner-badge">
            <span>ED.01</span>
            <span className="idcard__corner-dot" aria-hidden="true" />
            <span>PROFILE</span>
          </div>

          <svg className="idcard__art" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Editor portrait artwork">
            <defs>
              <clipPath id="idcard-clip"><path d={PHOTO_PATH} /></clipPath>
              <linearGradient id="idcard-bg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#123242" />
                <stop offset="0.55" stopColor="#09131a" />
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
                  <circle cx="170" cy="152" r="56" fill="rgba(255,255,255,0.08)" />
                  <ellipse cx="170" cy="360" rx="134" ry="132" fill="rgba(255,255,255,0.06)" />
                </>
              )}
            </g>
            <path d={STITCH_PATH} className="idcard__stitch" />
          </svg>

          <div className="idcard__details">
            <h3 className="idcard__name">{editor.name}</h3>
            <p className="idcard__role">{editor.role}</p>
            <dl className="idcard__rows">
              {editor.details.map((d) => (
                <div key={d.label} className="idcard__row">
                  <dt>{d.label}</dt>
                  <dd>{d.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      <p className="idcard__hint">
        Grab the arrow on the top-right card tip and pull sideways
      </p>
    </RevealBlock>
  );
}
