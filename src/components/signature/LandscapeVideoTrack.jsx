import { useRef, useEffect, useCallback } from 'react';
import MediaSlot from '../MediaSlot.jsx';

// 27 px/sec — visibly cinematic (~25% faster than previous 22 px/s attempt)
const SPEED = 27;

// DIRECTION: LEFT → RIGHT
// The inner strip starts offset LEFT by one full group width (pos = -groupW).
// Each frame we ADD speed×dt to pos (moving toward 0 = moving the strip rightward).
// When pos reaches 0, Group 1 is now where Group 2 was — snap back to -groupW.
// Because both groups are identical the snap is 0px visually (seamless infinite loop).
export default function LandscapeVideoTrack({ items, onSelect }) {
  const innerRef   = useRef(null);
  const group1Ref  = useRef(null);

  // null = not yet initialized; we set it to -groupW on the first measured frame.
  const posRef     = useRef(null);
  const rafRef     = useRef(null);
  const lastRef    = useRef(null);
  const pausedRef  = useRef(false);

  // 6 cards per group → comfortably wider than any realistic widescreen viewport
  const baseGroup = [...items, ...items];

  const tick = useCallback((ts) => {
    const inner  = innerRef.current;
    const group1 = group1Ref.current;

    if (!inner || !group1) {
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    const groupW = group1.offsetWidth;
    if (!groupW) {
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    // ── First frame: position the strip so Group 2 is visible and Group 1 is off-left ──
    if (posRef.current === null) {
      posRef.current = -groupW;
      lastRef.current = ts;
      inner.style.transform = `translate3d(${posRef.current}px, 0, 0)`;
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    const dt = Math.min((ts - lastRef.current) / 1000, 0.1);
    lastRef.current = ts;

    if (!pausedRef.current) {
      // Move strip rightward (+x = rightward screen direction)
      posRef.current += SPEED * dt;

      // Seamless loop: when strip has moved one full group to the right (pos reaches 0),
      // Group 1 is now exactly where Group 2 was at the start. Snap back invisibly.
      if (posRef.current >= 0) {
        posRef.current -= groupW;
      }

      inner.style.transform = `translate3d(${posRef.current.toFixed(2)}px, 0, 0)`;
    }

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [tick]);

  // Hover → pause strip in place (position ref kept, lastRef cleared so dt=0 on resume)
  const pause  = useCallback(() => { pausedRef.current = true;  lastRef.current = null; }, []);
  const resume = useCallback(() => { pausedRef.current = false; lastRef.current = null; }, []);

  return (
    <div
      className="ltrack"
      aria-label="16:9 signature cuts"
      onMouseEnter={pause}
      onMouseLeave={resume}
    >
      {/* Edge fades: absolutely positioned inside .ltrack, never move */}
      <div className="ltrack__fade ltrack__fade--left"  aria-hidden="true" />
      <div className="ltrack__fade ltrack__fade--right" aria-hidden="true" />

      <div className="ltrack__inner" ref={innerRef}>
        {/* Group 1 — reference for measured loop distance */}
        <div className="ltrack__group" ref={group1Ref}>
          {baseGroup.map((it, i) => (
            <div className="ltrack__item" key={`g1-${it.id}-${i}`}>
              <MediaSlot item={it} onClick={() => onSelect?.(it)} />
            </div>
          ))}
        </div>

        {/* Group 2 — pixel-perfect DOM clone, seamless loop target */}
        <div className="ltrack__group" aria-hidden="true">
          {baseGroup.map((it, i) => (
            <div className="ltrack__item" key={`g2-${it.id}-${i}`}>
              <MediaSlot item={it} onClick={() => onSelect?.(it)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
