import { useEffect, useRef, useState } from 'react';

// Module-level guard so the frosted-glass reveal plays only once per page load.
let introPlayed = false;

function easeInOutQuart(t) {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Recursively partitions the viewport into irregular-sized glass boxes (BSP),
 * avoiding uniform grid lines while staying lightweight (~28-44 facets).
 */
function buildIrregularBoxes(w, h, rng, isMobile) {
  const minW = isMobile ? w * 0.19 : w * 0.095;
  const minH = isMobile ? h * 0.11 : h * 0.14;
  const maxW = isMobile ? w * 0.48 : w * 0.28;
  const maxH = isMobile ? h * 0.26 : h * 0.34;

  const rects = [];

  function split(x, y, rw, rh, depth) {
    const canSplitX = rw >= minW * 2;
    const canSplitY = rh >= minH * 2;
    const mustSplit = rw > maxW || rh > maxH;

    if ((!canSplitX && !canSplitY) || depth > 5 || (!mustSplit && rng() < 0.32)) {
      rects.push({ x, y, w: rw, h: rh });
      return;
    }

    let splitVertical;
    if (canSplitX && canSplitY) {
      // Favor splitting the longer dimension so boxes vary naturally without skinny slivers
      splitVertical = rw / Math.max(1, rh) > 1.25 ? true : rh / Math.max(1, rw) > 1.25 ? false : rng() < 0.54;
    } else {
      splitVertical = canSplitX;
    }

    if (splitVertical) {
      const ratio = 0.34 + rng() * 0.32;
      const w1 = Math.max(minW, Math.min(rw - minW, rw * ratio));
      split(x, y, w1, rh, depth + 1);
      split(x + w1, y, rw - w1, rh, depth + 1);
    } else {
      const ratio = 0.34 + rng() * 0.32;
      const h1 = Math.max(minH, Math.min(rh - minH, rh * ratio));
      split(x, y, rw, h1, depth + 1);
      split(x, y + h1, rw, rh - h1, depth + 1);
    }
  }

  split(0, 0, w, h, 0);
  return rects;
}

/**
 * Irregular Low-Contrast Frosted-Glass Pixel Unfolding Intro:
 * - Partitions the viewport into organic irregular-sized translucent glass boxes.
 * - Uses whisper-low contrast optical fills and ultra-soft edge refractions (no artificial grid lines).
 * - Unfolds smoothly into sharp Hero focus with pointer-events: none throughout.
 */
export default function PixelIntroOverlay({ onRevealStart, onComplete }) {
  const canvasRef = useRef(null);
  const [phase, setPhase] = useState(() => {
    if (introPlayed) return 'done';
    if (typeof window === 'undefined') return 'done';
    if (window.scrollY > window.innerHeight * 0.8) return 'done';
    return 'active';
  });
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    if (phase === 'done' || introPlayed) {
      introPlayed = true;
      onRevealStart?.();
      onComplete?.();
      return undefined;
    }

    let cancelled = false;
    let rafId = 0;

    const waitReady = async () => {
      if (document.readyState !== 'complete') {
        await Promise.race([
          new Promise((res) => window.addEventListener('load', res, { once: true })),
          new Promise((res) => setTimeout(res, 180)),
        ]);
      }
      if (document.fonts?.ready) {
        await Promise.race([
          document.fonts.ready.catch(() => {}),
          new Promise((res) => setTimeout(res, 180)),
        ]);
      }
    };

    waitReady().then(() => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) {
        introPlayed = true;
        setPhase('done');
        onRevealStart?.();
        onComplete?.();
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        introPlayed = true;
        setPhase('done');
        onRevealStart?.();
        onComplete?.();
        return;
      }

      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxDist = Math.hypot(cx, cy) || 1;
      const rng = seededRand(7331);
      const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      const rawBoxes = buildIrregularBoxes(w, h, rng, w < 640);

      const facets = rawBoxes.map((b) => {
        const centerX = b.x + b.w * 0.5;
        const centerY = b.y + b.h * 0.5;
        const distNorm = Math.hypot(centerX - cx, centerY - cy) / maxDist;
        const diagNorm = (centerX / Math.max(1, w) + centerY / Math.max(1, h)) * 0.5;

        const tintPick = rng();
        const fillRgb =
          tintPick < 0.62
            ? '255, 255, 255'
            : tintPick < 0.88
              ? '196, 228, 242'
              : '28, 84, 109';
        const fillAlpha =
          (tintPick < 0.5
            ? 0.025 + rng() * 0.055
            : tintPick < 0.84
              ? 0.03 + rng() * 0.055
              : 0.05 + rng() * 0.08) * 0.95;

        return {
          ...b,
          unfoldLead: distNorm * 0.28 + diagNorm * 0.16 + rng() * 0.06,
          liftY: reduced ? 4 : 10 + rng() * 8,
          fillRgb,
          fillAlpha,
          edgeAlpha: (0.08 + rng() * 0.13) * 0.95,
        };
      });

      const DURATION_MS = 1380;
      const t0 = performance.now();
      let revealSignaled = false;

      const frame = (now) => {
        if (cancelled) return;
        const p = Math.min(1, (now - t0) / DURATION_MS);

        if (!revealSignaled && p >= 0.34) {
          revealSignaled = true;
          setClearing(true);
          onRevealStart?.();
        }

        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, w, h);

        // Soft diffused light sweep across the frosted surface
        const sheenX = -0.3 * w + p * 1.6 * w;
        const sheenAlpha = Math.sin(Math.min(1, p * 1.1) * Math.PI) * 0.065 * 0.95;
        if (sheenAlpha > 0.002) {
          const grad = ctx.createLinearGradient(sheenX - w * 0.26, 0, sheenX + w * 0.26, h);
          grad.addColorStop(0, 'rgba(255,255,255,0)');
          grad.addColorStop(0.5, `rgba(215, 240, 250, ${sheenAlpha.toFixed(4)})`);
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
        }

        for (let i = 0; i < facets.length; i++) {
          const f = facets[i];

          const unfoldStart = 0.2 + f.unfoldLead;
          const unfoldRaw = Math.max(0, Math.min(1, (p - unfoldStart) / 0.44));
          const unfold = easeInOutQuart(unfoldRaw);

          const curFade = 1 - unfold;
          if (curFade <= 0.006) continue;

          const scale = 1 - unfold * (reduced ? 0.04 : 0.1);
          const insetW = f.w * (1 - scale) * 0.5;
          const insetH = f.h * (1 - scale) * 0.5;
          const rx = f.x + insetW;
          const ry = f.y + insetH - unfold * f.liftY;
          const rw = Math.max(0, f.w * scale - 0.5);
          const rh = Math.max(0, f.h * scale - 0.5);

          ctx.fillStyle = `rgba(${f.fillRgb}, ${(f.fillAlpha * curFade).toFixed(4)})`;
          ctx.fillRect(rx, ry, rw, rh);

          // Crisp optical top-left glass bevel
          ctx.strokeStyle = `rgba(255, 255, 255, ${(f.edgeAlpha * curFade).toFixed(4)})`;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(rx, ry + rh);
          ctx.lineTo(rx, ry);
          ctx.lineTo(rx + rw, ry);
          ctx.stroke();
        }

        ctx.restore();

        if (p < 1) {
          rafId = requestAnimationFrame(frame);
        } else {
          introPlayed = true;
          setPhase('done');
          onRevealStart?.();
          onComplete?.();
        }
      };

      rafId = requestAnimationFrame(frame);
    });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [phase, onRevealStart, onComplete]);

  if (phase === 'done') return null;

  return (
    <>
      <div className={`pixel-glass${clearing ? ' is-clearing' : ''}`} aria-hidden="true" />
      <canvas ref={canvasRef} className="pixel-intro" aria-hidden="true" />
    </>
  );
}
