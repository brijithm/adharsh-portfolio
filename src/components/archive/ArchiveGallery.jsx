import ArchiveVideo from './ArchiveVideo.jsx';

// Glass chamber holding the 16:9 row and the 9:16 row.
export default function ArchiveGallery({ landscape, portrait, onSelect }) {
  return (
    <div className="arc__chamber">
      <div className="arc__row arc__row--land" aria-label="16:9 videos">
        {landscape.map((it) => (
          <ArchiveVideo key={it.id} item={it} onSelect={onSelect} />
        ))}
      </div>
      <div className="arc__row arc__row--port" aria-label="9:16 videos">
        {portrait.map((it) => (
          <ArchiveVideo key={it.id} item={it} onSelect={onSelect} />
        ))}
      </div>
    </div>
  );
}
