// HeroSegmentedNavbar — Wide horizontal cinematic navbar matching Reference 1.
// Red clapperboard icon, serif brand name, vertical divider, navigation pills.
// Preserves editorEngine.navigate() and heroNav ref registration.
import { useEffect, useRef } from 'react';
import { editor } from '../../data/editor.js';
import { editorEngine } from '../../lib/editorEngine.js';
import { editorStore, useEditorState } from '../../lib/editorStore.js';

const NAV_ITEMS = [
  { id: 'hero',           label: 'HERO',      sectionIndex: 0 },
  { id: 'signature-cuts', label: 'SIGNATURE', sectionIndex: 1 },
  { id: 'signature-cuts', label: 'CUTS',      sectionIndex: 1 },
  { id: 'clip-archive',   label: 'ARCHIVE',   sectionIndex: 2 },
  { id: 'the-editor',     label: 'EDITOR',    sectionIndex: 3 },
  { id: 'skills',         label: 'SKILLS',    sectionIndex: 4 },
  { id: 'contact',        label: 'CONTACT',   sectionIndex: 5 },
];

export default function HeroSegmentedNavbar({ onNavigate }) {
  const activeIndex = useEditorState((s) => s.activeNavIndex);
  const scrubFillRef = useRef(null);

  useEffect(() => {
    const unsub = editorStore.subscribe(() => {
      const { navPlayhead } = editorStore.get();
      if (scrubFillRef.current) {
        scrubFillRef.current.style.width = `${Math.min(100, Math.max(0, navPlayhead * 100))}%`;
      }
    });
    return unsub;
  }, []);

  return (
    <nav className="hnav" aria-label="Sections" ref={(el) => editorEngine.registerSingle('heroNav', el)}>
      <div className="hnav__container">

        {/* Left: Branding — clapperboard + SF Pro name */}
        <div className="hnav__branding">
          <span className="hnav__logo" aria-hidden="true">
            {/* Clapperboard icon in Deep Teal Blue */}
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
              <rect x="2" y="6" width="20" height="14" rx="2" fill="rgba(28,84,109,0.2)" stroke="#1C546D" strokeWidth="1.5"/>
              <path d="M2 10h20" stroke="rgba(28,84,109,0.6)" strokeWidth="1.2"/>
              <path d="M6 6 L8.5 2" stroke="#1C546D" strokeWidth="1.5" strokeLinecap="round"/>
              <path d="M11.5 6 L14 2" stroke="#1C546D" strokeWidth="1.5" strokeLinecap="round"/>
              <path d="M17 6 L19.5 2" stroke="#1C546D" strokeWidth="1.5" strokeLinecap="round"/>
              <path d="M9.5 14.5v-2.5l4 2.5-4 2.5v-2.5z" fill="#1C546D"/>
            </svg>
          </span>
          <span className="hnav__brand-name">{editor.name || "Editor's Name"}</span>
        </div>

        {/* Vertical Divider */}
        <span className="hnav__divider" aria-hidden="true" />

        {/* Right: Nav items */}
        <ul className="hnav__items" role="menubar">
          {NAV_ITEMS.map((item, idx) => {
            const isActive = activeIndex === item.sectionIndex;
            return (
              <li key={`${item.label}-${idx}`} role="none">
                <a
                  className={`hnav__item-btn${isActive ? ' is-active' : ''}`}
                  href={`#${item.id}`}
                  role="menuitem"
                  aria-current={isActive ? 'true' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    (onNavigate || editorEngine.navigate)(item.id);
                  }}
                >
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>

        {/* Scroll progress indicator */}
        <div className="hnav__scrub" aria-hidden="true">
          <span className="hnav__scrub-fill" ref={scrubFillRef} />
        </div>
      </div>
    </nav>
  );
}
