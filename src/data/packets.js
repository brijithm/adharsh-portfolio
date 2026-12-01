// Storage config for the editing-island navbar. PROTOTYPE DATA: edit freely.
// One folder (holding one media file) per page, in page order. The folder headline is the section label.
// `color` tints the folder AND its timeline container; `kind` picks the container artwork.
import { SECTIONS } from './sections.js';

export const STORAGE = [
  { sectionId: 'hero',           color: '#1C546D', kind: 'video' },
  { sectionId: 'signature-cuts', color: '#257193', kind: 'audio' },
  { sectionId: 'clip-archive',   color: '#164357', kind: 'audio' },
  { sectionId: 'the-editor',     color: '#2a6a88', kind: 'audio' },
  { sectionId: 'skills',         color: '#1C546D', kind: 'audio' },
  { sectionId: 'contact',        color: '#257193', kind: 'audio' },
];

export const EDITOR_CONFIG = {
  heroRunwayVh: 0,      // zero still swipe in hero page — direct seamless scroll to signature page
  probe: 0.4,           // reading line (viewport fraction): a page's file is picked when its page reaches it
  hysteresisPx: 28,     // scrolling back must pass a page start by this much before its file returns
  morphStartVh: 0.45,   // the hero navbar starts turning into the island this far (viewport heights) BEFORE the hero unpins
  morphSpanVh: 0.8,     // ...and finishes after this much scrolling
  insertMs: 3200,       // deliberate motion: pickup (500ms), travel (1100ms), drop (500ms), glide to Play & press (1100ms)
  stackMs: 1600,        // Contact stacking sequence
  stackStagger: 0.22,
  autoPxPerSec: 240,    // island Play: auto-scroll speed at 1x
  siteSeconds: 45,      // website duration shown on the island (00:00 .. this)
  contactId: 'contact',
  minContainerPct: 6.5, // a short page still gets a container at least this wide (percent of the timeline)
};

// Contact: the files that were never dragged out line up as a tidy row inside the FREE part of the timeline
// (right of the last placed container). They never overlap each other or a placed container.
export const STACK_CARD = { w: 260, pad: 1, gap: 2 };

export const CLIP_SEQUENCE = [];
STORAGE.forEach((entry) => {
  const sectionIndex = SECTIONS.findIndex((s) => s.id === entry.sectionId);
  if (sectionIndex < 0) { console.warn(`[packets] unknown sectionId "${entry.sectionId}" (ignored)`); return; }
  CLIP_SEQUENCE.push({ ...entry, sectionIndex, indexInSection: 0, countInSection: 1 });
});
CLIP_SEQUENCE.sort((a, b) => a.sectionIndex - b.sectionIndex);
CLIP_SEQUENCE.forEach((c, i) => {
  const n = String(i + 1).padStart(2, '0');
  Object.assign(c, { order: i, id: `CLIP_${n}`, packetId: `PACKET_${n}`, folderId: `FOLDER_${n}`, label: SECTIONS[c.sectionIndex].label });
});
export const CLIP_BY_ID = Object.fromEntries(CLIP_SEQUENCE.map((c) => [c.id, c]));