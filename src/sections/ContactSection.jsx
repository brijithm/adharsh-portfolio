import SectionHeading from '../components/SectionHeading.jsx';
import { contact } from '../data/contact.js';
import '../styles/contact.css';

const dash = (v) => v || '—';

export default function ContactSection() {
  return (
    <section id="contact" className="section ct">
      <SectionHeading id="contact" />
      <div className="ct__layout">
        <h3 className="ct__heading">{contact.heading}</h3>
        <div className="ct__side">
          <p className="ct__invite">{contact.invitation}</p>
          <dl className="ct__fields">
            {contact.fields.map((f) => (
              <div key={f.label}><dt>{f.label}</dt><dd>{dash(f.value)}</dd></div>
            ))}
          </dl>
          <ul className="ct__socials">
            {contact.socials.map((s) => (
              <li key={s.label}>
                {s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.label}</a> : <span aria-disabled="true">{s.label}</span>}
              </li>
            ))}
          </ul>
          <a className="ct__cta" href={contact.email ? `mailto:${contact.email}` : '#contact'} aria-disabled={!contact.email || undefined}>
            {contact.ctaLabel}
          </a>
        </div>
      </div>
    </section>
  );
}
