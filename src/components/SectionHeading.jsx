import { SECTIONS } from '../data/sections.js';
import { RevealBlock, TypedText } from './MotionText.jsx';

export default function SectionHeading({ id, className = '' }) {
  const i = SECTIONS.findIndex((s) => s.id === id);
  const s = SECTIONS[i];
  return (
    <header className={`sh ${className}`}>
      <RevealBlock as="span" className="section__label" delayMs={0}>
        {String(i + 1).padStart(2, '0')} / {String(SECTIONS.length).padStart(2, '0')}
      </RevealBlock>
      <h2 className="sh__title">
        <TypedText text={s.heading} cps={28} delayMs={80} />
      </h2>
    </header>
  );
}
