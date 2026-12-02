import ArchiveVideo from './ArchiveVideo.jsx';
import { RevealBlock } from '../MotionText.jsx';

// Glass chamber holding the 16:9 row and the 9:16 row.
export default function ArchiveGallery({ landscape, portrait, onSelect }) {
  return (
    <RevealBlock variant="card" className="arc__chamber" delayMs={60}>
      <div className="arc__row arc__row--land" aria-label="16:9 videos">
        {landscape.map((it, idx) => (
          <ArchiveVideo key={it.id} item={it} onSelect={onSelect} delayMs={80 + idx * 75} />
        ))}
      </div>
      <div className="arc__row arc__row--port" aria-label="9:16 videos">
        {portrait.map((it, idx) => (
          <ArchiveVideo key={it.id} item={it} onSelect={onSelect} delayMs={160 + idx * 75} />
        ))}
      </div>
    </RevealBlock>
  );
}
