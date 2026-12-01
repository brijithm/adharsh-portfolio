import MediaSlot from '../MediaSlot.jsx';
import { rotate } from '../../lib/time.js';

// Three 9:16 lanes (will scroll bottom → top, each independently).
export default function PortraitVideoTrack({ items, lanes = 3, onSelect }) {
  return (
    <div className="ptrack" aria-label="9:16 signature cuts">
      {Array.from({ length: lanes }, (_, lane) => {
        const seq = rotate(items, lane);
        const loop = [...seq, ...seq];
        return (
          <div className="ptrack__lane" key={lane}>
            <div className="ptrack__inner">
              {loop.map((it, i) => (
                <MediaSlot
                  key={`${it.id}-${i}`}
                  item={it}
                  onClick={() => onSelect?.(it)}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
