// Central state model for the hero timeline + editing-island navbar.
// Plain subscribable store (no new dependency). Components read it with useEditorState(selector);
// selectors must return primitives or stable references.
import { useSyncExternalStore } from 'react';
import { CLIP_SEQUENCE } from '../data/packets.js';

export const initialState = {
  // scroll / navigation
  section: 'hero',
  activeNavIndex: 0,
  direction: 'down',
  scrollProgress: 0,        // 0..1 over the whole page (website duration)
  playhead: 0,              // 0..1 island playhead (reading line over the whole page)
  navPlayhead: 0,           // 0..1 hero navbar playhead
  navMode: 'scroll',        // 'scroll' | 'direct' (a navigation click is in progress)
  dockVisible: false,       // the island has fully formed (morph finished)
  morph: 0,                 // 0..1 scroll-scrubbed: hero navbar -> island
  slotGeom: [],             // [{ left, width }] in % per clip: each container is as long as its page
  // hero timeline
  heroProgress: 0,
  heroTime: 0,
  heroCutIndex: 0,
  heroPlaying: false,
  heroSpeed: 1,
  // folders / timeline
  activePacketId: null,
  activeFolderId: null,
  activeClipId: null,       // file being moved, else the last one placed
  clips: Object.fromEntries(CLIP_SEQUENCE.map((c) => [c.id, 'stored'])), // stored | flying | placed | stacking | stacked
  timelineOrder: [],        // clips occupying timeline slots, in order (a clip in flight keeps its slot)
  stacked: false,
  animating: false,
  // island playback (auto-scroll)
  playing: false,
  speed: 1,
};

let state = initialState;
const listeners = new Set();

export const editorStore = {
  get: () => state,
  set(patch) {
    let changed = false;
    for (const k in patch) {
      if (!Object.is(state[k], patch[k])) { changed = true; break; }
    }
    if (!changed) return;
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  reset() {
    state = initialState;
    listeners.forEach((l) => l());
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

export function useEditorState(selector) {
  return useSyncExternalStore(editorStore.subscribe, () => selector(state));
}