import { useCallback, useEffect, useState } from 'react';
import HeroSection from './sections/HeroSection.jsx';
import SignatureCutsSection from './sections/SignatureCutsSection.jsx';
import ClipArchiveSection from './sections/ClipArchiveSection.jsx';
import EditorSection from './sections/EditorSection.jsx';
import SkillsSection from './sections/SkillsSection.jsx';
import ContactSection from './sections/ContactSection.jsx';
import EditorIsland from './components/player/EditorIsland.jsx';
import PixelIntroOverlay from './components/PixelIntroOverlay.jsx';
import { editorEngine } from './lib/editorEngine.js';

export default function App() {
  const [heroIntroReady, setHeroIntroReady] = useState(false);

  useEffect(() => editorEngine.start(), []);

  useEffect(() => {
    const fallback = setTimeout(() => setHeroIntroReady(true), 1800);
    return () => clearTimeout(fallback);
  }, []);

  const handleRevealStart = useCallback(() => {
    setHeroIntroReady(true);
  }, []);

  return (
    <>
      <PixelIntroOverlay onRevealStart={handleRevealStart} />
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
