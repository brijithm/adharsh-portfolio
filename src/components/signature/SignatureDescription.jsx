import { fmt } from '../../lib/time.js';

// Left tall panel. Shows the active clip's details (static: first clip for now).
export default function SignatureDescription({ item }) {
  return (
    <aside className="panel sig-desc" aria-live="polite">
      <span className="section__label">Project details</span>
      <h3 className="sig-desc__title">{item.title}</h3>
      <p className="sig-desc__text">{item.description}</p>
      <dl className="sig-desc__meta">
        <div><dt>Type</dt><dd>{item.category}</dd></div>
        <div><dt>Format</dt><dd>{item.aspect}</dd></div>
        <div><dt>Duration</dt><dd>{fmt(item.duration)}</dd></div>
      </dl>
    </aside>
  );
}
