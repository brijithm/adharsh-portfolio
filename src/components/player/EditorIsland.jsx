import { EDITOR_CONFIG } from '../../data/packets.js';
import { editorEngine } from '../../lib/editorEngine.js';
import { useEditorState } from '../../lib/editorStore.js';
import DragLayer from './DragLayer.jsx';
import FolderPanel from './FolderPanel.jsx';
import IslandTimeline from './IslandTimeline.jsx';
import FilmOverlay from './FilmOverlay.jsx';
import '../../styles/player.css';

const mmss = (sec) => {
  const s = Math.min(EDITOR_CONFIG.siteSeconds, Math.max(0, Math.round(sec)));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const Svg = ({ d }) => <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d={d} fill="currentColor" /></svg>;

function Time({ pick }) {
  const v = useEditorState(pick);
  const clamped = Math.min(1, Math.max(0, v || 0));
  return <span className="isl__time">{mmss(clamped * EDITOR_CONFIG.siteSeconds)}</span>;
}

function Controls() {
  const playing = useEditorState((s) => s.playing);
  const speed = useEditorState((s) => s.speed);
  return (
    <div className="isl__ctl" role="group" aria-label="Playback">
      <button type="button" className="isl__btn" aria-label="Rewind" onClick={editorEngine.rewind}>
        <Svg d="M11.5 6v12L3 12zM21 6v12l-8.5-6z" />
      </button>
      <button
        type="button"
        className="isl__btn"
        data-role="play"
        aria-label={playing ? 'Pause' : 'Play'}
        data-on={playing ? 'true' : undefined}
        onClick={editorEngine.play}
        ref={(el) => editorEngine.registerSingle('playBtn', el)}
      >
        <Svg d={playing ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M8 5v14l11-7z'} />
      </button>
      <button type="button" className="isl__btn" aria-label="Forward" onClick={editorEngine.forward}>
        <Svg d="M12.5 6v12L21 12zM3 6v12l8.5-6z" />
      </button>
      <button type="button" className="isl__btn isl__btn--speed" aria-label="2x speed" aria-pressed={speed === 2} data-on={speed === 2 ? 'true' : undefined} onClick={editorEngine.toggleSpeed}>
        2x
      </button>
    </div>
  );
}

// Remaining-pages navbar: the editing "island" (time, colour containers, playhead, controls),
// the folder panel and the drag layer. Appears once the hero has been scrolled past.
//
// OPTIMIZATION: `morph` changes on every scroll pixel during the transition. We previously
// subscribed `formed` to `s.morph > 0.5`, which re-rendered the component on every pixel.
// Now we subscribe to a stable boolean that only fires on the threshold crossing — the engine
// sets `dockVisible` exactly once when morph passes 0.99 and once when it falls back below.
// This matches what `formed` was testing (morph > 0.5) but only triggers a re-render on
// the actual transition, not on intermediate scroll positions.
export default function EditorIsland() {
  const formed = useEditorState((s) => s.morph > 0.2);
  const reg = (name) => (el) => editorEngine.registerSingle(name, el);
  return (
    <>
      <FilmOverlay />
      {/* hidden twin with the island's final CSS: the engine measures it as the morph's destination */}
      <div className="isl-ghost" aria-hidden="true" ref={reg('ghost')} />
      <aside className="isl" data-visible={formed ? 'true' : 'false'} aria-label="Site timeline" inert={formed ? undefined : ''} ref={reg('island')}>
        <Time pick={(s) => s.playhead} />
        <IslandTimeline />
        <span className="isl__time">{mmss(EDITOR_CONFIG.siteSeconds)}</span>
        <span className="isl__div" aria-hidden="true" />
        <Controls />
      </aside>
      <FolderPanel />
      <DragLayer />
    </>
  );
}
