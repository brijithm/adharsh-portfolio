// HeroEditorInfo — identity card and opening card (Reference 1).
// `part` lets the Hero grid place the two cards separately: 'identity' | 'opening' (default: both).
import { editor } from '../../data/editor.js';

export default function HeroEditorInfo({ part }) {
  const h = editor.hero;
  const identity = (
    <div className="hinfo__card hinfo__card--identity">
      <span className="hinfo__eyebrow">VIDEO EDITOR</span>
      <h1 className="hinfo__name">{editor.name || "Editor's Name"}</h1>
      <p className="hinfo__role">{editor.role || 'Creative Role'}</p>
      <p className="hinfo__statement">{editor.statement || 'One-line identity statement.'}</p>
    </div>
  );
  const opening = (
    <div className="hinfo__card hinfo__card--opening">
      <div className="hinfo__opening-main">
        <span className="hinfo__eyebrow">OPENING</span>
        <h2 className="hinfo__headline">{h.headline}</h2>
        <p className="hinfo__intro-text">{h.intro}</p>
      </div>
      <div className="hinfo__facts-row">
        {h.facts.map((f) => (
          <div key={f.label} className="hinfo__fact-box">
            <span className="hinfo__fact-label">{f.label}</span>
            <span className="hinfo__fact-val">{f.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
  if (part === 'identity') return identity;
  if (part === 'opening') return opening;
  return <div className="hinfo">{identity}{opening}</div>;
}