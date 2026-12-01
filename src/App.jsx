import { useEffect } from 'react';
import HeroSection from './sections/HeroSection.jsx';
import SignatureCutsSection from './sections/SignatureCutsSection.jsx';
import ClipArchiveSection from './sections/ClipArchiveSection.jsx';
import EditorSection from './sections/EditorSection.jsx';
import SkillsSection from './sections/SkillsSection.jsx';
import ContactSection from './sections/ContactSection.jsx';
import EditorIsland from './components/player/EditorIsland.jsx';
import { editorEngine } from './lib/editorEngine.js';

export default function App() {
  useEffect(() => editorEngine.start(), []);

  return (
    <>
      <main>
        <HeroSection />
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
