import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import SectionHeading from '../components/SectionHeading.jsx';
import { RevealBlock, TypedText } from '../components/MotionText.jsx';
import {
  BRIEF_SERVICES,
  BRIEF_TIMELINES,
  contact,
} from '../data/contact.js';
import '../styles/contact.css';

function joinNatural(items) {
  if (items.length === 0) return 'a creative video project';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function formatSentence(raw) {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

export function buildBriefParagraph({ services, timelineId, name, brand, idea }) {
  const chosenServices = BRIEF_SERVICES.filter((s) => services.includes(s.id)).map((s) => s.phrase);
  const serviceText = joinNatural(chosenServices);
  const cleanName = name.trim();
  const cleanBrand = brand.trim();
  const brandClause = cleanBrand ? ` for ${cleanBrand}` : '';
  const timelineObj = BRIEF_TIMELINES.find((t) => t.id === timelineId) || BRIEF_TIMELINES[1];

  const timelineSentence =
    timelineObj.id === 'flexible'
      ? "My schedule is flexible, so I'm open to planning the right timeline."
      : `Ideally, I'd like to get started ${timelineObj.phrase}.`;

  const ideaSentence = formatSentence(idea);
  const parts = [
    `Hi Adharsh! I'm reaching out about ${serviceText}${brandClause}.`,
    ideaSentence,
    timelineSentence,
    `Let me know if we can discuss the project${cleanName ? ` — ${cleanName}` : ''}!`,
  ].filter(Boolean);

  return parts.join(' ');
}

export default function ContactSection() {
  const [selectedServices, setSelectedServices] = useState(['video-editing']);
  const [timelineId, setTimelineId] = useState('this-month');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [idea, setIdea] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isRevealed, setIsRevealed] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState('');

  const servicesRef = useRef(null);
  const nameRef = useRef(null);
  const ideaRef = useRef(null);
  const revealPanelRef = useRef(null);
  const messageBoxRef = useRef(null);

  const generatedMessage = useMemo(
    () => buildBriefParagraph({ services: selectedServices, timelineId, name, brand, idea }),
    [selectedServices, timelineId, name, brand, idea]
  );

  const toggleService = useCallback((id) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setErrorMsg('');
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (selectedServices.length === 0) {
      setErrorMsg('Please choose at least one focus area for your project.');
      servicesRef.current?.querySelector('button')?.focus();
      return;
    }

    if (!name.trim()) {
      setErrorMsg('Please add your name so Adharsh knows who is writing.');
      nameRef.current?.focus();
      return;
    }

    if (!idea.trim()) {
      setErrorMsg('Share a quick note about your footage, vision, or style.');
      ideaRef.current?.focus();
      return;
    }

    setErrorMsg('');
    setCopyFeedback('');
    setIsRevealed(true);
  };

  useEffect(() => {
    if (!isRevealed) return undefined;
    const t = setTimeout(() => {
      revealPanelRef.current?.focus({ preventScroll: true });
    }, 340);
    return () => clearTimeout(t);
  }, [isRevealed]);

  const handleBackToLetter = () => {
    setCopyFeedback('');
    setIsRevealed(false);
  };

  const fallbackCopy = (text) => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyAndOpenInstagram = async () => {
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(generatedMessage);
        copied = true;
      } else {
        copied = fallbackCopy(generatedMessage);
      }
    } catch {
      copied = fallbackCopy(generatedMessage);
    }

    if (!copied && messageBoxRef.current) {
      try {
        const range = document.createRange();
        range.selectNodeContents(messageBoxRef.current);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      } catch {
        // ignore selection failure
      }
    }

    if (contact.instagramUrl) {
      window.open(contact.instagramUrl, '_blank', 'noopener,noreferrer');
      setCopyFeedback(
        copied
          ? 'Brief copied to clipboard. Opening Instagram…'
          : 'Auto-copy blocked by browser — message selected below. Opening Instagram…'
      );
    } else {
      setCopyFeedback(
        copied
          ? 'Brief copied to clipboard. Connect INSTAGRAM_PROFILE_URL in src/data/contact.js when ready.'
          : 'Auto-copy unavailable — select and copy the message text above.'
      );
    }
  };

  return (
    <section id="contact" className="section ct">
      <SectionHeading id="contact" />

      <div className="ct__layout">
        {/* LEFT COLUMN — Editorial Heading & Direct Contact Metadata */}
        <div className="ct__left">
          <h3 className="ct__heading">
            <TypedText text={contact.heading} cps={26} delayMs={80} />
          </h3>

          <RevealBlock as="p" className="ct__supporting" delayMs={160}>
            {contact.supportingLine}
          </RevealBlock>

          <RevealBlock as="div" className="ct__direct" delayMs={240}>
            <span className="ct__direct-label">DIRECT DESK CHANNELS</span>
            <ul className="ct__socials">
              <li>
                {contact.instagramUrl ? (
                  <a href={contact.instagramUrl} target="_blank" rel="noopener noreferrer">
                    Instagram ↗
                  </a>
                ) : (
                  <span className="ct__channel-muted" title="Set INSTAGRAM_PROFILE_URL in src/data/contact.js">
                    Instagram — Ready to connect
                  </span>
                )}
              </li>
              <li>
                {contact.email ? (
                  <a href={`mailto:${contact.email}`}>{contact.email}</a>
                ) : (
                  <span className="ct__channel-muted" title="Set CONTACT_GMAIL_ADDRESS in src/data/contact.js">
                    Gmail — Ready to connect
                  </span>
                )}
              </li>
            </ul>
          </RevealBlock>
        </div>

        {/* RIGHT COLUMN — Envelope + Two-Layer Physical Letter Composition */}
        <RevealBlock as="div" variant="card" className="ct__right" delayMs={120}>
          <div className={`ct-desk ${isRevealed ? 'is-revealed' : ''}`}>
            {/* Back Layer: Editorial Envelope resting on dark desk */}
            <div className="ct-env" aria-hidden="true">
              <div className="ct-env__top-bar">
                <span className="ct-env__stamp">ENV // CUT-05</span>
                <span className="ct-env__route">STUDIO CORRESPONDENCE</span>
              </div>
              <svg className="ct-env__flap" viewBox="0 0 400 92" preserveAspectRatio="none">
                <path d="M0 0 L200 78 L400 0" fill="none" stroke="rgba(124,197,227,0.2)" strokeWidth="1.2" />
                <path d="M0 1 L200 79 L400 1 L400 0 L0 0 Z" fill="rgba(255,255,255,0.015)" />
              </svg>
              <div className="ct-env__pocket">
                <span className="ct-env__pocket-seam" />
              </div>
            </div>

            {/* Middle/Active Reveal Layer: Second Letter sliding upward from behind */}
            <div
              ref={revealPanelRef}
              tabIndex={isRevealed ? -1 : undefined}
              className={`ct-letter ct-letter--reveal ${isRevealed ? 'is-active' : ''}`}
              aria-hidden={!isRevealed}
              inert={!isRevealed ? '' : undefined}
              aria-label="Prepared project message letter"
            >
              <div className="ct-letter__head">
                <span className="ct-letter__ref">REF // BRIEF-02</span>
                <div className="ct-letter__route">
                  <span>FROM: {name.trim() || 'YOU'}</span>
                  <span className="ct-letter__dot" aria-hidden="true" />
                  <span>TO: ADHARSH</span>
                </div>
              </div>
              <span className="ct-letter__crease" aria-hidden="true" />

              <div className="ct-reveal__body">
                <span className="ct-letter__label">YOUR READY-TO-SEND NOTE</span>
                <p
                  ref={messageBoxRef}
                  className="ct-reveal__message"
                  aria-live="polite"
                >
                  {generatedMessage}
                </p>

                <div className="ct-reveal__meta">
                  <span>
                    {BRIEF_SERVICES.filter((s) => selectedServices.includes(s.id))
                      .map((s) => s.label)
                      .join(' · ')}
                  </span>
                  <span>{BRIEF_TIMELINES.find((t) => t.id === timelineId)?.label}</span>
                </div>
              </div>

              {copyFeedback && (
                <p className="ct-letter__status" role="status" aria-live="polite">
                  {copyFeedback}
                </p>
              )}

              <div className="ct-reveal__actions">
                <button
                  type="button"
                  className="ct-btn ct-btn--primary"
                  onClick={handleCopyAndOpenInstagram}
                >
                  <span>COPY BRIEF &amp; OPEN INSTAGRAM</span>
                  <span aria-hidden="true">↗</span>
                </button>

                <button
                  type="button"
                  className="ct-btn ct-btn--ghost"
                  onClick={handleBackToLetter}
                >
                  <span aria-hidden="true">←</span>
                  <span>BACK TO LETTER</span>
                </button>
              </div>
            </div>

            {/* Foreground Layer: First Letter — Compact Creative Brief */}
            <form
              className={`ct-letter ct-letter--brief ${isRevealed ? 'is-tucked' : 'is-front'}`}
              onSubmit={handleSubmit}
              noValidate
              aria-hidden={isRevealed}
              inert={isRevealed ? '' : undefined}
            >
              <span className="ct-letter__fold" aria-hidden="true" />
              <span className="ct-letter__crease" aria-hidden="true" />
              <div className="ct-letter__head">
                <span className="ct-letter__ref">REF // BRIEF-01</span>
                <div className="ct-letter__route">
                  <span>TO: ADHARSH</span>
                  <span className="ct-letter__dot" aria-hidden="true" />
                  <span>CREATIVE BRIEF</span>
                </div>
              </div>

              <div className="ct-brief__section" ref={servicesRef}>
                <span className="ct-letter__label">
                  WHAT ARE WE CREATING? <em className="ct-letter__req">*</em>
                </span>
                <div className="ct-chips" role="group" aria-label="Project services">
                  {BRIEF_SERVICES.map((srv) => {
                    const active = selectedServices.includes(srv.id);
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        className={`ct-chip ${active ? 'is-selected' : ''}`}
                        aria-pressed={active}
                        onClick={() => toggleService(srv.id)}
                      >
                        {srv.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="ct-brief__section">
                <span className="ct-letter__label">WHEN DO YOU NEED IT?</span>
                <div className="ct-timelines" role="radiogroup" aria-label="Preferred timeline">
                  {BRIEF_TIMELINES.map((tl) => {
                    const checked = timelineId === tl.id;
                    return (
                      <button
                        key={tl.id}
                        type="button"
                        role="radio"
                        aria-checked={checked}
                        className={`ct-timeline ${checked ? 'is-selected' : ''}`}
                        onClick={() => setTimelineId(tl.id)}
                      >
                        {tl.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="ct-brief__row">
                <label className="ct-field" htmlFor="ct-name">
                  <span className="ct-letter__label">
                    YOUR NAME <em className="ct-letter__req">*</em>
                  </span>
                  <input
                    ref={nameRef}
                    id="ct-name"
                    type="text"
                    className="ct-input"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="Alex Mercer"
                    required
                  />
                </label>

                <label className="ct-field" htmlFor="ct-brand">
                  <span className="ct-letter__label">BRAND / PROJECT</span>
                  <input
                    id="ct-brand"
                    type="text"
                    className="ct-input"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Optional"
                  />
                </label>
              </div>

              <label className="ct-field" htmlFor="ct-idea">
                <span className="ct-letter__label">
                  THE IDEA <em className="ct-letter__req">*</em>
                </span>
                <textarea
                  ref={ideaRef}
                  id="ct-idea"
                  rows={3}
                  className="ct-textarea"
                  value={idea}
                  onChange={(e) => {
                    setIdea(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder={contact.ideaPlaceholder}
                  required
                />
              </label>

              {errorMsg && (
                <p className="ct-letter__error" role="alert">
                  {errorMsg}
                </p>
              )}

              <div className="ct-brief__footer">
                <span className="ct-brief__note">Generates your message note first</span>
                <button type="submit" className="ct-btn ct-btn--primary">
                  <span>SEND BRIEF</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </form>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}
