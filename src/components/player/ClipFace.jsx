import { memo } from 'react';

// Container artwork. Shared by the timeline slot, the dragged file and the Contact stack, so one file
// keeps one identity everywhere. Colour comes from the folder it was taken from.
function bars(id, n) {
  let seed = 0;
  for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  return Array.from({ length: n }, () => { seed = (seed * 1664525 + 1013904223) >>> 0; return 22 + ((seed >>> 24) % 78); });
}
const Icon = () => (
  <svg className="cface__icon" viewBox="0 0 16 16" aria-hidden="true">
    <rect x="1" y="2.5" width="14" height="11" rx="2.5" fill="currentColor" opacity="0.9" />
    <path d="M6.6 5.6v4.8L10.6 8z" fill="#0a0a0a" opacity="0.75" />
  </svg>
);

function ClipFace({ clip }) {
  return (
    <span className={`cface cface--${clip.kind}`} style={{ '--c': clip.color }}>
      {clip.kind === 'video' ? (
        <><Icon /><Icon /></>
      ) : (
        <>
          <Icon />
          <span className="cface__wave" aria-hidden="true">
            {bars(clip.id, 40).map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}
          </span>
        </>
      )}
    </span>
  );
}
export default memo(ClipFace);
