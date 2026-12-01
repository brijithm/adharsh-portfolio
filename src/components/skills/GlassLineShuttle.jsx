import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

const ORB_R = 11;
const PAD = 15;
const SPAN = 30;
const BASE_Y = 14;

function buildPath(len, pos, bulge) {
  if (len <= 0) return '';
  const safePos = Math.max(PAD, Math.min(len - PAD, pos));
  const y0 = BASE_Y;
  const yp = y0 - bulge;

  const s1 = Math.max(0, safePos - SPAN);
  const c1x = Math.max(0, safePos - SPAN * 0.48);
  const c2x = Math.max(0, safePos - ORB_R * 0.92);
  const c3x = Math.min(len, safePos + ORB_R * 0.92);
  const c4x = Math.min(len, safePos + SPAN * 0.48);
  const e1 = Math.min(len, safePos + SPAN);

  return (
    `M 0 ${y0} L ${s1.toFixed(1)} ${y0} ` +
    `C ${c1x.toFixed(1)} ${y0}, ${c2x.toFixed(1)} ${yp.toFixed(1)}, ${safePos.toFixed(1)} ${yp.toFixed(1)} ` +
    `C ${c3x.toFixed(1)} ${yp.toFixed(1)}, ${c4x.toFixed(1)} ${y0}, ${e1.toFixed(1)} ${y0} ` +
    `L ${len.toFixed(1)} ${y0}`
  );
}

// Apple-inspired Liquid-Glass Sliding Orb below a smoothly bending line.
// No rolling rotation — pure silky inertia glide with velocity-reactive subtle stretch,
// smooth circular line bending, and arrow button scrolling support.
const GlassLineShuttle = forwardRef(function GlassLineShuttle(
  {
    ariaLabel = 'Shuttle navigation',
    atStart = false,
    atEnd = false,
    onArrowDown,
    onArrowUp,
    onScrub,
    counterText = null,
    className = '',
  },
  ref
) {
  const railRef = useRef(null);
  const svgRef = useRef(null);
  const pathRef = useRef(null);
  const glowPathRef = useRef(null);
  const orbRef = useRef(null);

  const lenRef = useRef(320);
  const displayFrac = useRef(0);
  const targetFrac = useRef(0);
  const bulgeRef = useRef(6.2);
  const targetBulge = useRef(6.2);
  const draggingRef = useRef(false);
  const rafId = useRef(0);
  const lastTs = useRef(0);

  const renderFrame = (frac, bulge, stretch = 1) => {
    const len = lenRef.current;
    const travel = Math.max(1, len - PAD * 2);
    const pos = PAD + frac * travel;
    const d = buildPath(len, pos, bulge);

    if (pathRef.current) pathRef.current.setAttribute('d', d);
    if (glowPathRef.current) glowPathRef.current.setAttribute('d', d);

    if (orbRef.current) {
      const orbX = pos - ORB_R;
      const orbY = BASE_Y - 4; // sits cleanly right below the line
      orbRef.current.style.transform = `translate3d(${orbX.toFixed(2)}px, ${orbY}px, 0) scaleX(${stretch.toFixed(3)})`;
    }
  };

  const step = (ts) => {
    if (!lastTs.current) lastTs.current = ts;
    const dt = Math.min((ts - lastTs.current) / 1000, 0.05);
    lastTs.current = ts;

    const alpha = 1 - Math.exp(-18 * dt);
    const fDiff = targetFrac.current - displayFrac.current;
    const bDiff = targetBulge.current - bulgeRef.current;

    displayFrac.current += fDiff * alpha;
    bulgeRef.current += bDiff * alpha;

    // Subtle Apple liquid-glass horizontal glide stretch proportional to slide velocity
    const stretch = 1 + Math.min(0.18, Math.abs(fDiff) * 2.2);
    renderFrame(displayFrac.current, bulgeRef.current, stretch);

    if (Math.abs(fDiff) < 0.0004 && Math.abs(bDiff) < 0.04) {
      displayFrac.current = targetFrac.current;
      bulgeRef.current = targetBulge.current;
      renderFrame(displayFrac.current, bulgeRef.current, 1);
      rafId.current = 0;
      lastTs.current = 0;
      return;
    }

    rafId.current = requestAnimationFrame(step);
  };

  const wake = () => {
    if (!rafId.current) {
      lastTs.current = 0;
      rafId.current = requestAnimationFrame(step);
    }
  };

  const setEngaged = (engaged) => {
    targetBulge.current = engaged ? 8.2 : 6.2;
    wake();
  };

  useImperativeHandle(ref, () => ({
    setProgress(nextFrac) {
      targetFrac.current = Math.min(1, Math.max(0, nextFrac));
      wake();
    },
  }));

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return undefined;

    const measure = () => {
      const len = rail.clientWidth;
      if (len > 0) {
        lenRef.current = len;
        if (svgRef.current) {
          svgRef.current.setAttribute('viewBox', `0 0 ${len} 38`);
        }
        renderFrame(displayFrac.current, bulgeRef.current, 1);
      }
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(rail);
    return () => {
      ro?.disconnect();
      if (rafId.current) cancelAnimationFrame(rafId.current);
    };
  }, []);

  const scrubClient = (e) => {
    const rail = railRef.current;
    if (!rail) return;
    const rect = rail.getBoundingClientRect();
    const usable = Math.max(1, rect.width - PAD * 2);
    const frac = Math.min(1, Math.max(0, (e.clientX - rect.left - PAD) / usable));
    targetFrac.current = frac;
    wake();
    onScrub?.(frac);
  };

  useEffect(() => {
    const onMove = (e) => {
      if (!draggingRef.current) return;
      scrubClient(e);
    };
    const onUp = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      setEngaged(false);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [onScrub]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className={`gls gls--horizontal ${className}`}
      role="group"
      aria-label={ariaLabel}
    >
      {/* Left Arrow */}
      <button
        type="button"
        className={`gls__arrow ${atStart ? 'is-disabled' : ''}`}
        disabled={atStart}
        onPointerDown={(e) => {
          e.stopPropagation();
          setEngaged(true);
          onArrowDown?.(-1);
        }}
        onPointerUp={() => {
          setEngaged(false);
          onArrowUp?.();
        }}
        onPointerLeave={() => {
          setEngaged(false);
          onArrowUp?.();
        }}
        aria-label="Scroll left"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>

      {/* Bending Line + Pure Sliding Frosted Glass Bead */}
      <div
        ref={railRef}
        className="gls__rail"
        onPointerDown={(e) => {
          draggingRef.current = true;
          setEngaged(true);
          scrubClient(e);
        }}
        onMouseEnter={() => setEngaged(true)}
        onMouseLeave={() => {
          if (!draggingRef.current) setEngaged(false);
        }}
      >
        <svg ref={svgRef} className="gls__svg" preserveAspectRatio="none" aria-hidden="true">
          <path ref={glowPathRef} className="gls__line-glow" fill="none" />
          <path ref={pathRef} className="gls__line" fill="none" />
        </svg>

        <div ref={orbRef} className="gls__orb" aria-hidden="true">
          <span className="gls__orb-sheen" />
        </div>
      </div>

      {/* Right Arrow */}
      <button
        type="button"
        className={`gls__arrow ${atEnd ? 'is-disabled' : ''}`}
        disabled={atEnd}
        onPointerDown={(e) => {
          e.stopPropagation();
          setEngaged(true);
          onArrowDown?.(1);
        }}
        onPointerUp={() => {
          setEngaged(false);
          onArrowUp?.();
        }}
        onPointerLeave={() => {
          setEngaged(false);
          onArrowUp?.();
        }}
        aria-label="Scroll right"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>

      {counterText && <span className="gls__counter">{counterText}</span>}
    </div>
  );
});

export default GlassLineShuttle;
