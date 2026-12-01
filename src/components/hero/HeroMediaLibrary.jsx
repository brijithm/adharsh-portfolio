// HeroMediaLibrary — compact "Project Media" bin: exactly six client videos, 3 columns x 2 rows.
// A card reflects the performance: hover, lifted + cyan glow, carried (ghost), placed in the timeline
// (ghost), and a settle pulse when its file comes home. The visitor does not drive it; the
// autonomous cursor does.
import { useState } from 'react';
import { heroCuts } from '../../data/media.js';
import { fmt } from '../../lib/time.js';
import { getHeroVideoSource } from './heroVideoSource.js';
import { useHeroWorkspace } from './heroWorkspaceStore.js';

const TABS = ['All', 'Video', 'Audio', 'Image'];

export default function HeroMediaLibrary() {
  const hover = useHeroWorkspace((s) => s.hoverCardIndex);
  const active = useHeroWorkspace((s) => s.activeMediaCardIndex);
  const dragged = useHeroWorkspace((s) => s.draggedClipIndex);
  const returning = useHeroWorkspace((s) => s.returningCuts);
  const flying = useHeroWorkspace((s) => s.flyingCuts);
  const timeline = useHeroWorkspace((s) => s.timeline);
  const [activeTab, setActiveTab] = useState('All');

  const placed = (idx) =>
    timeline.some((c) => c.cutIndex === idx && c.mode !== 'leaving') || flying.includes(idx);

  return (
    <div className="hpml" id="hpml-panel">
      <div className="hpml__header">
        <div className="hpml__title-box">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.6">
            <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
          </svg>
          <span className="hpml__heading">Project Media</span>
          <svg viewBox="0 0 24 24" width="11" height="11" fill="rgba(255,255,255,0.5)"><path d="M7 10l5 5 5-5z" /></svg>
        </div>
        <div className="hpml__toolbar">
          <div className="hpml__tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t} type="button" role="tab" aria-selected={activeTab === t}
                className={`hpml__tab ${activeTab === t ? 'is-active' : ''}`} onClick={() => setActiveTab(t)}>
                {t}
              </button>
            ))}
          </div>
          <div className="hpml__view-toggles" aria-hidden="true">
            <span className="hpml__view-btn is-active">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M4 8h4V4H4v4zm6 12h4v-4h-4v4zm-6 0h4v-4H4v4zm0-6h4v-4H4v4zm6 0h4v-4h-4v4zm6-10v4h4V4h-4zm-6 4h4V4h-4v4zm6 6h4v-4h-4v4zm0 6h4v-4h-4v4z" /></svg>
            </span>
            <span className="hpml__view-btn">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zm0-10v2h14V7H7z" /></svg>
            </span>
          </div>
        </div>
      </div>

      <div className="hpml__grid">
        {heroCuts.slice(0, 6).map((cut, idx) => {
          const cls = [
            'hpml__card',
            hover === idx && 'is-hover',
            active === idx && 'is-selected',
            dragged === idx && 'is-dragged',
            placed(idx) && 'is-placed',
            returning.includes(idx) && 'is-returning',
          ].filter(Boolean).join(' ');
          return (
            <div key={cut.id} id={`hpml-card-${idx}`} className={cls} aria-label={cut.filename || cut.title}>
              <div className="hpml__thumb-wrap">
                <img src={getHeroVideoSource(cut).thumbnail} alt="" className="hpml__thumb-image" />
                <span className="hpml__camera-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#ffffff" strokeWidth="1.6">
                    <rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 5v14M17 5v14M3 10h4M3 14h4M17 10h4M17 14h4" />
                  </svg>
                </span>
              </div>
              <div className="hpml__card-details">
                <span className="hpml__card-filename">{cut.filename || cut.title}</span>
                <span className="hpml__duration-badge">{fmt(cut.duration)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}