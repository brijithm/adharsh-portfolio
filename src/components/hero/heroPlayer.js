// heroPlayer — the ONE authoritative playback model for the Hero.
//
// It owns: which timeline clip is active, how far into that clip we are (clipTime), play/pause,
// speed and the stop point. The timeline needle, the timecode, the scrubber and the preview are all
// READERS of this state (through store.playhead / getClipTime()).
//
// There is exactly one clock. Each animation frame the choreography calls tick(dtMs):
//   - a real <video> plays natively; its currentTime IS clipTime (it is the authority while playing)
//   - until real footage is mapped, a simulated clip advances clipTime by dt * speed
// Both paths then publish  playhead = clip.start + clipTime.  No competing timers anywhere.
import { heroCuts } from '../../data/media.js';
import { getHeroVideoSource } from './heroVideoSource.js';

const STALL_FALLBACK_MS = 2500; // a real video that never becomes ready must not freeze the show

export function createHeroPlayer(store) {
  let video = null;
  let clip = null;          // active timeline clip { id, cutIndex, start, length }
  let clipTime = 0;         // seconds into the clip (= seconds of footage)
  let playing = false;
  let speed = 1;
  let stopAt = null;        // clip-relative seconds, or null = clip end
  let suspended = false;
  let stallMs = 0;
  const failedCuts = new Set();

  const sourceKind = () => (clip ? getHeroVideoSource(heroCuts[clip.cutIndex]).kind : 'dummy');
  const videoReady = () =>
    !!video && !!clip && sourceKind() === 'video' && !failedCuts.has(clip.cutIndex) &&
    video.dataset.cut === String(clip.cutIndex) && video.readyState >= 1;
  const videoExpected = () =>
    !!video && !!clip && sourceKind() === 'video' && !failedCuts.has(clip.cutIndex);

  const publish = () => {
    if (clip) store.playhead.sec = clip.start + clipTime;
  };

  const setPlaying = (v) => {
    playing = v;
    store.set({ isPlaying: v });
  };

  const onVideoMeta = () => {
    if (!clip || !video) return;
    try { video.currentTime = clipTime; } catch { /* ignore */ }
    video.playbackRate = speed;
  };
  const onVideoError = () => {
    if (clip) failedCuts.add(clip.cutIndex);
    console.warn('[hero] video failed to load; using the simulated clip for this cut');
  };

  const player = {
    attachVideo(el) {
      if (video === el) return () => {};
      if (video) { video.removeEventListener('loadedmetadata', onVideoMeta); video.removeEventListener('error', onVideoError); }
      video = el;
      if (video) { video.addEventListener('loadedmetadata', onVideoMeta); video.addEventListener('error', onVideoError); }
      return () => player.attachVideo(null);
    },

    // ---- state readers ----
    getClipTime: () => clipTime,
    getClip: () => clip,
    isPlaying: () => playing,
    getSpeed: () => speed,
    isVideoBacked: () => videoReady(),

    // ---- commands ----
    setClip(next, time = 0) {
      clip = next;
      clipTime = time;
      stopAt = null;
      stallMs = 0;
      if (playing) setPlaying(false);
      if (video) video.pause();
      if (clip) store.set({ activeCutIndex: clip.cutIndex });
      if (videoReady()) { try { video.currentTime = clipTime; } catch { /* ignore */ } }
      publish();
    },
    setSpeed(s) {
      speed = s;
      store.set({ speed: s });
      if (video) video.playbackRate = s;
    },
    setStopAt(t) { stopAt = t; },
    play() {
      if (!clip) return;
      const limit = Math.min(stopAt ?? Infinity, clip.length);
      if (clipTime >= limit - 1e-3) return;
      stallMs = 0;
      setPlaying(true);
    },
    pause() {
      if (playing) setPlaying(false);
      if (video) video.pause();
    },
    seekClip(t) {
      if (!clip) return;
      clipTime = Math.min(clip.length, Math.max(0, t));
      if (videoReady()) { try { video.currentTime = clipTime; } catch { /* ignore */ } }
      publish();
    },
    setSuspended(v) {
      if (suspended === v) return;
      suspended = v;
      if (v && video && !video.paused) video.pause();
    },

    // Moves the needle without a clip being "played" (e.g. the glide after a clip is removed).
    setPlayhead(sec) {
      store.playhead.sec = sec;
      const hit = [...store.get().timeline]
        .reverse()
        .find((c) => c.mode !== 'leaving' && sec >= c.start - 1e-6 && sec <= c.start + c.length + 1e-6);
      if (hit && hit.cutIndex !== store.get().activeCutIndex) store.set({ activeCutIndex: hit.cutIndex });
    },

    reset() {
      clip = null; clipTime = 0; stopAt = null; speed = 1; stallMs = 0;
      if (video) video.pause();
      setPlaying(false);
      store.set({ speed: 1 });
      store.playhead.sec = 0;
    },

    // ---- the single clock ----
    tick(dtMs) {
      if (!clip || suspended) return;
      if (playing) {
        if (videoExpected() && !videoReady()) {
          stallMs += dtMs;                       // waiting for the file: hold position
          if (stallMs > STALL_FALLBACK_MS) failedCuts.add(clip.cutIndex);
        } else if (videoReady()) {
          if (video.paused) { video.playbackRate = speed; video.play().catch(() => {}); }
          clipTime = video.currentTime;          // the video is the authority while it plays
        } else {
          clipTime += (dtMs / 1000) * speed;     // simulated clip: same maths, same clock
        }
        const limit = Math.min(stopAt ?? Infinity, clip.length);
        if (clipTime >= limit) {
          clipTime = limit;
          if (video) { video.pause(); if (videoReady()) { try { video.currentTime = limit; } catch { /* ignore */ } } }
          publish();                              // the needle lands exactly on the stop point first
          setPlaying(false);
        }
      }
      publish();
    },
  };
  return player;
}

// The Hero's single player instance (store-bound).
import { heroWorkspaceStore } from './heroWorkspaceStore.js';
export const heroPlayer = createHeroPlayer(heroWorkspaceStore);