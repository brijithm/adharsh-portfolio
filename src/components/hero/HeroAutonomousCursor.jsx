// HeroAutonomousCursor — the independent visual layer for the performing editor.
//
// This component owns NO choreography. It renders the cursor, the carried file, the glowing trail,
// click ripples and flight ghosts, and exposes an imperative API to heroSequence.js. Everything that
// changes per frame is written straight to the DOM through refs: zero React re-renders while it moves.
// The layer has pointer-events:none, so a visitor's real mouse is never affected.
import { useEffect, useRef } from 'react';
import { heroCuts } from '../../data/media.js';
import { fmt } from '../../lib/time.js';
import { heroWorkspaceStore } from './heroWorkspaceStore.js';
import { heroPlayer } from './heroPlayer.js';
import { createHeroSequence } from './heroSequence.js';
import { getHeroVideoSource } from './heroVideoSource.js';
import { CARRY } from './heroSequenceConfig.js';

const TRAIL_SEGMENTS = 16;
const TRAIL_LIFE_MS = 520;

export default function HeroAutonomousCursor({ containerRef }) {
  const layerRef = useRef(null);
  const pointerRef = useRef(null);
  const arrowRef = useRef(null);
  const carryRef = useRef(null);
  const carryImgRef = useRef(null);
  const carryTitleRef = useRef(null);
  const carryDurRef = useRef(null);
  const trailRef = useRef(null);
  const fxRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const layer = layerRef.current;
    if (!container || !layer) return undefined;

    // ── rect lookup: always measured live, relative to the workspace ──
    const rectOf = (id) => {
      const el = document.getElementById(id);
      if (!el) return null;
      const b = container.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height };
    };

    // ── visibility gate: off-screen / background tab => the show holds still ──
    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.05 });
    io.observe(container);
    const isVisible = () => visible && !document.hidden;

    // ── the frame source (single rAF chain, owned by the sequence's pump) ──
    let rafId = 0;
    let pending = null;
    let last = performance.now();
    const nextFrame = () => new Promise((res) => {
      pending = res;
      rafId = requestAnimationFrame((t) => {
        const dt = Math.min(64, Math.max(0, t - last));
        last = t;
        pending = null;
        res(dt);
      });
    });

    // ── cursor / carry / trail / fx primitives ──
    let tip = { x: -200, y: -200 };
    let carryCut = null;
    const trailPts = [];
    const lines = Array.from(trailRef.current.querySelectorAll('line'));

    const api = {
      setPos(x, y) {
        tip = { x, y };
        pointerRef.current.style.transform = `translate3d(${x - 2}px, ${y - 2}px, 0)`;
      },
      setPressed(on) { arrowRef.current.classList.toggle('is-pressed', on); },
      show(on) { pointerRef.current.classList.toggle('is-shown', on); },

      setCarry(cutIndex, pose) {
        const el = carryRef.current;
        if (cutIndex == null || !pose) { el.style.display = 'none'; carryCut = null; return; }
        if (carryCut !== cutIndex) {
          carryCut = cutIndex;
          const cut = heroCuts[cutIndex];
          carryImgRef.current.src = getHeroVideoSource(cut).thumbnail || '';
          carryTitleRef.current.textContent = cut.filename || cut.title;
          carryDurRef.current.textContent = fmt(cut.duration);
          el.style.display = 'block';
        }
        // the file stays welded to the cursor hotspot: centre = tip + (dx, dy)
        el.style.transform =
          `translate3d(${tip.x + pose.dx - CARRY.w / 2}px, ${tip.y + pose.dy - CARRY.h / 2}px, 0) ` +
          `rotate(${pose.rot}deg) scale(${pose.scale})`;
        el.style.opacity = String(pose.opacity);
      },

      trail(x, y) { trailPts.push({ x, y, t: performance.now() }); if (trailPts.length > TRAIL_SEGMENTS + 1) trailPts.shift(); },

      ripple(x, y, color) {
        const d = document.createElement('div');
        d.className = 'hcur-ripple is-active';
        d.style.left = `${x}px`; d.style.top = `${y}px`;
        if (color) d.style.borderColor = color;
        fxRef.current.appendChild(d);
        const kill = () => d.remove();
        d.addEventListener('animationend', kill, { once: true });
        setTimeout(kill, 700);
      },

      ghost(cutIndex, rect) {
        const cut = heroCuts[cutIndex];
        const g = document.createElement('div');
        g.className = 'hcur-ghost';
        g.style.backgroundImage = `url("${getHeroVideoSource(cut).thumbnail}")`;
        fxRef.current.appendChild(g);
        const set = (r) => {
          g.style.transform = `translate3d(${r.x}px, ${r.y}px, 0)`;
          g.style.width = `${r.w}px`; g.style.height = `${r.h}px`;
          g.style.opacity = String(r.opacity ?? 1);
        };
        set({ ...rect, opacity: 1 });
        return { set, remove: () => g.remove() };
      },
    };

    // trail is drawn on the shared frame callback (no extra rAF)
    const drawTrail = () => {
      const now = performance.now();
      const n = trailPts.length;
      for (let i = 0; i < lines.length; i++) {
        const a = trailPts[n - 2 - i], b = trailPts[n - 1 - i];
        const ln = lines[i];
        if (!a || !b) { ln.style.opacity = '0'; continue; }
        const age = now - b.t;
        const fade = Math.max(0, 1 - age / TRAIL_LIFE_MS) * (1 - i / lines.length);
        ln.setAttribute('x1', a.x); ln.setAttribute('y1', a.y);
        ln.setAttribute('x2', b.x); ln.setAttribute('y2', b.y);
        ln.setAttribute('stroke-width', String(1 + 2.6 * (1 - i / lines.length)));
        ln.style.opacity = String(fade * 0.8);
      }
    };
    const offFrame = heroWorkspaceStore.onFrame(drawTrail);

    const seq = createHeroSequence({
      store: heroWorkspaceStore,
      player: heroPlayer,
      env: { nextFrame, isVisible, rectOf, cursor: api },
    });
    seq.run();

    return () => {
      seq.stop();
      cancelAnimationFrame(rafId);
      if (pending) pending(0);
      offFrame();
      io.disconnect();
      fxRef.current?.replaceChildren();
    };
  }, [containerRef]);

  return (
    <div className="hcur-layer" ref={layerRef} aria-hidden="true">
      <svg className="hcur-trail-svg" ref={trailRef}>
        <g className="hcur-trail-group">
          {Array.from({ length: TRAIL_SEGMENTS }, (_, i) => (
            <line key={i} stroke="rgba(6,182,212,0.95)" strokeLinecap="round" opacity="0" />
          ))}
        </g>
      </svg>

      <div className="hcur-fx" ref={fxRef} />

      <div
        className="hcur-drag-card"
        ref={carryRef}
        style={{ width: CARRY.w, height: CARRY.h, display: 'none' }}
      >
        <img className="hcur-drag-thumb" ref={carryImgRef} alt="" />
        <div className="hcur-drag-info">
          <span className="hcur-drag-title" ref={carryTitleRef} />
          <span className="hcur-drag-dur" ref={carryDurRef} />
        </div>
      </div>

      <div className="hcur-pointer" ref={pointerRef}>
        <svg className="hcur-svg" ref={arrowRef} width="22" height="28" viewBox="0 0 22 28">
          <path
            d="M2 2 L2 21 L7 16.4 L10.4 24 L13.6 22.6 L10.2 15.2 L16.8 15.2 Z"
            fill="#ffffff" stroke="#0a0a0a" strokeWidth="1.4" strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}