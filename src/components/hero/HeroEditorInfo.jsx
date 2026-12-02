// HeroEditorInfo — identity card and opening card (Reference 1).
// `part` lets the Hero grid place the two cards separately: 'identity' | 'opening' (default: both).
import { editor } from '../../data/editor.js';
import { RevealBlock, TypedText } from '../MotionText.jsx';

export default function HeroEditorInfo({ part, introReady = true }) {
  const h = editor.hero;
  const identity = (
    <div className="hinfo__card hinfo__card--identity">
      <RevealBlock as="span" className="hinfo__eyebrow" delayMs={40} ready={introReady}>
        VIDEO EDITOR
      </RevealBlock>
      <h1 className="hinfo__name">
        <TypedText text={editor.name || "Editor's Name"} cps={26} delayMs={90} ready={introReady} />
      </h1>
      <RevealBlock as="p" className="hinfo__role" delayMs={180} ready={introReady}>
        {editor.role || 'Creative Role'}
      </RevealBlock>
      <RevealBlock as="p" className="hinfo__statement" delayMs={250} ready={introReady}>
        {editor.statement || 'One-line identity statement.'}
      </RevealBlock>
    </div>
  );
  const opening = (
    <div className="hinfo__card hinfo__card--opening">
      <div className="hinfo__opening-main">
        <RevealBlock as="span" className="hinfo__eyebrow" delayMs={60} ready={introReady}>
          OVERVIEW
        </RevealBlock>
        <h2 className="hinfo__headline">
          <TypedText text={h.headline} cps={28} delayMs={140} ready={introReady} />
        </h2>
        <RevealBlock as="p" className="hinfo__intro-text" delayMs={220} ready={introReady}>
          {h.intro}
        </RevealBlock>
      </div>
      <div className="hinfo__facts-row">
        {h.facts.map((f, idx) => (
          <RevealBlock key={f.label} className="hinfo__fact-box" delayMs={260 + idx * 65} ready={introReady}>
            <span className="hinfo__fact-label">{f.label}</span>
            <span className="hinfo__fact-val">{f.value}</span>
          </RevealBlock>
        ))}
      </div>
    </div>
  );
  if (part === 'identity') return identity;
  if (part === 'opening') return opening;
  return <div className="hinfo">{identity}{opening}</div>;
}
