import { useState, useEffect } from 'react';

const STORAGE_KEY = 'portfolio_archive_stats';
const listeners = new Set();

function notifyListeners() {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore listener error
    }
  });
}

// Generate realistic seeded initial views and likes for an asset ID
function getSeedStats(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  const positive = Math.abs(hash);
  const views = 1400 + (positive % 14200);
  const likes = 65 + Math.floor((positive % 820) * 0.85);
  return { views, likes, isLiked: false };
}

function loadAllStats() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveAllStats(data) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // LocalStorage write failed or blocked
  }
}

export function getArchiveStats(id) {
  if (!id) return { views: 0, likes: 0, isLiked: false };
  const all = loadAllStats();
  if (all[id]) {
    return all[id];
  }
  const seed = getSeedStats(id);
  all[id] = seed;
  saveAllStats(all);
  return seed;
}

export function recordArchiveView(id) {
  if (!id) return;
  const all = loadAllStats();
  const current = all[id] || getSeedStats(id);
  all[id] = {
    ...current,
    views: current.views + 1,
  };
  saveAllStats(all);
  notifyListeners();
  return all[id];
}

export function toggleArchiveLike(id) {
  if (!id) return;
  const all = loadAllStats();
  const current = all[id] || getSeedStats(id);
  const nextIsLiked = !current.isLiked;
  const nextLikes = nextIsLiked ? current.likes + 1 : Math.max(0, current.likes - 1);
  all[id] = {
    ...current,
    likes: nextLikes,
    isLiked: nextIsLiked,
  };
  saveAllStats(all);
  notifyListeners();
  return all[id];
}

export function useArchiveStats(id) {
  const [stats, setStats] = useState(() => getArchiveStats(id));

  useEffect(() => {
    setStats(getArchiveStats(id));
    const update = () => setStats(getArchiveStats(id));
    listeners.add(update);
    return () => listeners.delete(update);
  }, [id]);

  return stats;
}
