import { useEffect, useRef, useState } from 'react';
import MediaSlot from '../MediaSlot.jsx';

// Shows the active hero cut and cross-fades from the previous one, so cuts never pop in.
// The small selector plays a single cut on its own (the Play button plays the whole sequence).
//
// OPTIMIZATION: layer pruning is driven by `animationend` / `transitionend` rather than
// a fixed setTimeout. This prevents stale cleanup from firing if a new cut arrives during
// the transition window (which happens during rapid scroll through the hero).
export default function HeroCutStack({ cuts, index, onSelect }) {
  // `layers` = [prevIndex, currentIndex] while fading, [currentIndex] once settled.
  const [layers, setLayers] = useState([index]);
  const prevIndexRef = useRef(index);

  useEffect(() => {
    if (prevIndexRef.current === index) return;
    prevIndexRef.current = index;
    // Add the new layer. The outgoing layer will remove itself via its transitionend listener.
    setLayers((l) => {
      const last = l[l.length - 1];
      return last === index ? l : [last, index];
    });
  }, [index]);

  const handleOutEnd = (outIndex) => {
    // Only prune if this is still the outgoing layer (guard against rapid re-entries)
    setLayers((l) => (l.length > 1 && l[0] === outIndex ? l.slice(1) : l));
  };

  return (
    <div className="hcuts">
      {layers.map((i) => (
        <div
          key={i}
          className={`hcut ${i === index ? 'is-in' : 'is-out'}`}
          onTransitionEnd={i !== index ? () => handleOutEnd(i) : undefined}
        >
          <MediaSlot item={cuts[i]} />
        </div>
      ))}
      <div className="hcuts__sel" role="group" aria-label="Hero cuts">
        {cuts.map((c, i) => (
          <button
            key={c.id}
            type="button"
            className="hcuts__btn"
            aria-label={`Play ${c.title}`}
            aria-current={i === index ? 'true' : undefined}
            onClick={() => onSelect?.(i)}
          >
            {String(i + 1).padStart(2, '0')}
          </button>
        ))}
      </div>
    </div>
  );
}
