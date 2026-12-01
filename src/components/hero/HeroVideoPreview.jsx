// HeroVideoPreview — the dominant 16:9 monitor.
// Shows the active cut: a real <video> when footage is mapped (src/data/assets.js), otherwise the
// simulated clip (animated still frame) driven by the SAME player clock. Either way the picture,
// the timecode, the scrubber and the timeline needle all read heroPlayer / store.playhead.
import { useEffect, useRef, useState } from 'react';
import { heroCuts } from '../../data/media.js';
import { fmt } from '../../lib/time.js';
import { HERO_SEQ } from './heroSequenceConfig.js';
import { getHeroVideoSource } from './heroVideoSource.js';
import { heroPlayer } from './heroPlayer.js';
import { useHeroWorkspace, heroWorkspaceStore } from './heroWorkspaceStore.js';

const SPAN = HERO_SEQ.timelineSpan;

export default function HeroVideoPreview() {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const imagesRef = useRef([]);

  const activeCutIndex = useHeroWorkspace((s) => s.activeCutIndex);
  const isPlaying = useHeroWorkspace((s) => s.isPlaying);
  const isRewinding = useHeroWorkspace((s) => s.isRewinding);
  const rewindLabel = useHeroWorkspace((s) => s.rewindLabel);
  const cutFlash = useHeroWorkspace((s) => s.cutFlash);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  const cut = heroCuts[activeCutIndex] || heroCuts[0];
  const source = getHeroVideoSource(cut);
  const hasVideo = source.kind === 'video';

  // hand the <video> (if any) to the player so it can drive / read it
  useEffect(() => {
    if (!hasVideo) return heroPlayer.attachVideo(null);
    return heroPlayer.attachVideo(videoRef.current);
  }, [hasVideo]);

  // preload every cut's still frame once (dummy clip artwork)
  useEffect(() => {
    imagesRef.current = heroCuts.map((c) => {
      const img = new Image();
      img.src = getHeroVideoSource(c).thumbnail || '';
      return img;
    });
  }, []);

  // simulated clip: camera drift + grain, a pure function of the player's clip time (so it speeds up
  // at 2x and runs backwards when the footage is rewound). Drawn from the shared frame callback.
  useEffect(() => {
    if (hasVideo) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const draw = () => {
      const w = canvas.offsetWidth, h = canvas.offsetHeight;
      if (!w || !h) return;
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      const idx = heroWorkspaceStore.get().activeCutIndex;
      const t = heroPlayer.getClipTime() + idx * 7.3;
      const moving = heroWorkspaceStore.get().isPlaying;
      const img = imagesRef.current[idx];

      ctx.clearRect(0, 0, w, h);
      if (img && img.complete && img.naturalWidth) {
        const zoom = 1.06 + Math.sin(t * 0.55) * 0.035;
        const panX = Math.sin(t * 0.7) * 16, panY = Math.cos(t * 0.5) * 8;
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.scale(zoom, zoom);
        ctx.translate(-w / 2 + panX, -h / 2 + panY);
        ctx.drawImage(img, -20, -14, w + 40, h + 28);
        ctx.restore();
        const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(0,0,0,0.5)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = '#0a0508';
        ctx.fillRect(0, 0, w, h);
      }
      if (moving) {
        const fx = ((t * 80) % (w * 1.5)) - w * 0.25;
        const fg = ctx.createLinearGradient(fx - 70, 0, fx + 70, 0);
        fg.addColorStop(0, 'rgba(255,255,255,0)');
        fg.addColorStop(0.5, 'rgba(255,235,200,0.16)');
        fg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = fg;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      for (let i = 0; i < 120; i++) {
        ctx.fillRect((Math.sin(i * 83 + t * 37) * 0.5 + 0.5) * w, (Math.cos(i * 61 + t * 37) * 0.5 + 0.5) * h, 1.5, 1.5);
      }
    };
    draw();
    return heroWorkspaceStore.onFrame(draw);
  }, [hasVideo]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) containerRef.current.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  };
  useEffect(() => {
    const onFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  return (
    <div className={`hpvw ${isFullscreen ? 'is-fullscreen' : ''}`} ref={containerRef}>
      <div className="hpvw__aspect-badge">16:9</div>

      <div className="hpvw__viewport" id="hpvw-viewport">
        {hasVideo ? (
          <video
            ref={videoRef}
            key="hero-video"
            src={source.url}
            data-cut={activeCutIndex}
            poster={source.thumbnail}
            className="hpvw__video"
            muted={isMuted}
            playsInline
            preload="auto"
          />
        ) : (
          <canvas ref={canvasRef} className="hpvw__canvas" />
        )}

        {cutFlash > 0 && <div key={cutFlash} className="hpvw__cut-flash" aria-hidden="true" />}

        {!isPlaying && !isRewinding && (
          <div className="hpvw__center-play-hud" aria-hidden="true">
            <div className="hpvw__center-play-btn">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
            </div>
          </div>
        )}

        {isRewinding && (
          <div className="hpvw__rewind-hud" aria-hidden="true">
            <div className="hpvw__rewind-ring hpvw__rewind-ring--3" />
            <div className="hpvw__rewind-ring hpvw__rewind-ring--2" />
            <div className="hpvw__rewind-ring hpvw__rewind-ring--1" />
            <div className="hpvw__rewind-core">
              <svg viewBox="0 0 24 24" width="30" height="30" fill="#ffffff"><path d="M11.5 6v12L3 12zM21 6v12l-8.5-6z" /></svg>
              <span className="hpvw__rewind-label">{rewindLabel}</span>
            </div>
          </div>
        )}

        <div className="hpvw__bottombar">
          <div className="hpvw__clip-selectors" role="group" aria-label="Cut">
            {heroCuts.slice(0, 4).map((c, i) => (
              <span key={c.id} className={`hpvw__clip-pill ${activeCutIndex === i ? 'is-active' : ''}`}>
                {String(i + 1).padStart(2, '0')}
              </span>
            ))}
          </div>
          <div className="hpvw__scrubber"><ScrubberBar /></div>
          <TimecodeDisplay />
          <button type="button" className="hpvw__ctrl-btn" aria-label={isMuted ? 'Unmute' : 'Mute'} onClick={() => setIsMuted(!isMuted)}>
            {isMuted ? (
              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z" /></svg>
            )}
          </button>
          <button type="button" className="hpvw__ctrl-btn" aria-label="Toggle fullscreen" onClick={toggleFullscreen}>
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
              {isFullscreen
                ? <path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z" />
                : <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" />}
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

// Direct-DOM scrubber and timecode: same clock as the timeline needle.
function ScrubberBar() {
  const fillRef = useRef(null);
  const thumbRef = useRef(null);
  useEffect(() => {
    const update = () => {
      const p = Math.min(100, Math.max(0, (heroWorkspaceStore.playhead.sec / SPAN) * 100));
      if (fillRef.current) fillRef.current.style.width = `${p}%`;
      if (thumbRef.current) thumbRef.current.style.left = `${p}%`;
    };
    update();
    return heroWorkspaceStore.onFrame(update);
  }, []);
  return (
    <div className="hpvw__scrub-track">
      <div className="hpvw__scrub-fill" ref={fillRef} />
      <div className="hpvw__scrub-thumb" ref={thumbRef} />
    </div>
  );
}

function TimecodeDisplay() {
  const ref = useRef(null);
  useEffect(() => {
    const update = () => { if (ref.current) ref.current.textContent = `${fmt(heroWorkspaceStore.playhead.sec)} / ${fmt(SPAN)}`; };
    update();
    return heroWorkspaceStore.onFrame(update);
  }, []);
  return <span className="hpvw__timestamp" ref={ref}>{fmt(0)} / {fmt(SPAN)}</span>;
}