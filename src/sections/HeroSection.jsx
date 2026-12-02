import { memo, useRef } from 'react';
import HeroSegmentedNavbar from '../components/hero/HeroSegmentedNavbar.jsx';
import HeroVideoPreview from '../components/hero/HeroVideoPreview.jsx';
import HeroTimelineEditor from '../components/hero/HeroTimelineEditor.jsx';
import HeroMediaLibrary from '../components/hero/HeroMediaLibrary.jsx';
import HeroEditorInfo from '../components/hero/HeroEditorInfo.jsx';
import HeroAutonomousCursor from '../components/hero/HeroAutonomousCursor.jsx';
import WebsiteProgress from '../components/hero/WebsiteProgress.jsx';
import { EDITOR_CONFIG } from '../data/packets.js';
import { editorEngine } from '../lib/editorEngine.js';
import '../styles/hero.css';

const NavBar = memo(function NavBar() {
  return <HeroSegmentedNavbar onNavigate={editorEngine.navigate} />;
});

// Layout follows the reference: the big monitor and the timeline/identity stack share the top row;
// the media bin and the opening card share the bottom row (the opening card reaches under the monitor).
export default function HeroSection({ introReady = true }) {
  const workspaceRef = useRef(null);

  return (
    <div className="hero-runway" style={{ height: `${100 + EDITOR_CONFIG.heroRunwayVh}vh` }}>
      <section id="hero" className={`hero${introReady ? ' is-revealed' : ' is-entering'}`}>
        <div className="hero__navbar-wrap">
          <NavBar />
        </div>

        <div className="hero__workspace" ref={workspaceRef}>
          <div className="hero__cell hero__cell--preview"><HeroVideoPreview /></div>

          <div className="hero__cell hero__cell--side">
            <div className="hero__side-stack">
              <HeroTimelineEditor />
              <HeroEditorInfo part="identity" introReady={introReady} />
            </div>
          </div>

          <div className="hero__cell hero__cell--media"><HeroMediaLibrary /></div>
          <div className="hero__cell hero__cell--opening"><HeroEditorInfo part="opening" introReady={introReady} /></div>

          <HeroAutonomousCursor containerRef={workspaceRef} />
        </div>

        <WebsiteProgress />
      </section>
    </div>
  );
}