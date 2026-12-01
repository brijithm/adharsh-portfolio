import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { editorStore } from '../../lib/editorStore.js';
import { EDITOR_CONFIG } from '../../data/packets.js';
import { fmt } from '../../lib/time.js';

// Website-duration bar, pinned to the bottom of the window like a navbar: it stays put on every
// section no matter how far the page is scrolled. It is portalled to <body> so no ancestor (the sticky
// hero, overflow, transforms) can ever scroll it away or clip it.
// OPTIMIZATION: progress changes on every scroll pixel, so fill/head widths are written straight to the
// DOM via refs instead of re-rendering the component.
export default function WebsiteProgress() {
  const fillRef = useRef(null);
  const headRef = useRef(null);
  const ariaRef = useRef(null);
  const timeRef = useRef(null);

  useEffect(() => {
    let lastLabel = '';
    const update = () => {
      const { scrollProgress } = editorStore.get();
      const pct = `${scrollProgress * 100}%`;
      // the clock runs with the page: 00:00 at the top .. siteSeconds at the end
      const sec = Math.min(EDITOR_CONFIG.siteSeconds, Math.max(0, Math.round(scrollProgress * EDITOR_CONFIG.siteSeconds)));
      const label = fmt(sec);
      if (label !== lastLabel && timeRef.current) { lastLabel = label; timeRef.current.textContent = label; }
      if (fillRef.current) fillRef.current.style.width = pct;
      if (headRef.current) headRef.current.style.left = pct;
      if (ariaRef.current) {
        ariaRef.current.setAttribute('aria-valuenow', Math.round(scrollProgress * 100));
        ariaRef.current.setAttribute('aria-valuetext', label);
      }
    };
    update();                                  // paint the current position on mount
    return editorStore.subscribe(update);
  }, []);

  return createPortal(
    <div
      ref={ariaRef}
      className="wprog"
      role="progressbar"
      aria-label="Website progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
    >
      <span className="wprog__label wprog__label--time" ref={timeRef}>00:00</span>
      <div className="wprog__track">
        <span className="wprog__fill" ref={fillRef} />
        <span className="wprog__head" ref={headRef} />
      </div>
      <span className="wprog__label">END</span>
    </div>,
    document.body
  );
}