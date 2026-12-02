import { useRef, useEffect, useCallback } from 'react';
import MediaSlot from '../MediaSlot.jsx';
import { rotate } from '../../lib/time.js';

// Per-lane upward speeds (px/s) and initial stagger fractions matching the original 22s/26s/24s rhythm
const LANE_CONFIG = [
  { speed: 24, phase: 0 },
  { speed: 20, phase: 0.35 },
  { speed: 22, phase: 0.21 },
];

// Single lane moving continuously bottom → top via rAF with seamless wrap and hover pause
function PortraitLane({ items, speed, phase, onSelect }) {
  const innerRef = useRef(null);
  const group1Ref = useRef(null);
  const posRef = useRef(null);
  const rafRef = useRef(null);
  const lastRef = useRef(null);
  const pausedRef = useRef(false);

  const tick = useCallback((ts) => {
    const inner = innerRef.current;
    const group1 = group1Ref.current;

    if (!inner || !group1) {
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    const groupH = group1.offsetHeight;
    if (!groupH) {
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    if (posRef.current === null) {
      posRef.current = -(phase * groupH);
      lastRef.current = ts;
      inner.style.transform = `translate3d(0, ${posRef.current.toFixed(2)}px, 0)`;
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    const dt = lastRef.current === null ? 0 : Math.min((ts - lastRef.current) / 1000, 0.1);
    lastRef.current = ts;

    if (!pausedRef.current && dt > 0) {
      // Negative Y moves content upward (bottom → top)
      posRef.current -= speed * dt;
      while (posRef.current <= -groupH) {
        posRef.current += groupH;
      }
      inner.style.transform = `translate3d(0, ${posRef.current.toFixed(2)}px, 0)`;
    }

    rafRef.current = requestAnimationFrame(tick);
  }, [phase, speed]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [tick]);

  const pause = useCallback(() => {
    pausedRef.current = true;
    lastRef.current = null;
  }, []);

  const resume = useCallback(() => {
    pausedRef.current = false;
    lastRef.current = null;
  }, []);

  return (
    <div className="ptrack__lane" onMouseEnter={pause} onMouseLeave={resume}>
      <div className="ptrack__inner" ref={innerRef}>
        <div className="ptrack__group" ref={group1Ref}>
          {items.map((it, i) => (
            <MediaSlot key={`g1-${it.id}-${i}`} item={it} onClick={() => onSelect?.(it)} />
          ))}
        </div>
        <div className="ptrack__group" aria-hidden="true">
          {items.map((it, i) => (
            <MediaSlot key={`g2-${it.id}-${i}`} item={it} onClick={() => onSelect?.(it)} />
          ))}
        </div>
      </div>
    </div>
  );
}

// Three 9:16 lanes (scroll bottom → top independently, matching LandscapeVideoTrack's rAF marquee).
export default function PortraitVideoTrack({ items, lanes = 3, onSelect }) {
  return (
    <div className="ptrack" aria-label="9:16 signature cuts">
      {Array.from({ length: lanes }, (_, lane) => {
        const seq = rotate(items, lane);
        const cfg = LANE_CONFIG[lane % LANE_CONFIG.length];
        return (
          <PortraitLane
            key={lane}
            items={seq}
            speed={cfg.speed}
            phase={cfg.phase}
            onSelect={onSelect}
          />
        );
      })}
    </div>
  );
}
