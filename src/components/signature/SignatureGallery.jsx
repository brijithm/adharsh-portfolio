import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MediaSlot from '../MediaSlot.jsx';
import { RevealBlock } from '../MotionText.jsx';

// Natural acceleration & deceleration curve (quintic ease-in-out)
function easeInOutQuint(t) {
  return t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
}

// Static mixed-aspect (16:9 / 9:16) horizontal gallery with smooth eased arrow navigation.
export default function SignatureGallery({ landscape = [], portrait = [], onSelect }) {
  const railRef = useRef(null);
  const itemRefs = useRef([]);
  const glideRafRef = useRef(0);
  const targetLeftRef = useRef(null);
  const edgeRafRef = useRef(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const items = useMemo(() => {
    const out = [];
    const maxLen = Math.max(landscape.length, portrait.length);
    for (let i = 0; i < maxLen; i++) {
      if (landscape[i]) out.push(landscape[i]);
      if (portrait[i]) out.push(portrait[i]);
    }
    return out;
  }, [landscape, portrait]);

  const updateEdgeDepth = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    const viewLeft = el.scrollLeft;
    const viewRight = viewLeft + el.clientWidth;
    const fadeZone = Math.min(80, el.clientWidth * 0.14);

    itemRefs.current.forEach((node) => {
      if (!node) return;
      const itemLeft = node.offsetLeft;
      const itemRight = itemLeft + node.offsetWidth;
      const clipLeft = Math.max(0, viewLeft - itemLeft);
      const clipRight = Math.max(0, itemRight - viewRight);
      const maxClip = Math.max(clipLeft, clipRight);
      const edgeT = fadeZone > 0 ? Math.min(1, maxClip / fadeZone) : 0;
      const opacity = 1 - edgeT * 0.34;
      const scale = 1 - edgeT * 0.025;
      node.style.opacity = opacity.toFixed(3);
      node.style.transform = edgeT > 0.01 ? `scale(${scale.toFixed(4)})` : 'scale(1)';
    });
  }, []);

  const updateScrollState = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    if (!edgeRafRef.current) {
      edgeRafRef.current = requestAnimationFrame(() => {
        edgeRafRef.current = 0;
        updateEdgeDepth();
      });
    }
  }, [updateEdgeDepth]);

  useEffect(() => {
    updateScrollState();
    const el = railRef.current;
    if (!el) return undefined;
    el.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState, { passive: true });
    return () => {
      el.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
      if (glideRafRef.current) cancelAnimationFrame(glideRafRef.current);
      if (edgeRafRef.current) cancelAnimationFrame(edgeRafRef.current);
    };
  }, [items.length, updateScrollState]);

  const findSnapTarget = useCallback((el, dir, baseLeft) => {
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const desiredStep = Math.max(280, Math.round(el.clientWidth * 0.52));
    const rawTarget = Math.max(0, Math.min(maxScroll, baseLeft + dir * desiredStep));

    // Snap cleanly toward the nearest card start relative to the first card's left padding
    const firstLeft = itemRefs.current[0]?.offsetLeft ?? 12;
    let best = rawTarget;
    let bestDist = Infinity;
    for (const node of itemRefs.current) {
      if (!node) continue;
      const cand = Math.max(0, Math.min(maxScroll, node.offsetLeft - firstLeft));
      if (dir > 0 && cand <= baseLeft + 12) continue;
      if (dir < 0 && cand >= baseLeft - 12) continue;
      const d = Math.abs(cand - rawTarget);
      if (d < bestDist) {
        bestDist = d;
        best = cand;
      }
    }
    return best;
  }, []);

  const scrollByStep = useCallback((dir) => {
    const el = railRef.current;
    if (!el) return;

    const base = targetLeftRef.current ?? el.scrollLeft;
    const targetLeft = findSnapTarget(el, dir, base);

    if (glideRafRef.current) {
      cancelAnimationFrame(glideRafRef.current);
      glideRafRef.current = 0;
    }

    const startLeft = el.scrollLeft;
    const delta = targetLeft - startLeft;
    if (Math.abs(delta) < 1) {
      targetLeftRef.current = null;
      return;
    }

    targetLeftRef.current = targetLeft;
    const duration = Math.min(760, Math.max(520, Math.abs(delta) * 0.95));
    const t0 = performance.now();

    const step = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = easeInOutQuint(p);
      el.scrollLeft = startLeft + delta * eased;
      updateEdgeDepth();

      if (p < 1) {
        glideRafRef.current = requestAnimationFrame(step);
      } else {
        glideRafRef.current = 0;
        targetLeftRef.current = null;
        updateScrollState();
      }
    };

    glideRafRef.current = requestAnimationFrame(step);
  }, [findSnapTarget, updateEdgeDepth, updateScrollState]);

  return (
    <div className="sig-stage" aria-label="Highlights gallery">
      <div className="sig-stage__nav" role="group" aria-label="Gallery navigation">
        <button
          type="button"
          className={`sig-stage__arrow ${!canPrev ? 'is-disabled' : ''}`}
          onClick={() => scrollByStep(-1)}
          disabled={!canPrev}
          aria-label="Previous highlights"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5" />
            <path d="M11 18l-6-6 6-6" />
          </svg>
        </button>
        <button
          type="button"
          className={`sig-stage__arrow ${!canNext ? 'is-disabled' : ''}`}
          onClick={() => scrollByStep(1)}
          disabled={!canNext}
          aria-label="Next highlights"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>

      <div className="sig-strip" ref={railRef}>
        {items.map((it, idx) => (
          <div
            key={it.id}
            ref={(node) => { itemRefs.current[idx] = node; }}
            className={`sig-strip__item ${it.aspect === '9:16' ? 'sig-strip__item--916' : 'sig-strip__item--169'}`}
          >
            <RevealBlock variant="card" delayMs={Math.min(idx, 5) * 75}>
              <MediaSlot item={it} onClick={() => onSelect?.(it)} />
            </RevealBlock>
          </div>
        ))}
      </div>
    </div>
  );
}
