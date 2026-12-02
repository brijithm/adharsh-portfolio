import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * Repeatable viewport observer with dual-zone hysteresis:
 * - Enters cleanly when at least ~6% inside viewport (`rootMargin: '0px 0px -6% 0px'`).
 * - Resets only once cleanly outside the viewport by > 36px (`rootMargin: '36px 0px 36px 0px'`),
 *   preventing flicker near edges or oscillation from tiny scroll movements.
 */
export function useInViewOnce(ref, { threshold = 0.08, ready = true } = {}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!ready) return undefined;

    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }

    let raf1 = 0;
    let raf2 = 0;
    let isCurrentlyShown = false;

    const clearPending = () => {
      if (raf1) {
        cancelAnimationFrame(raf1);
        raf1 = 0;
      }
      if (raf2) {
        cancelAnimationFrame(raf2);
        raf2 = 0;
      }
    };

    const show = () => {
      if (isCurrentlyShown) return;
      isCurrentlyShown = true;
      clearPending();
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setVisible(true));
      });
    };

    const hide = () => {
      if (!isCurrentlyShown) return;
      isCurrentlyShown = false;
      clearPending();
      setVisible(false);
    };

    // Initial in-viewport reveal deferred by 2 rAF frames so initial opacity: 0 paints first
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.94 && r.bottom > -20) {
      show();
    }

    const enterObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          show();
        }
      },
      { threshold, rootMargin: '0px 0px -6% 0px' }
    );

    const exitObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry && !entry.isIntersecting) {
          hide();
        }
      },
      { threshold: 0, rootMargin: '36px 0px 36px 0px' }
    );

    enterObserver.observe(el);
    exitObserver.observe(el);

    return () => {
      clearPending();
      enterObserver.disconnect();
      exitObserver.disconnect();
    };
  }, [ref, threshold, ready]);

  return visible;
}

/**
 * Repeatable staggered scroll reveal.
 * Variants:
 *  - 'text' (default): 28px upward glide + smooth opacity reveal
 *  - 'card': 34px upward glide + subtle scale(0.95 -> 1) + opacity + inner media unmasking
 */
export function RevealBlock({
  as: Tag = 'div',
  variant = 'text',
  children,
  className = '',
  delayMs = 0,
  ready = true,
  style,
  ...rest
}) {
  const ref = useRef(null);
  const visible = useInViewOnce(ref, { ready });
  const baseClass = variant === 'card' ? 'mrev mrev--card' : 'mrev';

  return (
    <Tag
      ref={ref}
      className={`${baseClass}${visible ? ' is-in' : ''}${className ? ` ${className}` : ''}`}
      style={{ '--mrev-delay': `${delayMs}ms`, ...style }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Deterministic keystroke schedule for modern terminal-inspired typing:
 * - Natural subtle cadence variation per keystroke
 * - Brief rhythmic pauses at punctuation and between words/phrases
 */
function buildTerminalSchedule(str, cps) {
  const baseMs = 1000 / Math.max(12, cps);
  const times = new Array(str.length);
  let t = 0;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    const jitter = 0.74 + (((i * 73 + ch.charCodeAt(0) * 19) % 29) / 28) * 0.54;
    let step = baseMs * jitter;

    if (ch === '.' || ch === '!' || ch === '?') {
      step += 175;
    } else if (ch === ',' || ch === ';' || ch === ':' || ch === '—' || ch === '-') {
      step += 95;
    } else if (ch === ' ') {
      step += 22;
    }

    t += step;
    times[i] = t;
  }

  const maxMs = 1350;
  if (t > maxMs && t > 0) {
    const factor = maxMs / t;
    for (let i = 0; i < times.length; i++) {
      times[i] *= factor;
    }
    t = maxMs;
  }

  return { times, totalMs: t };
}

/**
 * Terminal-inspired typing animation that replays cleanly when the element
 * leaves the viewport and re-enters on scroll up/down.
 */
export function TypedText({
  text = '',
  cps = 26,
  delayMs = 0,
  ready = true,
  className = '',
}) {
  const hostRef = useRef(null);
  const liveRef = useRef(null);
  const cursorRef = useRef(null);
  const visible = useInViewOnce(hostRef, { ready });
  const [done, setDone] = useState(() => !text);

  // Reset silently while off-screen so re-entering replays typing cleanly
  useEffect(() => {
    if (!visible && done && text) {
      setDone(false);
    }
  }, [visible, done, text]);

  useLayoutEffect(() => {
    const str = String(text ?? '');
    if (!str || done || !visible) return undefined;

    const liveEl = liveRef.current;
    const cursorEl = cursorRef.current;
    if (!liveEl) {
      setDone(true);
      return undefined;
    }

    let cancelled = false;
    liveEl.textContent = '';
    const { times, totalMs } = buildTerminalSchedule(str, cps);
    const startAt = performance.now() + delayMs;
    const CURSOR_SETTLE_MS = 480;
    let rafId = 0;
    let count = 0;

    const tick = (now) => {
      if (cancelled) return;
      if (now < startAt) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const elapsed = now - startAt;
      while (count < str.length && times[count] <= elapsed) {
        count++;
      }

      if (liveEl.textContent.length !== count) {
        liveEl.textContent = str.slice(0, count);
      }

      if (cursorEl) {
        const paused = count < str.length && count > 0 && /[,.;:!?—\- ]/.test(str[count - 1]);
        cursorEl.classList.toggle('is-active', count < str.length && !paused);
        cursorEl.classList.toggle('is-settling', count >= str.length);
      }

      if (elapsed < totalMs + CURSOR_SETTLE_MS) {
        rafId = requestAnimationFrame(tick);
      } else {
        liveEl.textContent = str;
        setDone(true);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [visible, text, cps, delayMs, done]);

  if (done || !text) {
    return (
      <span ref={hostRef} className={`trev trev--done${className ? ` ${className}` : ''}`}>
        {text}
      </span>
    );
  }

  return (
    <span
      ref={hostRef}
      className={`trev${visible ? ' is-active' : ''}${className ? ` ${className}` : ''}`}
      aria-label={text}
    >
      <span className="trev__sizer" aria-hidden="true">{text}</span>
      <span className="trev__live-wrap" aria-hidden="true">
        <span ref={liveRef} className="trev__live" />
        <span ref={cursorRef} className={`trev__cursor${visible ? ' is-shown' : ''}`} />
      </span>
    </span>
  );
}
