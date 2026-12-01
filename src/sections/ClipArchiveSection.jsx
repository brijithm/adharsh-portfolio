import { useState } from 'react';
import SectionHeading from '../components/SectionHeading.jsx';
import ArchiveGallery from '../components/archive/ArchiveGallery.jsx';
import VideoModal from '../components/VideoModal.jsx';
import { archiveLandscape, archivePortrait } from '../data/media.js';
import { useArchiveStats, recordArchiveView, toggleArchiveLike } from '../lib/archiveStore.js';
import '../styles/archive.css';

export default function ClipArchiveSection() {
  const [activeItem, setActiveItem] = useState(null);
  const activeStats = useArchiveStats(activeItem?.id);

  const handleSelect = (item) => {
    recordArchiveView(item.id);
    setActiveItem(item);
  };

  return (
    <section id="clip-archive" className="section arc">
      <SectionHeading id="clip-archive" />
      <ArchiveGallery
        landscape={archiveLandscape}
        portrait={archivePortrait}
        onSelect={handleSelect}
      />
      <VideoModal
        item={activeItem}
        onClose={() => setActiveItem(null)}
        views={activeStats.views}
        likes={activeStats.likes}
        isLiked={activeStats.isLiked}
        onToggleLike={() => toggleArchiveLike(activeItem?.id)}
      />
    </section>
  );
}
