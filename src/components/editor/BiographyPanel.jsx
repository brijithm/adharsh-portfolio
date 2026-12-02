import { editor } from '../../data/editor.js';
import { RevealBlock, TypedText } from '../MotionText.jsx';

export default function BiographyPanel() {
  return (
    <div className="panel bio">
      <div className="bio__header">
        <RevealBlock as="span" className="section__label" delayMs={40}>
          About Me
        </RevealBlock>
        <span className="bio__count">01 — 0{editor.biography.length}</span>
      </div>

      <div className="bio__list">
        {editor.biography.map((b, idx) => (
          <article key={b.heading} className="bio__block">
            <div className="bio__index" aria-hidden="true">
              {String(idx + 1).padStart(2, '0')}
            </div>
            <div className="bio__content">
              <h3 className="bio__heading">
                <TypedText text={b.heading} cps={28} delayMs={Math.min(idx, 2) * 45} />
              </h3>
              <RevealBlock as="p" className="bio__copy" delayMs={100}>
                {b.body}
              </RevealBlock>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
