import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import MediaSlot from './MediaSlot.jsx';
import { fmt } from '../lib/time.js';

export default function VideoModal({ item, onClose, views, likes, isLiked, onToggleLike }) {
  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [item, onClose]);

  if (!item) return null;

  const isLandscape = item.aspect === '16:9';

  return createPortal(
    <div className="vmodal" role="dialog" aria-modal="true" aria-label={item.title}>
      {/* Dark blurred backdrop */}
      <div className="vmodal__backdrop" onClick={onClose} />

      {/* Modal Dialog Content */}
      <div className={`vmodal__dialog ${isLandscape ? 'vmodal__dialog--169' : 'vmodal__dialog--916'}`}>
        {/* Top Header Bar */}
        <div className="vmodal__header">
          <div className="vmodal__info">
            <span className="vmodal__tag">{item.aspect}</span>
            <span className="vmodal__category">{item.category}</span>
            <h3 className="vmodal__title">{item.title}</h3>
          </div>
          <button
            type="button"
            className="vmodal__close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {/* Video Player Container — Strictly preserves aspect ratio */}
        <div className="vmodal__player-wrap">
          <MediaSlot item={item} showMeta={false} className="vmodal__media" hoverPreview={false} />
        </div>

        {/* Bottom Details & Interaction Bar */}
        <div className="vmodal__footer">
          <div className="vmodal__meta">
            <span className="vmodal__duration">{fmt(item.duration)}</span>
            {item.description && <span className="vmodal__desc">{item.description}</span>}
          </div>

          {/* Views & Likes (for Clip Archive and interactive videos) */}
          {(views !== undefined || likes !== undefined) && (
            <div className="vmodal__stats">
              {views !== undefined && (
                <div className="vmodal__stat-pill">
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  <span>{views.toLocaleString()} views</span>
                </div>
              )}
              {likes !== undefined && (
                <button
                  type="button"
                  className={`vmodal__like-btn ${isLiked ? 'is-liked' : ''}`}
                  onClick={onToggleLike}
                  aria-pressed={isLiked}
                  aria-label="Like video"
                >
                  <svg viewBox="0 0 24 24" width="13" height="13" fill={isLiked ? '#1C546D' : 'none'} stroke={isLiked ? '#1C546D' : 'currentColor'} strokeWidth="1.8">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  </svg>
                  <span>{likes.toLocaleString()}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
