// heroWorkspaceStore — slow UI state (React) + a fast, non-React playhead.
//
//  * `state` changes only on events (clip placed, speed changed, button pressed ...). React components
//    subscribe through useHeroWorkspace(selector) and re-render only when their slice changes.
//  * `playhead.sec` is the sequence clock position. It changes every frame, is NEVER pushed through
//    React, and is read by DOM writers that subscribe with onFrame().
import { useSyncExternalStore } from 'react';

const initial = () => ({
  phase: 'INITIAL',          // current state of the editing performance (see heroSequence.js)

  // Timeline: [{ id, cutIndex, start, length, mode, entrance }]  mode: 'in' | 'lifted' | 'leaving'; entrance: null | 'cut'
  timeline: [],
  flyingCuts: [],            // cut indexes currently flying back to the media bin (undo)

  // Playback (mirrors the player; written by heroPlayer)
  activeCutIndex: 0,
  isPlaying: false,
  speed: 1,
  isRewinding: false,
  rewindLabel: '',
  cutFlash: 0,               // +1 per automatic cut (scene 04) to retrigger the cut transition

  // Media bin + timeline feedback
  hoverCardIndex: null,
  activeMediaCardIndex: null,  // cyan lift + glow
  draggedClipIndex: null,      // card being carried out of the bin
  returningCuts: [],           // cards that are receiving / just received their file back
  dropTarget: null,            // { start, length } while a file travels toward the timeline
  slotHot: false,              // the drop slot is highlighted (file is arriving)
  pressedControl: null,        // 'play' | 'rewind' | 'speed-1x' | 'speed-2x' | 'undo'
  showUndoButton: false,
});

let state = initial();
const listeners = new Set();
const frameListeners = new Set();
const playhead = { sec: 0 };

let clipSeq = 0;

export const heroWorkspaceStore = {
  get: () => state,
  set(patch) {
    let changed = false;
    for (const k in patch) {
      if (!Object.is(state[k], patch[k])) { changed = true; break; }
    }
    if (!changed) return;
    state = { ...state, ...patch };
    listeners.forEach((fn) => fn(state));
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  // ---- fast path --------------------------------------------------------------------------
  playhead,
  onFrame(fn) {
    frameListeners.add(fn);
    return () => frameListeners.delete(fn);
  },
  emitFrame() {
    frameListeners.forEach((fn) => fn());
  },

  // ---- timeline helpers ----------------------------------------------------------------------
  timelineEnd() {
    return state.timeline.reduce((m, c) => (c.mode === 'leaving' ? m : Math.max(m, c.start + c.length)), 0);
  },
  addClip({ cutIndex, start, length, entrance = null }) {
    const clip = { id: `c${++clipSeq}`, cutIndex, start, length, mode: 'in', entrance };
    heroWorkspaceStore.set({ timeline: [...state.timeline, clip] });
    return clip;
  },
  patchClip(id, patch) {
    heroWorkspaceStore.set({ timeline: state.timeline.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
  },
  removeClip(id) {
    heroWorkspaceStore.set({ timeline: state.timeline.filter((c) => c.id !== id) });
  },

  reset() {
    state = initial();
    playhead.sec = 0;
    listeners.forEach((fn) => fn(state));
    frameListeners.forEach((fn) => fn());
  },
};

// React hook — subscribe to one slice; selectors must return primitives or stable references.
export function useHeroWorkspace(selector = (s) => s) {
  return useSyncExternalStore(
    heroWorkspaceStore.subscribe,
    () => selector(heroWorkspaceStore.get()),
    () => selector(heroWorkspaceStore.get())
  );
}