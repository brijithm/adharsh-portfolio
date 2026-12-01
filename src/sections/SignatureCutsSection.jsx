import { useState } from 'react';
import SectionHeading from '../components/SectionHeading.jsx';
import SignatureDescription from '../components/signature/SignatureDescription.jsx';
import LandscapeVideoTrack from '../components/signature/LandscapeVideoTrack.jsx';
import PortraitVideoTrack from '../components/signature/PortraitVideoTrack.jsx';
import VideoModal from '../components/VideoModal.jsx';
import { signatureLandscape, signaturePortrait } from '../data/media.js';
import '../styles/signature.css';

export default function SignatureCutsSection() {
  const [activeItem, setActiveItem] = useState(null);

  return (
    <section id="signature-cuts" className="section sig">
      <div className="sig__header-row">
        <SectionHeading id="signature-cuts" />
        <div className="sig__tape-badge" aria-label="Tape Reel Timecode">
          <span className="sig__tape-dot" aria-hidden="true" />
          <span className="sig__tape-tc">TC 00:01:24:18</span>
          <span className="sig__tape-sep">•</span>
          <span className="sig__tape-reel">REEL A1</span>
        </div>
      </div>

      <div className="sig__layout">
        <SignatureDescription item={signatureLandscape[0]} />
        <div className="sig__tracks">
          <LandscapeVideoTrack items={signatureLandscape} onSelect={setActiveItem} />
          <PortraitVideoTrack items={signaturePortrait} onSelect={setActiveItem} />
        </div>
      </div>

      <VideoModal item={activeItem} onClose={() => setActiveItem(null)} />
    </section>
  );
}
