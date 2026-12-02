import SectionHeading from '../components/SectionHeading.jsx';
import { RevealBlock, TypedText } from '../components/MotionText.jsx';
import { contact } from '../data/contact.js';
import '../styles/contact.css';

const dash = (v) => v || '—';

export default function ContactSection() {
  return (
    <section id="contact" className="section ct">
      <SectionHeading id="contact" />
      <div className="ct__layout">
        <h3 className="ct__heading">
          <TypedText text={contact.heading} cps={26} delayMs={80} />
        </h3>
        <div className="ct__side">
          <RevealBlock as="p" className="ct__invite" delayMs={120}>
            {contact.invitation}
          </RevealBlock>
          <dl className="ct__fields">
            {contact.fields.map((f, idx) => (
              <RevealBlock key={f.label} delayMs={160 + idx * 55}>
                <dt>{f.label}</dt>
                <dd>{dash(f.value)}</dd>
              </RevealBlock>
            ))}
          </dl>
          <RevealBlock as="ul" className="ct__socials" delayMs={320}>
            {contact.socials.map((s) => (
              <li key={s.label}>
                {s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.label}</a> : <span aria-disabled="true">{s.label}</span>}
              </li>
            ))}
          </RevealBlock>
          <RevealBlock delayMs={370} style={{ justifySelf: 'start' }}>
            <a
              className="ct__cta"
              style={{ display: 'inline-block' }}
              href={contact.email ? `mailto:${contact.email}` : '#contact'}
              aria-disabled={!contact.email || undefined}
            >
              {contact.ctaLabel}
            </a>
          </RevealBlock>
        </div>
      </div>
    </section>
  );
}
