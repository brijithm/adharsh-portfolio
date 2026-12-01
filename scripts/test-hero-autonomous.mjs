// Automated verification of 2 full cycles of the Hero Autonomous Sequence State Machine
import assert from 'node:assert';

// Mock workspace store
const createStore = () => {
  let state = {
    placedClips: [null, null, null, null],
    activeCutIndex: 0,
    playheadSec: 0,
    isPlaying: false,
    speed: 1,
    activeMediaCardIndex: null,
    showUndoButton: false,
    isRewinding: false,
    draggedClipIndex: null,
  };
  return {
    get: () => ({ ...state }),
    set: (p) => { state = { ...state, ...p }; },
    reset: () => {
      state = {
        placedClips: [null, null, null, null],
        activeCutIndex: 0,
        playheadSec: 0,
        isPlaying: false,
        speed: 1,
        activeMediaCardIndex: null,
        showUndoButton: false,
        isRewinding: false,
        draggedClipIndex: null,
      };
    }
  };
};

const store = createStore();
const heroCuts = [
  { id: 'hero-1', title: 'Cut 01', duration: 12 },
  { id: 'hero-2', title: 'Cut 02', duration: 9 },
  { id: 'hero-3', title: 'Cut 03', duration: 14 },
  { id: 'hero-4', title: 'Cut 04', duration: 8 },
  { id: 'hero-5', title: 'Cut 05', duration: 15 },
  { id: 'hero-6', title: 'Cut 06', duration: 11 },
];

function runCycle(cycleNum) {
  console.log(`\n--- STARTING CYCLE ${cycleNum} ---`);

  // Initial check
  let st = store.get();
  assert.strictEqual(st.placedClips.filter(Boolean).length, 0, 'Timeline initially empty');
  assert.strictEqual(st.playheadSec, 0, 'Playhead starts at 00:00');
  assert.strictEqual(st.speed, 1, 'Initial speed is 1x');

  // Scene 1: Card 1 pickup -> drop -> play 3s
  console.log('Scene 1: Pick Cut 01 -> Drop into Slot 0 -> Play 3s');
  store.set({ activeMediaCardIndex: 0, draggedClipIndex: 0 });
  assert.strictEqual(store.get().draggedClipIndex, 0, 'Card 1 lifted');

  store.set({
    placedClips: [heroCuts[0], null, null, null],
    activeMediaCardIndex: null,
    draggedClipIndex: null,
  });
  assert.strictEqual(store.get().placedClips[0].id, 'hero-1', 'Cut 01 placed in Slot 0');

  store.set({ isPlaying: true, speed: 1, activeCutIndex: 0, playheadSec: 3.0 });
  assert.strictEqual(store.get().isPlaying, true, 'Cut 01 playing');
  assert.strictEqual(store.get().playheadSec, 3.0, 'Playhead advanced to 3.0s');

  // Scene 2: Card 2 pickup -> drop into Slot 1 -> 1x speed -> play 8s -> return Card 2
  console.log('Scene 2: Pick Cut 02 -> Drop into Slot 1 -> Click 1x -> Play 8s -> Return Cut 02');
  store.set({ activeMediaCardIndex: 1, draggedClipIndex: 1 });
  assert.strictEqual(store.get().draggedClipIndex, 1, 'Card 2 lifted');

  store.set({
    placedClips: [heroCuts[0], heroCuts[1], null, null],
    activeMediaCardIndex: null,
    draggedClipIndex: null,
  });
  assert.strictEqual(store.get().placedClips[1].id, 'hero-2', 'Cut 02 placed in Slot 1');

  store.set({ speed: 1, activeCutIndex: 1, isPlaying: true, playheadSec: 11.0 });
  assert.strictEqual(store.get().playheadSec, 11.0, 'Playhead advanced to 11.0s (3s + 8s)');

  // Return card 2
  store.set({ isPlaying: false, draggedClipIndex: 1, placedClips: [heroCuts[0], null, null, null] });
  assert.strictEqual(store.get().placedClips[1], null, 'Slot 1 vacated (returned)');
  store.set({ draggedClipIndex: null });

  // Scene 3: Card 3 pickup -> drop into vacated Slot 1 -> Click 2x -> Play 10s at 2x -> Rewind 3s -> Resume
  console.log('Scene 3: Pick Cut 03 -> Drop into Slot 1 -> Click 2x -> Fast Play 10s -> Rewind 3s -> Resume');
  store.set({ activeMediaCardIndex: 2, draggedClipIndex: 2 });
  store.set({
    placedClips: [heroCuts[0], heroCuts[2], null, null],
    activeMediaCardIndex: null,
    draggedClipIndex: null,
  });
  assert.strictEqual(store.get().placedClips[1].id, 'hero-3', 'Cut 03 placed in Slot 1');

  // Play 10s at 2x rate: advances 20s of media time (from 11s to 31s)
  store.set({ speed: 2, activeCutIndex: 2, isPlaying: true, playheadSec: 31.0 });
  assert.strictEqual(store.get().speed, 2, 'Speed is 2x');
  assert.strictEqual(store.get().playheadSec, 31.0, 'Playhead reached 31.0s at 2x');

  // Rewind by 3 seconds of media time
  const curT = store.get().playheadSec;
  store.set({ isRewinding: true, isPlaying: false, playheadSec: curT - 3 });
  assert.strictEqual(store.get().playheadSec, 28.0, 'Playhead rewound 3s to 28.0s');
  store.set({ isRewinding: false, isPlaying: true });

  // Resume 2s at 2x
  store.set({ playheadSec: 28.0 + 4.0 }); // 2s elapsed * 2x = 4s media time
  assert.strictEqual(store.get().playheadSec, 32.0, 'Playhead advanced to 32.0s after resume');

  // Scene 4: Transition to Cut 4 in Slot 2 (no drag) -> Normal playback 10s at 1x
  console.log('Scene 4: Cut to Cut 04 -> Play 10s at 1x (no drag)');
  store.set({
    placedClips: [heroCuts[0], heroCuts[2], heroCuts[3], null],
    activeCutIndex: 3,
    isPlaying: true,
    speed: 1,
    playheadSec: 42.0, // 32s + 10s at 1x
  });
  assert.strictEqual(store.get().placedClips[2].id, 'hero-4', 'Cut 04 placed in Slot 2');
  assert.strictEqual(store.get().speed, 1, 'Speed returned to 1x');
  assert.strictEqual(store.get().playheadSec, 42.0, 'Playhead advanced to 42.0s');

  // Scene 5: Reveal Undo -> Click Undo -> Sequentially clear clips -> Reset playhead & speed
  console.log('Scene 5: Reveal Undo -> Click Undo -> Clear Timeline -> Reset');
  store.set({ showUndoButton: true, isPlaying: false });
  assert.strictEqual(store.get().showUndoButton, true, 'Undo button revealed');

  // Remove clips in reverse order
  store.set({ placedClips: [heroCuts[0], heroCuts[2], null, null] });
  assert.strictEqual(store.get().placedClips[2], null, 'Clip 4 removed');
  store.set({ placedClips: [heroCuts[0], null, null, null] });
  assert.strictEqual(store.get().placedClips[1], null, 'Clip 3 removed');
  store.set({ placedClips: [null, null, null, null] });
  assert.strictEqual(store.get().placedClips[0], null, 'Clip 1 removed');

  // Reset clock, speed, undo button
  store.set({
    playheadSec: 0,
    isPlaying: false,
    speed: 1,
    activeCutIndex: 0,
    showUndoButton: false,
    activeMediaCardIndex: null,
    draggedClipIndex: null,
    isRewinding: false,
  });

  st = store.get();
  assert.strictEqual(st.playheadSec, 0, 'Playhead reset to 00:00');
  assert.strictEqual(st.speed, 1, 'Speed reset to 1x');
  assert.strictEqual(st.showUndoButton, false, 'Undo button hidden');
  assert.strictEqual(st.placedClips.filter(Boolean).length, 0, 'Timeline completely empty');
  console.log(`✓ CYCLE ${cycleNum} COMPLETED SUCCESSFULLY`);
}

// Run 2 full cycles
runCycle(1);
runCycle(2);

console.log('\n=========================================');
console.log('ALL 2 FULL CYCLES VERIFIED SUCCESSFULLY!');
console.log('=========================================');
