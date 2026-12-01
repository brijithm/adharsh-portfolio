import { useEffect, useRef } from 'react';
import { editorStore } from '../../lib/editorStore.js';

const BASE_OPACITY = 0.16;
const FADE_IN_SEC = 0.40;
const FADE_OUT_SEC = 0.42;

export default function FilmOverlay() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = () =>
      typeof window !== 'undefined' &&
      !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduced()) return;

    let rafId = 0;
    let lastTime = 0;
    let currentOpacity = 0;

    // Small pool of dust specks
    const DUST_COUNT = 8;
    const dust = Array.from({ length: DUST_COUNT }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 0.8 + Math.random() * 1.4,
      life: Math.random() * 12,
      maxLife: 8 + Math.random() * 16,
      vx: (Math.random() - 0.5) * 0.001,
      vy: (Math.random() - 0.5) * 0.001,
      alpha: 0.3 + Math.random() * 0.5,
      dark: Math.random() > 0.4,
    }));

    // Occasional thin vertical scratch
    let scratch = { active: false, x: 0, life: 0, maxLife: 0, width: 0.5, dark: false };

    // Offscreen 128x128 fine grain tile pattern
    let pattern = null;
    try {
      const pCanvas = document.createElement('canvas');
      pCanvas.width = 128;
      pCanvas.height = 128;
      const pCtx = pCanvas.getContext('2d');
      const imgData = pCtx.createImageData(128, 128);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const v = Math.random() > 0.5 ? 255 : 0;
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
        data[i + 3] = Math.floor(Math.random() * 26);
      }
      pCtx.putImageData(imgData, 0, 0);
      pattern = ctx.createPattern(pCanvas, 'repeat');
    } catch {
      pattern = null;
    }

    const resize = () => {
      const w = Math.max(1, Math.floor(window.innerWidth * 0.5));
      const h = Math.max(1, Math.floor(window.innerHeight * 0.5));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const tick = (now) => {
      rafId = 0;
      if (document.hidden) return;

      if (!lastTime) lastTime = now;
      const dt = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const isPlaying = editorStore.get().playing;
      const target = isPlaying ? BASE_OPACITY : 0;

      if (isPlaying) {
        currentOpacity = Math.min(target, currentOpacity + (BASE_OPACITY / FADE_IN_SEC) * dt);
      } else {
        currentOpacity = Math.max(0, currentOpacity - (BASE_OPACITY / FADE_OUT_SEC) * dt);
      }

      const w = canvas.width;
      const h = canvas.height;

      if (currentOpacity <= 0.0005) {
        currentOpacity = 0;
        ctx.clearRect(0, 0, w, h);
        // Loop stops completely when overlay is fully faded out
        return;
      }

      ctx.clearRect(0, 0, w, h);

      // Light flicker
      const flicker = 1 + (Math.sin(now * 0.018) * 0.035 + (Math.random() - 0.5) * 0.045);
      const effectiveOpacity = Math.max(0, Math.min(0.25, currentOpacity * flicker));

      // 1. Soft Vignette (gentle darkening at outer corners)
      ctx.save();
      ctx.globalAlpha = effectiveOpacity * 0.85;
      const vigRadius = Math.max(w, h) * 0.65;
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, vigRadius);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(0.7, 'rgba(0, 0, 0, 0.1)');
      vig.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      // 2. Fine Film Grain
      if (pattern) {
        ctx.save();
        ctx.globalAlpha = effectiveOpacity * 0.95;
        ctx.translate(Math.floor(Math.random() * 128), Math.floor(Math.random() * 128));
        ctx.fillStyle = pattern;
        ctx.fillRect(-128, -128, w + 256, h + 256);
        ctx.restore();
      }

      // 3. Drifting Dust Specks
      ctx.save();
      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        d.life += dt * 20;
        d.x += d.vx;
        d.y += d.vy;
        if (d.life >= d.maxLife || d.x < 0 || d.x > 1 || d.y < 0 || d.y > 1) {
          d.x = Math.random();
          d.y = Math.random();
          d.life = 0;
          d.maxLife = 8 + Math.random() * 16;
          d.alpha = 0.25 + Math.random() * 0.45;
          d.dark = Math.random() > 0.4;
          d.size = 0.8 + Math.random() * 1.4;
        }
        const px = d.x * w;
        const py = d.y * h;
        ctx.globalAlpha = effectiveOpacity * d.alpha;
        ctx.fillStyle = d.dark ? '#050505' : '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, d.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 4. Rare thin vertical scratch
      ctx.save();
      if (!scratch.active && Math.random() < 0.02) {
        scratch.active = true;
        scratch.x = (0.1 + Math.random() * 0.8) * w;
        scratch.life = 0;
        scratch.maxLife = 4 + Math.floor(Math.random() * 8);
        scratch.width = 0.5 + Math.random() * 0.5;
        scratch.dark = Math.random() > 0.4;
      }
      if (scratch.active) {
        scratch.life += 1;
        scratch.x += (Math.random() - 0.5) * 1.2;
        ctx.globalAlpha = effectiveOpacity * 0.45;
        ctx.strokeStyle = scratch.dark ? 'rgba(0, 0, 0, 0.7)' : 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = scratch.width;
        ctx.beginPath();
        ctx.moveTo(scratch.x, 0);
        ctx.lineTo(scratch.x, h);
        ctx.stroke();
        if (scratch.life >= scratch.maxLife) {
          scratch.active = false;
        }
      }
      ctx.restore();

      // Continue rAF loop
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (reduced()) return;
      if (!rafId && !document.hidden) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        if (editorStore.get().playing || currentOpacity > 0) {
          startLoop();
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const unsub = editorStore.subscribe(() => {
      const isPlaying = editorStore.get().playing;
      if (isPlaying || currentOpacity > 0) {
        startLoop();
      }
    });

    if (editorStore.get().playing) {
      startLoop();
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      unsub();
    };
  }, []);

  return <canvas className="film-overlay" ref={canvasRef} aria-hidden="true" />;
}
