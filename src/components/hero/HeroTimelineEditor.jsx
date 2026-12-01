// HeroTimelineEditor — cinematic filmstrip timeline (no tracks, no waveforms).
// A clip sits at its real position: left = start / span, width = length / span, so the clip edges,
// the ruler and the red needle share one time axis. The needle position and timecode are written
// straight to the DOM from the player's clock (zero React re-renders per frame).
import { useEffect, useRef } from 'react';
import { heroCuts } from '../../data/media.js';
import { fmt } from '../../lib/time.js';
import { HERO_SEQ } from './heroSequenceConfig.js';
import { getHeroVideoSource } from './heroVideoSource.js';
import { useHeroWorkspace, heroWorkspaceStore } from './heroWorkspaceStore.js';

const SPAN = HERO_SEQ.timelineSpan;
const MARKS = Array.from({ length: Math.floor(SPAN / HERO_SEQ.rulerStep) + 1 }, (_, i) => i * HERO_SEQ.rulerStep);
const pct = (sec) => `${(sec / SPAN) * 100}%`;

export default function HeroTimelineEditor() {
  const timeline = useHeroWorkspace((s) => s.timeline);
  const isPlaying = useHeroWorkspace((s) => s.isPlaying);
  const speed = useHeroWorkspace((s) => s.speed);
  const showUndo = useHeroWorkspace((s) => s.showUndoButton);
  const dropTarget = useHeroWorkspace((s) => s.dropTarget);
  const slotHot = useHeroWorkspace((s) => s.slotHot);
  const isRewinding = useHeroWorkspace((s) => s.isRewinding);
  const pressed = useHeroWorkspace((s) => s.pressedControl);

  const playheadRef = useRef(null);
  const tcRef = useRef(null);

  useEffect(() => {
    let last = -1;
    const update = () => {
      const sec = heroWorkspaceStore.playhead.sec;
      if (sec === last) return;
      last = sec;
      if (playheadRef.current) playheadRef.current.style.left = `${Math.min(100, Math.max(0, (sec / SPAN) * 100))}%`;
      if (tcRef.current) tcRef.current.textContent = `${fmt(sec)} / ${fmt(SPAN)}`;
    };
    update();
    return heroWorkspaceStore.onFrame(update);
  }, []);

  return (
    <div className="htl">
      <div className="htl__canvas">
        <div className="htl__track-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="1.5">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" />
          </svg>
        </div>

        <div className="htl__lane">
          <div className="htl__ruler" aria-hidden="true">
            {MARKS.map((s) => (
              <div key={s} className="htl__ruler-mark" style={{ left: pct(s) }}>
                <span className="htl__ruler-label">{fmt(s)}</span>
              </div>
            ))}
            <div className="htl__ruler-ticks" style={{ '--ticks': (MARKS.length - 1) * 5 }} />
          </div>

          <div className="htl__playhead" ref={playheadRef} aria-hidden="true">
            <div className="htl__playhead-marker" />
            <div className="htl__playhead-needle" />
          </div>

          <div className="htl__filmstrip-track">
            <div
              id="htl-drop-target"
              className={`htl__drop-target${dropTarget ? ' is-visible' : ''}${slotHot ? ' is-targeted' : ''}`}
              style={dropTarget ? { left: pct(dropTarget.start), width: pct(dropTarget.length) } : { left: 0, width: 0 }}
            >
              <span className="htl__drop-plus">+</span>
            </div>

            {timeline.map((clip) => {
              const cut = heroCuts[clip.cutIndex];
              const thumb = getHeroVideoSource(cut).thumbnail;
              const frames = Math.max(2, Math.round(clip.length / 2));
              return (
                <div
                  key={clip.id}
                  id={`htl-clip-${clip.id}`}
                  className={`htl__clip is-${clip.mode}${clip.entrance === 'cut' ? ' is-cut-in' : ''}`}
                  style={{ left: pct(clip.start), width: pct(clip.length) }}
                >
                  <div className="htl__frames-row">
                    {Array.from({ length: frames }, (_, i) => (
                      <div key={i} className="htl__frame-thumb">
                        <img src={thumb} alt="" className="htl__frame-img"
                          style={{ transform: `scale(1.2) translateX(${(i - (frames - 1) / 2) * 10}px)` }} />
                      </div>
                    ))}
                  </div>
                  <div className="htl__clip-badge">
                    <span className="htl__clip-title">{cut.filename || cut.title}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="htl__controls-row">
        <div className="htl__transport-buttons" role="group" aria-label="Playback transport">
          <button type="button" tabIndex={-1} id="htl-rewind-btn" aria-label="Rewind"
            className={`htl__ctrl-btn${pressed === 'rewind' || isRewinding ? ' is-active-glow' : ''}`}>
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M11.5 6v12L3 12zM21 6v12l-8.5-6z" /></svg>
          </button>
          <button type="button" tabIndex={-1} id="htl-play-btn" aria-label={isPlaying ? 'Pause' : 'Play'}
            className={`htl__ctrl-btn htl__ctrl-btn--play${pressed === 'play' ? ' is-active-glow' : ''}`}>
            {isPlaying ? (
              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
            )}
          </button>
          <button type="button" tabIndex={-1} id="htl-fwd-btn" aria-label="Forward" className="htl__ctrl-btn">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M12.5 6v12L21 12zM3 6v12l8.5-6z" /></svg>
          </button>
        </div>

        <div className="htl__speed-controls">
          <button type="button" tabIndex={-1} id="htl-speed-1x" aria-pressed={speed === 1}
            className={`htl__speed-pill${speed === 1 ? ' is-active' : ''}${pressed === 'speed-1x' ? ' is-pressed' : ''}`}>1x</button>
          <button type="button" tabIndex={-1} id="htl-speed-2x" aria-pressed={speed === 2}
            className={`htl__speed-pill${speed === 2 ? ' is-active' : ''}${pressed === 'speed-2x' ? ' is-pressed' : ''}`}>2x</button>
          <button type="button" tabIndex={-1} id="htl-undo-btn" aria-label="Undo"
            className={`htl__undo-pill${showUndo ? ' is-visible' : ''}${pressed === 'undo' ? ' is-pressed' : ''}`}>
            <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor">
              <path d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62A6.966 6.966 0 0112.5 10c3.73 0 6.84 2.55 7.73 6H22.3c-.97-4.57-5.01-8-9.8-8z" />
            </svg>
          </button>
        </div>

        <div className="htl__timecode-box">
          <code className="htl__timecode-val" ref={tcRef}>{fmt(0)} / {fmt(SPAN)}</code>
        </div>
      </div>
    </div>
  );
}