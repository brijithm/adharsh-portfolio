import { useState, useCallback, useEffect, useRef } from 'react';
import SectionHeading from '../components/SectionHeading.jsx';
import SkillDescription from '../components/skills/SkillDescription.jsx';
import SkillMediaGallery from '../components/skills/SkillMediaGallery.jsx';
import VideoModal from '../components/VideoModal.jsx';
import { SKILL_CATEGORIES } from '../data/skills.js';
import '../styles/skills.css';

export default function SkillsSection() {
  const [activeState, setActiveState] = useState({
    category: SKILL_CATEGORIES[0],
    item: SKILL_CATEGORIES[0].landscape[0] || SKILL_CATEGORIES[0].portrait[0] || null,
  });
  const [modalItem, setModalItem] = useState(null);
  const catRefs = useRef([]);

  const handleSelectContext = useCallback((category, item) => {
    setActiveState((prev) =>
      prev.category.id === category.id && prev.item?.id === item?.id
        ? prev
        : { category, item }
    );
  }, []);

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
      <div className="sk__head">
        <SectionHeading id="skills" />
      </div>

      <div className="sk__layout">
        {/* Left-side sticky description card */}
        <div className="sk__left">
          <SkillDescription
            category={activeState.category}
            item={activeState.item}
          />
        </div>

        {/* Right-side 5 exact skill categories */}
        <div className="sk__categories">
          {SKILL_CATEGORIES.map((cat, idx) => (
            <article
              key={cat.id}
              ref={(el) => { catRefs.current[idx] = el; }}
              data-cat-idx={idx}
              className={`sk-cat ${activeState.category.id === cat.id ? 'is-active' : ''}`}
              aria-labelledby={`sk-cat-heading-${cat.id}`}
            >
              <header className="sk-cat__header">
                <div className="sk-cat__title-row">
                  <span className="sk-cat__index">{String(idx + 1).padStart(2, '0')}</span>
                  <h3
                    id={`sk-cat-heading-${cat.id}`}
                    className="sk-cat__title"
                    onMouseEnter={() => handleSelectContext(cat, cat.landscape[0] || cat.portrait[0] || null)}
                  >
                    {cat.name}
                  </h3>
                </div>
                <p className="sk-cat__tagline">{cat.tagline}</p>
              </header>

              {cat.landscape.length > 0 && (
                <div className="sk-cat__track-block">
                  <span className="sk-cat__format-badge">16:9 WIDESCREEN</span>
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
                  <span className="sk-cat__format-badge">9:16 VERTICAL</span>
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
          ))}
        </div>
      </div>

      <VideoModal item={modalItem} onClose={() => setModalItem(null)} />
    </section>
  );
}
