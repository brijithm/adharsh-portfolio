export const fmt = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export const totalDuration = (items) => items.reduce((a, i) => a + i.duration, 0);

// Rotate an array (used to offset the portrait lanes)
export const rotate = (arr, n) => arr.map((_, i) => arr[(i + n) % arr.length]);
