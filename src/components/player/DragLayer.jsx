import { CLIP_SEQUENCE } from '../../data/packets.js';
import { editorEngine } from '../../lib/editorEngine.js';
import ClipFace from './ClipFace.jsx';

// Everything that travels: the file, the mouse cursor holding it and the dashed route ahead of it.
// A fixed layer of its own (the island's backdrop blur would otherwise capture fixed children).
// The engine writes position / size / opacity here every frame.
export default function DragLayer() {
  const reg = (name) => (el) => editorEngine.registerSingle(name, el);
  return (
    <div className="drag" aria-hidden="true">
      <svg className="drag__trail">
        <path className="drag__path" ref={reg('trailPath')} />
        <path className="drag__arrow" d="M0 0 L-9 -5 L-9 5 Z" ref={reg('trailArrow')} />
      </svg>
      {CLIP_SEQUENCE.map((c) => (
        <div key={c.id} className="flyer" style={{ '--c': c.color }} ref={(el) => editorEngine.register('flyer', c.id, el)}>
          <ClipFace clip={c} />
        </div>
      ))}
      <svg className="drag__cursor" viewBox="0 0 24 30" width="16" height="20" ref={reg('cursor')}>
        <path d="M3 1.5v20l5-4.5 3.2 7.2 2.8-1.2-3.1-7.1 6.6-.4z" fill="#fff" stroke="#000" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    </div>
  );
}