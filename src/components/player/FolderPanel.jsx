import { CLIP_SEQUENCE } from '../../data/packets.js';
import { editorEngine } from '../../lib/editorEngine.js';
import { useEditorState } from '../../lib/editorStore.js';

// Right-hand folder panel: one folder per page, titled with the page headline.
// Floating glassmorphic dock with sliding active glass indicator.
export default function FolderPanel() {
  const visible = useEditorState((s) => s.morph > 0.4);
  const clips = useEditorState((s) => s.clips);
  const activeIndex = useEditorState((s) => s.activeNavIndex);

  // Find index in CLIP_SEQUENCE corresponding to current section
  const activeItemIndex = CLIP_SEQUENCE.findIndex((c) => c.sectionIndex === activeIndex);

  return (
    <nav
      className="fp"
      data-visible={visible ? 'true' : 'false'}
      aria-label="Pages"
      inert={visible ? undefined : ''}
      ref={(el) => editorEngine.registerSingle('panel', el)}
    >
      {/* Sliding Glass Active Indicator Pill */}
      <div
        className="fold-glass-pill"
        aria-hidden="true"
        style={{
          transform: activeItemIndex >= 0 ? `translateY(${activeItemIndex * 31}px)` : 'translateY(-100%)',
          opacity: activeItemIndex >= 0 ? 1 : 0,
        }}
      />

      <ul style={{ position: 'relative', zIndex: 1 }}>
        {CLIP_SEQUENCE.map((c) => {
          const phase = clips[c.id];
          return (
            <li
              key={c.id}
              className="fold-row"
              data-folder={c.folderId}
              data-current={c.sectionIndex === activeIndex ? 'true' : undefined}
              data-lit={phase === 'flying' || phase === 'stacking' ? 'true' : undefined}
              style={{ '--c': c.color, '--i': c.order }}
              ref={(el) => editorEngine.register('packet', c.packetId, el)}
            >
              <a
                className="fold-row__btn"
                href={`#${c.sectionId}`}
                aria-current={c.sectionIndex === activeIndex ? 'true' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  editorEngine.navigate(c.sectionId);
                }}
              >
                <span className="fold" aria-hidden="true">
                  <i className="fold__back" />
                  <i
                    className="fold__file"
                    data-phase={phase}
                    ref={(el) => editorEngine.register('chip', c.id, el)}
                  />
                  <i className="fold__front" />
                </span>
                <span className="fold-row__title">{c.label}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
