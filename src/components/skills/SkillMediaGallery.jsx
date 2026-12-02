import { useCallback, useEffect, useRef, useState } from 'react';
import MediaSlot from '../MediaSlot.jsx';
import GlassLineShuttle from './GlassLineShuttle.jsx';
import { RevealBlock } from '../MotionText.jsx';

// Non-repeating horizontal clip gallery:
// - Displays each curated clip strictly ONCE (no clones / duplicates).
// - Keeps floating Left/Right arrow paddles + adds the creative Glass-Orb Bending-Line shuttle rail.
export default function SkillMediaGallery({ items, aspect, label, onSelect, onHoverItem }) {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const shuttleRef = useRef(null);

  const curX = useRef(0);
  const targetX = useRef(0);
  const animActive = useRef(false);
  const holdDir = useRef(0);
  const holdStart = useRef(0);
  const rafId = useRef(0);
  const lastTs = useRef(0);
  const hoverTimer = useRef(null);
  const dragCtx = useRef({ active: false, startX: 0, startScroll: 0, moved: false });

  const [scrollState, setScrollState] = useState({
    overflow: false,
    atStart: true,
    atEnd: true,
    activeIdx: 0,
  });

  const isPortrait = aspect === '9:16';

  const getMaxScroll = () => {
    const vp = viewportRef.current;
    if (!vp) return 0;
    return Math.max(0, vp.scrollWidth - vp.clientWidth);
  };

  const syncVisuals = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const max = Math.max(0, vp.scrollWidth - vp.clientWidth);
    const x = vp.scrollLeft;
    const frac = max > 1 ? Math.min(1, Math.max(0, x / max)) : 0;

    shuttleRef.current?.setProgress(frac);

    const activeIdx = items.length > 1 ? Math.min(items.length - 1, Math.round(frac * (items.length - 1))) : 0;
    const next = {
      overflow: max > 8,
      atStart: x <= 4,
      atEnd: x >= max - 4,
      activeIdx,
    };

    setScrollState((prev) =>
      prev.overflow === next.overflow &&
      prev.atStart === next.atStart &&
      prev.atEnd === next.atEnd &&
      prev.activeIdx === next.activeIdx
        ? prev
        : next
    );
  }, [items.length]);

  const stopLoop = useCallback(() => {
    animActive.current = false;
    if (rafId.current) {
      cancelAnimationFrame(rafId.current);
      rafId.current = 0;
    }
    lastTs.current = 0;
  }, []);

  const stepLoop = useCallback(
    (ts) => {
      const vp = viewportRef.current;
      if (!vp) {
        stopLoop();
        return;
      }

      if (!lastTs.current) lastTs.current = ts;
      const dt = Math.min((ts - lastTs.current) / 1000, 0.06);
      lastTs.current = ts;

      const max = Math.max(0, vp.scrollWidth - vp.clientWidth);

      if (holdDir.current !== 0) {
        const heldSec = (ts - holdStart.current) / 1000;
        const speed = heldSec > 0.16 ? 540 : 0;
        if (speed > 0) {
          targetX.current = Math.min(max, Math.max(0, targetX.current + holdDir.current * speed * dt));
        }
      }

      const diff = targetX.current - curX.current;
      if (Math.abs(diff) < 0.35 && holdDir.current === 0) {
        curX.current = targetX.current;
        vp.scrollLeft = curX.current;
        syncVisuals();
        stopLoop();
        return;
      }

      const alpha = 1 - Math.exp(-13 * dt);
      curX.current += diff * alpha;
      vp.scrollLeft = curX.current;
      syncVisuals();

      rafId.current = requestAnimationFrame(stepLoop);
    },
    [stopLoop, syncVisuals]
  );

  const ensureLoop = useCallback(() => {
    if (animActive.current) return;
    animActive.current = true;
    lastTs.current = 0;
    rafId.current = requestAnimationFrame(stepLoop);
  }, [stepLoop]);

  const glideTo = useCallback(
    (nextTarget) => {
      const vp = viewportRef.current;
      if (!vp) return;
      if (!animActive.current) curX.current = vp.scrollLeft;
      const max = getMaxScroll();
      targetX.current = Math.min(max, Math.max(0, nextTarget));
      ensureLoop();
    },
    [ensureLoop]
  );

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return undefined;
    curX.current = vp.scrollLeft;
    targetX.current = vp.scrollLeft;
    syncVisuals();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncVisuals) : null;
    ro?.observe(vp);
    if (trackRef.current) ro?.observe(trackRef.current);

    return () => {
      ro?.disconnect();
      stopLoop();
      if (hoverTimer.current) clearTimeout(hoverTimer.current);
    };
  }, [items, stopLoop, syncVisuals]);

  const handleNativeScroll = () => {
    if (!animActive.current && viewportRef.current) {
      curX.current = viewportRef.current.scrollLeft;
      targetX.current = curX.current;
    }
    syncVisuals();
  };

  const startPaddle = useCallback(
    (dir) => {
      const vp = viewportRef.current;
      if (!vp) return;
      const base = animActive.current ? targetX.current : vp.scrollLeft;
      const cardEl = trackRef.current?.querySelector('.skgal__item');
      const step = (cardEl ? cardEl.offsetWidth + 24 : 300) * 1.05;

      holdDir.current = dir;
      holdStart.current = performance.now();
      glideTo(base + dir * step);
    },
    [glideTo]
  );

  const endPaddle = useCallback(() => {
    holdDir.current = 0;
  }, []);

  const handleScrubFrac = useCallback(
    (frac) => {
      glideTo(frac * getMaxScroll());
    },
    [glideTo]
  );

  useEffect(() => {
    const onMove = (e) => {
      if (dragCtx.current.active && viewportRef.current) {
        const dx = e.clientX - dragCtx.current.startX;
        if (Math.abs(dx) > 6) dragCtx.current.moved = true;
        if (dragCtx.current.moved) {
          glideTo(dragCtx.current.startScroll - dx * 1.15);
        }
      }
    };
    const onUp = () => {
      if (dragCtx.current.active) {
        dragCtx.current.active = false;
        setTimeout(() => {
          dragCtx.current.moved = false;
        }, 40);
      }
      holdDir.current = 0;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [glideTo]);

  const handleTrackPointerDown = (e) => {
    if (e.button !== 0 || !scrollState.overflow) return;
    dragCtx.current = {
      active: true,
      startX: e.clientX,
      startScroll: viewportRef.current?.scrollLeft || 0,
      moved: false,
    };
  };

  const handleItemHover = (it) => {
    if (!onHoverItem) return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => onHoverItem(it), 60);
  };

  const handleCardClick = (it) => {
    if (dragCtx.current.moved) return;
    onSelect?.(it);
  };

  if (!items || !items.length) return null;

  return (
    <div className={`skgal ${isPortrait ? 'skgal--portrait' : 'skgal--landscape'}`} aria-label={label}>
      <div className="skgal__stage">
        {scrollState.overflow && !scrollState.atStart && (
          <div className="skgal__fade skgal__fade--left" aria-hidden="true" />
        )}
        {scrollState.overflow && !scrollState.atEnd && (
          <div className="skgal__fade skgal__fade--right" aria-hidden="true" />
        )}

        {/* Edge Arrow Paddle Support (click or hold to glide) */}
        {scrollState.overflow && (
          <button
            type="button"
            className={`skgal__paddle skgal__paddle--left ${scrollState.atStart ? 'is-disabled' : ''}`}
            disabled={scrollState.atStart}
            onPointerDown={(e) => { e.stopPropagation(); startPaddle(-1); }}
            onPointerUp={endPaddle}
            onPointerLeave={endPaddle}
            aria-label="Scroll clips left"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        )}

        <div
          ref={viewportRef}
          className={`skgal__viewport ${scrollState.overflow ? 'is-draggable' : ''}`}
          onScroll={handleNativeScroll}
          onPointerDown={handleTrackPointerDown}
          onMouseLeave={() => {
            if (hoverTimer.current) clearTimeout(hoverTimer.current);
          }}
        >
          <div className="skgal__track" ref={trackRef}>
            {items.map((it, idx) => (
              <RevealBlock
                key={it.id}
                variant="card"
                className="skgal__item"
                delayMs={Math.min(idx, 5) * 70}
                data-aspect={it.aspect}
                onMouseEnter={() => handleItemHover(it)}
                onFocus={() => onHoverItem?.(it)}
              >
                <MediaSlot item={it} onClick={() => handleCardClick(it)} />
              </RevealBlock>
            ))}
          </div>
        </div>

        {scrollState.overflow && (
          <button
            type="button"
            className={`skgal__paddle skgal__paddle--right ${scrollState.atEnd ? 'is-disabled' : ''}`}
            disabled={scrollState.atEnd}
            onPointerDown={(e) => { e.stopPropagation(); startPaddle(1); }}
            onPointerUp={endPaddle}
            onPointerLeave={endPaddle}
            aria-label="Scroll clips right"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        )}
      </div>

      {/* Creative Glass-Orb-Below-Bending-Line Horizontal Shuttle with Arrows */}
      {scrollState.overflow && (
        <GlassLineShuttle
          ref={shuttleRef}
          orientation="horizontal"
          ariaLabel={`${label} horizontal glass shuttle`}
          atStart={scrollState.atStart}
          atEnd={scrollState.atEnd}
          onArrowDown={startPaddle}
          onArrowUp={endPaddle}
          onScrub={handleScrubFrac}
          counterText={`${String(scrollState.activeIdx + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`}
        />
      )}
    </div>
  );
}
