import { useCallback, useEffect, useMemo, useRef } from 'react';
import MediaSlot from './MediaSlot.jsx';

// Reusable GPU-friendly Right-to-Left (R -> L) continuous marquee track.
// Used by Signature Cuts (16:9) and Skills (16:9 + 9:16) with independent instances.
// Hovering pauses only THIS track at its exact pixel position and resumes seamlessly on leave.
export default function HorizontalMarqueeTrack({
  items,
  speed = 28,
  variant = 'landscape', // 'landscape' | 'portrait'
  className = '',
  itemClassName = '',
  edgeFades = true,
  ariaLabel = 'Video showcase track',
  onSelect,
  onHoverItem,
}) {
  const innerRef = useRef(null);
  const group1Ref = useRef(null);
  const posRef = useRef(0);
  const rafRef = useRef(null);
  const lastRef = useRef(null);
  const pausedRef = useRef(false);
  const hoverTimerRef = useRef(null);

  // Repeat base items cleanly inside Group 1 so Group 1 always exceeds viewport width
  const baseGroup = useMemo(() => {
    if (!items || !items.length) return [];
    const minCount = variant === 'portrait' ? 8 : 6;
    const out = [];
    while (out.length < minCount) {
      out.push(...items);
    }
    return out;
  }, [items, variant]);

  const tick = useCallback(
    (ts) => {
      const inner = innerRef.current;
      const group1 = group1Ref.current;

      if (!inner || !group1) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      const groupW = group1.offsetWidth;
      if (!groupW || reduced) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (lastRef.current === null) lastRef.current = ts;
      const dt = Math.min((ts - lastRef.current) / 1000, 0.1);
      lastRef.current = ts;

      if (!pausedRef.current) {
        // Right -> Left motion: offset decreases from 0 down to -groupW
        posRef.current -= speed * dt;
        if (posRef.current <= -groupW) {
          posRef.current += groupW;
        }
        inner.style.transform = `translate3d(${posRef.current.toFixed(2)}px, 0, 0)`;
      }

      rafRef.current = requestAnimationFrame(tick);
    },
    [speed]
  );

  useEffect(() => {
    posRef.current = 0;
    lastRef.current = null;
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    };
  }, [tick, baseGroup.length]);

  const handleTrackEnter = useCallback(() => {
    pausedRef.current = true;
    lastRef.current = null;
  }, []);

  const handleTrackLeave = useCallback(() => {
    pausedRef.current = false;
    lastRef.current = null;
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  }, []);

  const handleItemHover = useCallback(
    (item) => {
      if (!onHoverItem) return;
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = setTimeout(() => {
        onHoverItem(item);
      }, 65);
    },
    [onHoverItem]
  );

  if (!baseGroup.length) return null;

  return (
    <div
      className={`hmq ${variant === 'portrait' ? 'hmq--portrait' : 'hmq--landscape'} ${className}`}
      aria-label={ariaLabel}
      onMouseEnter={handleTrackEnter}
      onMouseLeave={handleTrackLeave}
    >
      {edgeFades && (
        <>
          <div className="hmq__fade hmq__fade--left" aria-hidden="true" />
          <div className="hmq__fade hmq__fade--right" aria-hidden="true" />
        </>
      )}

      <div className="hmq__inner" ref={innerRef}>
        <div className="hmq__group" ref={group1Ref}>
          {baseGroup.map((it, i) => (
            <div
              className={`hmq__item ${itemClassName}`}
              data-aspect={it.aspect}
              key={`g1-${it.id}-${i}`}
              onMouseEnter={() => handleItemHover(it)}
              onFocus={() => onHoverItem?.(it)}
            >
              <MediaSlot item={it} onClick={() => onSelect?.(it)} />
            </div>
          ))}
        </div>

        <div className="hmq__group" aria-hidden="true">
          {baseGroup.map((it, i) => (
            <div
              className={`hmq__item ${itemClassName}`}
              data-aspect={it.aspect}
              key={`g2-${it.id}-${i}`}
              onMouseEnter={() => handleItemHover(it)}
            >
              <MediaSlot item={it} onClick={() => onSelect?.(it)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
