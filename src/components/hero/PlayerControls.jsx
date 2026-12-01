import { fmt } from '../../lib/time.js';

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <path d={d} fill="currentColor" />
  </svg>
);

const PLAY = 'M8 5v14l11-7z';
const PAUSE = 'M6 5h4v14H6zM14 5h4v14h-4z';

// Player controls. Without handlers it renders exactly as the static prototype did;
// the hero and the editing-player dock each pass their own state and handlers.
export default function PlayerControls({
  current = 0, total = 0, playing = false, speed = 1,
  onRewind, onPlayPause, onForward, onSpeed,
}) {
  return (
    <div className="pctl" role="group" aria-label="Player controls">
      <button type="button" className="pctl__btn" aria-label="Rewind" onClick={onRewind}>
        <Icon d="M11.5 6v12L3 12zM21 6v12l-8.5-6z" />
      </button>
      <button
        type="button"
        className="pctl__btn pctl__btn--play"
        aria-label={playing ? 'Pause' : 'Play'}
        onClick={onPlayPause}
      >
        <Icon d={playing ? PAUSE : PLAY} />
      </button>
      <button type="button" className="pctl__btn" aria-label="Forward" onClick={onForward}>
        <Icon d="M12.5 6v12L21 12zM3 6v12l8.5-6z" />
      </button>
      <button
        type="button"
        className={`pctl__btn pctl__btn--pill${speed === 2 ? ' is-on' : ''}`}
        aria-label="2x speed"
        aria-pressed={speed === 2}
        onClick={onSpeed}
      >
        2x
      </button>
      <span className="pctl__time">{fmt(current)} / {fmt(total)}</span>
      <div className="pctl__bar" aria-hidden="true"><span style={{ width: total ? `${Math.min(100, (current / total) * 100)}%` : 0 }} /></div>
    </div>
  );
}
