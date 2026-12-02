import MediaSlot from '../MediaSlot.jsx';
import { RevealBlock } from '../MotionText.jsx';
import { useArchiveStats, toggleArchiveLike } from '../../lib/archiveStore.js';

export default function ArchiveVideo({ item, onSelect, delayMs = 0 }) {
  const stats = useArchiveStats(item.id);

  const handleLike = (e) => {
    e.stopPropagation();
    toggleArchiveLike(item.id);
  };

  return (
    <RevealBlock variant="card" className="arc-video" data-aspect={item.aspect} delayMs={delayMs}>
      <MediaSlot item={item} onClick={() => onSelect?.(item)} />
      <div className="arc-video__stats">
        <div className="arc-video__views" title={`${stats.views.toLocaleString()} views`}>
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <span>{stats.views >= 1000 ? `${(stats.views / 1000).toFixed(1)}k` : stats.views}</span>
        </div>

        <button
          type="button"
          className={`arc-video__like-btn ${stats.isLiked ? 'is-liked' : ''}`}
          onClick={handleLike}
          aria-label={stats.isLiked ? 'Unlike video' : 'Like video'}
          aria-pressed={stats.isLiked}
        >
          <svg
            viewBox="0 0 24 24"
            width="12"
            height="12"
            fill={stats.isLiked ? '#1C546D' : 'none'}
            stroke={stats.isLiked ? '#1C546D' : 'currentColor'}
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
          <span>{stats.likes >= 1000 ? `${(stats.likes / 1000).toFixed(1)}k` : stats.likes}</span>
        </button>
      </div>
    </RevealBlock>
  );
}
