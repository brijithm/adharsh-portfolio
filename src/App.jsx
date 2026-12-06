import { useEffect, useState } from 'react';
import HeroSection from './sections/HeroSection.jsx';
import SignatureCutsSection from './sections/SignatureCutsSection.jsx';
import ClipArchiveSection from './sections/ClipArchiveSection.jsx';
import EditorSection from './sections/EditorSection.jsx';
import SkillsSection from './sections/SkillsSection.jsx';
import ContactSection from './sections/ContactSection.jsx';
import EditorIsland from './components/player/EditorIsland.jsx';
import { editorEngine } from './lib/editorEngine.js';

export default function App() {
  const [heroIntroReady, setHeroIntroReady] = useState(false);
  const [fadeOverlay, setFadeOverlay] = useState('visible');

  useEffect(() => editorEngine.start(), []);

  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    let unmountTimer = 0;

    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setFadeOverlay('clearing');
        setHeroIntroReady(true);
        unmountTimer = setTimeout(() => setFadeOverlay('done'), 920);
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      clearTimeout(unmountTimer);
    };
  }, []);

  return (
    <>
      {fadeOverlay !== 'done' && (
        <div
          className={`fade-intro${fadeOverlay === 'clearing' ? ' is-clearing' : ''}`}
          aria-hidden="true"
        />
      )}
      <main>
        <HeroSection introReady={heroIntroReady} />
        <SignatureCutsSection />
        <ClipArchiveSection />
        <EditorSection />
        <SkillsSection />
        <ContactSection />
      </main>
      <EditorIsland />
    </>
  );
}
