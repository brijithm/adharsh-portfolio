import { fmt } from '../../lib/time.js';
import { RevealBlock, TypedText } from '../MotionText.jsx';

// Left tall panel. Shows the active clip's details.
export default function SignatureDescription({ item }) {
  return (
    <RevealBlock as="aside" variant="card" className="panel sig-desc" delayMs={40} aria-live="polite">
      <RevealBlock as="span" className="section__label" delayMs={80}>
        Highlight details
      </RevealBlock>
      <h3 className="sig-desc__title">
        <TypedText text={item.title} cps={26} delayMs={140} />
      </h3>
      <RevealBlock as="p" className="sig-desc__text" delayMs={210}>
        {item.description}
      </RevealBlock>
      <dl className="sig-desc__meta">
        <RevealBlock delayMs={250}><dt>Type</dt><dd>{item.category}</dd></RevealBlock>
        <RevealBlock delayMs={300}><dt>Format</dt><dd>{item.aspect}</dd></RevealBlock>
        <RevealBlock delayMs={350}><dt>Duration</dt><dd>{fmt(item.duration)}</dd></RevealBlock>
      </dl>
    </RevealBlock>
  );
}
