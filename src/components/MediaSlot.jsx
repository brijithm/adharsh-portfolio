import { useEffect, useRef, useState } from 'react';
import { resolveMedia } from '../data/assets.js';
import { fmt } from '../lib/time.js';
import '../styles/media.css';

const HUES = [196, 205, 190, 212];
const hueOf = (id) => HUES[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) % HUES.length];

export default function MediaSlot({
  item,
  showMeta = true,
  className = '',
  onClick,
  hoverPreview = true,
  autoSeekPoster = true,
}) {
  const m = resolveMedia(item);
  const placeholder = !m.videoUrl && !m.thumbnail;
  const is169 = m.aspect === '16:9';
  const isModal = className.includes('vmodal__media');

  const wrapRef = useRef(null);
  const videoRef = useRef(null);
  const [nearView, setNearView] = useState(false);
  const [modalPlaying, setModalPlaying] = useState(true);
  const [modalMuted, setModalMuted] = useState(false);
  const [curTime, setCurTime] = useState(0);
  const [totalDur, setTotalDur] = useState(m.duration || 0);

  // Lazy load video metadata only when the slot comes near the viewport
  useEffect(() => {
    if (!m.videoUrl || !wrapRef.current) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setNearView(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setNearView(true);
          io.disconnect();
        }
      },
      { rootMargin: '360px' }
    );
    io.observe(wrapRef.current);
    return () => io.disconnect();
  }, [m.videoUrl]);

  const handleLoadedMetadata = () => {
    const v = videoRef.current;
    if (!v) return;
    if (isModal) {
      if (v.duration && Number.isFinite(v.duration)) setTotalDur(v.duration);
      return;
    }
    if (!autoSeekPoster || m.thumbnail) return;
    try {
      if (v.duration && Number.isFinite(v.duration)) {
        v.currentTime = Math.min(0.8, v.duration * 0.12);
      }
    } catch {
      // Ignore seek errors on unbuffered streams
    }
  };

  const handleMouseEnter = () => {
    if (isModal || !hoverPreview || !videoRef.current || !m.videoUrl) return;
    const p = videoRef.current.play?.();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  };

  const handleMouseLeave = () => {
    if (isModal || !hoverPreview || !videoRef.current) return;
    try {
      videoRef.current.pause?.();
    } catch {
      // Ignore
    }
  };

  const toggleModalVideo = (e) => {
    e?.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play?.().catch(() => {});
      setModalPlaying(true);
    } else {
      v.pause?.();
      setModalPlaying(false);
    }
  };

  const toggleModalMute = (e) => {
    e.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setModalMuted(v.muted);
  };

  const handleModalSeek = (e) => {
    e.stopPropagation();
    const v = videoRef.current;
    const dur = totalDur || m.duration || 1;
    const rect = e.currentTarget.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const nextSec = frac * dur;
    setCurTime(nextSec);
    if (v && Number.isFinite(nextSec)) v.currentTime = nextSec;
  };

  const durDisplay = totalDur || m.duration || 1;
  const scrubPct = Math.min(100, Math.max(0, (curTime / durDisplay) * 100));

  return (
    <div
      ref={wrapRef}
      className={`media ${is169 ? 'media--169' : 'media--916'} ${className} ${onClick ? 'media--clickable' : ''}`}
      data-aspect={m.aspect}
      data-rotate={m.rotate || undefined}
      data-id={m.id}
      style={{ '--hue': hueOf(m.id) }}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
    >
      {m.videoUrl ? (
        <video
          ref={videoRef}
          src={nearView || isModal ? m.videoUrl : undefined}
          poster={m.thumbnail || undefined}
          muted={isModal ? modalMuted : true}
          autoPlay={isModal}
          loop
          playsInline
          controlsList="nodownload noplaybackrate noremoteplayback"
          disablePictureInPicture
          disableRemotePlayback
          onContextMenu={(e) => e.preventDefault()}
          preload={isModal ? 'metadata' : (m.thumbnail ? 'none' : nearView ? 'metadata' : 'none')}
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={isModal ? (e) => setCurTime(e.currentTarget.currentTime) : undefined}
          onClick={isModal ? toggleModalVideo : undefined}
        />
      ) : m.thumbnail ? (
        <img src={m.thumbnail} alt={m.title} loading="lazy" />
      ) : (
        <div className="media__art" aria-hidden="true" />
      )}

      {/* Custom minimal modal controls — NO download, NO playback speed, NO PiP */}
      {isModal && m.videoUrl && (
        <div className="media__modal-bar" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="media__modal-btn"
            onClick={toggleModalVideo}
            aria-label={modalPlaying ? 'Pause' : 'Play'}
          >
            {modalPlaying ? (
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>

          <div
            className="media__modal-scrub"
            onClick={handleModalSeek}
            role="slider"
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(durDisplay)}
            aria-valuenow={Math.round(curTime)}
            tabIndex={0}
          >
            <div className="media__modal-fill" style={{ width: `${scrubPct}%` }} />
          </div>

          <span className="media__modal-tc">
            {fmt(curTime)} / {fmt(durDisplay)}
          </span>

          <button
            type="button"
            className="media__modal-btn"
            onClick={toggleModalMute}
            aria-label={modalMuted ? 'Unmute' : 'Mute'}
          >
            {modalMuted ? (
              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
                <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z" />
              </svg>
            )}
          </button>
        </div>
      )}

      {placeholder && <span className="media__play" aria-hidden="true" />}
      {showMeta && (
        <>
          <span className="media__tag">{m.aspect}</span>
          <span className="media__title">{m.title}</span>
          <span className="media__time">{fmt(m.duration)}</span>
        </>
      )}
    </div>
  );
}
