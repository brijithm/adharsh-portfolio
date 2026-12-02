import { useEffect, useRef, useState } from 'react';
import SectionHeading from '../components/SectionHeading.jsx';
import EditorIdentityCard from '../components/editor/EditorIdentityCard.jsx';
import BiographyPanel from '../components/editor/BiographyPanel.jsx';
import { RevealBlock, TypedText, useInViewOnce } from '../components/MotionText.jsx';
import { editor } from '../data/editor.js';
import '../styles/editor.css';

const DISCIPLINES = [
  'Video Editing',
  'Visual Storytelling',
  'Brand Development',
  'Motion Graphics',
  'Digital Marketing',
  'AI-Powered Workflows',
];

function CountdownMetric({ metric }) {
  const ref = useRef(null);
  const inView = useInViewOnce(ref, { threshold: 0.15 });
  const [val, setVal] = useState(metric.start);

  useEffect(() => {
    if (!inView) {
      setVal(metric.start);
      return undefined;
    }

    let raf = 0;
    const t0 = performance.now();
    const { start, target, durationMs } = metric;

    const tick = (now) => {
      const elapsed = now - t0;
      const p = Math.min(1, Math.max(0, elapsed / durationMs));
      // Smooth easeOutQuart deceleration ("speed ok") so last digits tick cleanly to target
      const eased = 1 - Math.pow(1 - p, 4);
      const next = Math.round(start + (target - start) * eased);
      setVal((prev) => (prev === next ? prev : next));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setVal(target);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [inView, metric]);

  const display = metric.pad ? String(val).padStart(metric.pad, '0') : String(val);

  return (
    <div ref={ref} className="ed__metric" data-metric-id={metric.id}>
      <span className="ed__metric-label">{metric.label}</span>
      <div className="ed__metric-val-row">
        <span className="ed__metric-num">{display}</span>
        {metric.unit && <span className="ed__metric-unit">{metric.unit}</span>}
      </div>
    </div>
  );
}

export default function EditorSection() {
  return (
    <section id="the-editor" className="section ed">
      <div className="ed__top">
        <div className="ed__head">
          <SectionHeading id="the-editor" />
        </div>
        <RevealBlock as="div" className="ed__dossier" delayMs={60}>
          <span className="ed__dossier-dot" aria-hidden="true" />
          <span className="ed__dossier-code">DOSSIER // 03</span>
          <span className="ed__dossier-sep" aria-hidden="true">|</span>
          <span className="ed__dossier-label">EDITORIAL PROFILE</span>
        </RevealBlock>
      </div>

      <div className="ed__layout">
        <div className="ed__left">
          <EditorIdentityCard />
        </div>

        <div className="ed__right">
          <RevealBlock variant="card" className="panel ed__lead" delayMs={80}>
            <div className="ed__lead-meta">
              <span className="ed__lead-kicker">CREATIVE DIRECTOR &amp; VIDEO EDITOR</span>
              <span className="ed__lead-role">{editor.role}</span>
            </div>

            <div className="ed__lead-main">
              <div className="ed__lead-copy">
                <h3 className="ed__name-title">
                  <TypedText text={editor.name} cps={26} delayMs={100} />
                </h3>

                <RevealBlock as="p" className="ed__name-line" delayMs={180}>
                  {editor.statement}
                </RevealBlock>
              </div>

              {editor.metrics?.length > 0 && (
                <div className="ed__metrics" aria-label="Editor highlights">
                  {editor.metrics.map((m) => (
                    <CountdownMetric key={m.id} metric={m} />
                  ))}
                </div>
              )}
            </div>

            <ul className="ed__disciplines" aria-label="Core creative focus">
              {DISCIPLINES.map((tag) => (
                <li key={tag} className="ed__discipline-tag">{tag}</li>
              ))}
            </ul>
          </RevealBlock>

          <div className="ed__bio">
            <BiographyPanel />
          </div>
        </div>
      </div>
    </section>
  );
}
