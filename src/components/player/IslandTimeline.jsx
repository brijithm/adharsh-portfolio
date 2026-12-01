import { useEffect, useRef } from 'react';
import { CLIP_BY_ID, CLIP_SEQUENCE, STACK_CARD } from '../../data/packets.js';
import { editorEngine } from '../../lib/editorEngine.js';
import { editorStore } from '../../lib/editorStore.js';
import { useEditorState } from '../../lib/editorStore.js';
import ClipFace from './ClipFace.jsx';

// OPTIMIZATION: the playhead changes on every scroll pixel. Rather than re-rendering
// IslandTimeline via useEditorState, we keep a ref to the playhead DOM node and write
// its `style.left` directly in a store subscriber. The rest of the timeline only re-renders
// when `timelineOrder`, `clips`, `slotGeom`, or `activeNavIndex` actually changes — which
// is infrequent compared to scroll.
function Playhead() {
  const playheadRef = useRef(null);

  useEffect(() => {
    const unsubscribe = editorStore.subscribe(() => {
      if (!playheadRef.current) return;
      playheadRef.current.style.left = `${editorStore.get().playhead * 100}%`;
    });
    return unsubscribe;
  }, []);

  return <div className="isl__playhead" ref={playheadRef} aria-hidden="true" />;
}

// One container per page, adjoining, each exactly as long as its page. A file still being dragged
// holds its slot as a dashed placeholder: that slot is the measured destination of the drag.
export default function IslandTimeline() {
  const order = useEditorState((s) => s.timelineOrder);
  const clips = useEditorState((s) => s.clips);
  const geom = useEditorState((s) => s.slotGeom);
  const activeIndex = useEditorState((s) => s.activeNavIndex);
  const k = STACK_CARD;
  const stack = CLIP_SEQUENCE.filter((c) => clips[c.id] === 'stacked');
  const free = geom[order.length]; // the pile lives in the free part of the timeline, never over a placed container

  return (
    <div className="isl__tl">
      <div className="isl__ruler" aria-hidden="true" />
      <div className="isl__track" ref={(el) => editorEngine.registerSingle('stackZone', el)}>
        {order.map((id) => {
          const c = CLIP_BY_ID[id], g = geom[c.order];
          if (!g) return null;
          return (
            <div
              key={id}
              className="isl__clip"
              data-clip={id}
              data-phase={clips[id]}
              data-active={c.sectionIndex === activeIndex ? 'true' : undefined}
              title={c.label}
              style={{ '--c': c.color, '--i': c.order, '--l': `${g.left}%`, '--w': `${g.width}%` }}
              ref={(el) => editorEngine.register('slot', id, el)}
            >
              <ClipFace clip={c} />
            </div>
          );
        })}
        {free && stack.map((c, i) => (
          <div
            key={c.id}
            className="isl__stack"
            data-clip={c.id}
            data-active={c.sectionIndex === activeIndex ? 'true' : undefined}
            style={{
              '--c': c.color,
              '--sw': `min(${k.w}px, calc((${100 - free.left}% - ${2 * k.pad + (stack.length - 1) * k.gap}px) / ${stack.length}))`,
              left: `calc(${free.left}% + ${k.pad}px + ${i} * (var(--sw) + ${k.gap}px))`,
              width: 'var(--sw)', top: 0, bottom: 0,
            }}
          >
            <ClipFace clip={c} />
          </div>
        ))}
      </div>
      <Playhead />
    </div>
  );
}
