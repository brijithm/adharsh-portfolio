import { SECTIONS } from '../data/sections.js';

export default function SectionHeading({ id, className = '' }) {
  const i = SECTIONS.findIndex((s) => s.id === id);
  const s = SECTIONS[i];
  return (
    <header className={`sh ${className}`}>
      <span className="section__label">
        {String(i + 1).padStart(2, '0')} / {String(SECTIONS.length).padStart(2, '0')}
      </span>
      <h2 className="sh__title">{s.heading}</h2>
    </header>
  );
}
