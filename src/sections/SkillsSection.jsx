import { useState, useCallback, useEffect, useRef } from 'react';
import SectionHeading from '../components/SectionHeading.jsx';
import SkillDescription from '../components/skills/SkillDescription.jsx';
import SkillMediaGallery from '../components/skills/SkillMediaGallery.jsx';
import VideoModal from '../components/VideoModal.jsx';
import { RevealBlock, TypedText } from '../components/MotionText.jsx';
import { SKILL_CATEGORIES } from '../data/skills.js';
import '../styles/skills.css';

export default function SkillsSection() {
  const [activeState, setActiveState] = useState({
    category: SKILL_CATEGORIES[0],
    item: SKILL_CATEGORIES[0].landscape[0] || SKILL_CATEGORIES[0].portrait[0] || null,
  });
  const [expandedCats, setExpandedCats] = useState({});
  const [modalItem, setModalItem] = useState(null);
  const catRefs = useRef([]);

  const handleSelectContext = useCallback((category, item) => {
    setActiveState((prev) =>
      prev.category.id === category.id && prev.item?.id === item?.id
        ? prev
        : { category, item }
    );
  }, []);

  const toggleCategoryCapabilities = useCallback((cat) => {
    setExpandedCats((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }));
    handleSelectContext(cat, cat.landscape[0] || cat.portrait[0] || null);
  }, [handleSelectContext]);

  // Sync sticky card cleanly ONLY when scrolling vertically across the 5 categories
  useEffect(() => {
    let raf = 0;
    let lastAutoCatId = SKILL_CATEGORIES[0].id;

    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const anchorY = 180;
        let currentIdx = -1;
        catRefs.current.forEach((el, idx) => {
          if (!el) return;
          const r = el.getBoundingClientRect();
          if (r.top <= anchorY && r.bottom > anchorY) {
            currentIdx = idx;
          }
        });
        if (currentIdx >= 0) {
          const cat = SKILL_CATEGORIES[currentIdx];
          if (cat && cat.id !== lastAutoCatId) {
            lastAutoCatId = cat.id;
            setActiveState({
              category: cat,
              item: cat.landscape[0] || cat.portrait[0] || null,
            });
          }
        }
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section id="skills" className="section sk">
      <div className="sk__head-row">
        <div className="sk__head">
          <SectionHeading id="skills" />
        </div>
        <RevealBlock as="div" className="sk__meta-pill" delayMs={60}>
          <span className="sk__meta-dot" aria-hidden="true" />
          <span className="sk__meta-code">05 DISCIPLINES</span>
          <span className="sk__meta-sep" aria-hidden="true">|</span>
          <span>CAPABILITY &amp; REEL ARCHIVE</span>
        </RevealBlock>
      </div>

      <div className="sk__layout">
        {/* Left-side sticky description card */}
        <div className="sk__left">
          <SkillDescription
            category={activeState.category}
            item={activeState.item}
          />
        </div>

        {/* Right-side editorial skill categories with visible dropdown arrows */}
        <div className="sk__categories">
          {SKILL_CATEGORIES.map((cat, idx) => {
            const isExpanded = Boolean(expandedCats[cat.id]);
            const drawerId = `sk-cap-drawer-${cat.id}`;

            return (
              <article
                key={cat.id}
                ref={(el) => { catRefs.current[idx] = el; }}
                data-cat-idx={idx}
                className={`sk-cat ${activeState.category.id === cat.id ? 'is-active' : ''}`}
                aria-labelledby={`sk-cat-heading-${cat.id}`}
              >
                <header className="sk-cat__header">
                  {cat.capabilities?.length > 0 ? (
                    <button
                      type="button"
                      className={`sk-cat__row-btn ${isExpanded ? 'is-open' : ''}`}
                      aria-expanded={isExpanded}
                      aria-controls={drawerId}
                      onClick={() => toggleCategoryCapabilities(cat)}
                      onMouseEnter={() => handleSelectContext(cat, cat.landscape[0] || cat.portrait[0] || null)}
                    >
                      <span className="sk-cat__heading-col">
                        <span className="sk-cat__kicker-row">
                          <span className="sk-cat__index">{String(idx + 1).padStart(2, '0')}</span>
                          <span className="sk-cat__kicker-sep" aria-hidden="true">/</span>
                          <span className="sk-cat__editorial-label">
                            {cat.editorialLabel || cat.name.toUpperCase()}
                          </span>
                        </span>
                        <h3 id={`sk-cat-heading-${cat.id}`} className="sk-cat__title">
                          <TypedText text={cat.name} cps={28} delayMs={70} />
                        </h3>
                      </span>

                      <span className="sk-cat__chevron" aria-hidden="true">
                        <svg viewBox="0 0 20 20" width="18" height="18" fill="none">
                          <path
                            d="M10 4V15.5M5 10.5L10 15.5L15 10.5"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    </button>
                  ) : (
                    <div className="sk-cat__row-static">
                      <span className="sk-cat__index">{String(idx + 1).padStart(2, '0')}</span>
                      <h3 id={`sk-cat-heading-${cat.id}`} className="sk-cat__title">
                        <TypedText text={cat.name} cps={28} delayMs={70} />
                      </h3>
                    </div>
                  )}

                  <RevealBlock as="p" className="sk-cat__tagline" delayMs={130}>
                    {cat.tagline}
                  </RevealBlock>
                </header>

                {cat.capabilities?.length > 0 && (
                  <div
                    id={drawerId}
                    className={`sk-cap__drawer ${isExpanded ? 'is-open' : ''}`}
                    aria-hidden={!isExpanded}
                  >
                    <div className="sk-cap__drawer-inner">
                      <div className="sk-cap__editorial-panel">
                        <div className="sk-cap__panel-head">
                          <span className="sk-cap__panel-label">PROFICIENCY BREAKDOWN</span>
                          <span className="sk-cap__panel-note">Editable baseline — pending confirmation</span>
                        </div>

                        <ul className="sk-cap__list">
                          {cat.capabilities.map((cap, capIdx) => (
                            <li
                              key={cap.name}
                              className="sk-cap__item"
                              style={{
                                '--cap-level': `${cap.level}%`,
                                '--cap-ratio': cap.level / 100,
                                '--cap-delay': `${capIdx * 75}ms`,
                              }}
                            >
                              <div className="sk-cap__item-top">
                                <div className="sk-cap__item-text">
                                  <span className="sk-cap__item-name">{cap.name}</span>
                                  {cap.note && <span className="sk-cap__item-note">{cap.note}</span>}
                                </div>
                                <span className="sk-cap__pct">{cap.level}%</span>
                              </div>
                              <div
                                className="sk-cap__track"
                                role="progressbar"
                                aria-label={cap.name}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={cap.level}
                              >
                                <span className="sk-cap__fill" />
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {cat.landscape.length > 0 && (
                  <div className="sk-cat__track-block">
                    <RevealBlock as="span" className="sk-cat__format-badge" delayMs={160}>16:9 WIDESCREEN</RevealBlock>
                    <SkillMediaGallery
                      items={cat.landscape}
                      aspect="16:9"
                      label={`${cat.name} landscape reels`}
                      onHoverItem={(it) => handleSelectContext(cat, it)}
                      onSelect={(it) => {
                        handleSelectContext(cat, it);
                        setModalItem(it);
                      }}
                    />
                  </div>
                )}

                {cat.portrait.length > 0 && (
                  <div className="sk-cat__track-block">
                    <RevealBlock as="span" className="sk-cat__format-badge" delayMs={190}>9:16 VERTICAL</RevealBlock>
                    <SkillMediaGallery
                      items={cat.portrait}
                      aspect="9:16"
                      label={`${cat.name} portrait reels`}
                      onHoverItem={(it) => handleSelectContext(cat, it)}
                      onSelect={(it) => {
                        handleSelectContext(cat, it);
                        setModalItem(it);
                      }}
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>

      <VideoModal item={modalItem} onClose={() => setModalItem(null)} />
    </section>
  );
}
