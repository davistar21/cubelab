import { useCallback, useEffect, useState } from 'react';

const PREFIX = 'cubelab:';

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function save<T>(key: string, value: T) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage unavailable: keep in memory only */
  }
}

/** useState that persists to localStorage. */
export function useStored<T>(key: string, fallback: T): [T, (v: T | ((p: T) => T)) => void] {
  const [val, setVal] = useState<T>(() => load(key, fallback));
  useEffect(() => save(key, val), [key, val]);
  const set = useCallback((v: T | ((p: T) => T)) => setVal(v as T), []);
  return [val, set];
}

// ---------- shared app types ----------
export type Theme = 'system' | 'light' | 'dark';
export type LearnStatus = 'new' | 'learning' | 'learned';

export interface Settings {
  theme: Theme;
  up: 'white' | 'yellow' | 'green' | 'blue' | 'red' | 'orange';
  front: 'white' | 'yellow' | 'green' | 'blue' | 'red' | 'orange';
  speed: number; // ms per quarter turn
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  up: 'white',
  front: 'red',
  speed: 160,
};

export interface Solve {
  id: number;
  time: number; // ms
  date: number;
}

export interface CaseStat {
  times: number[]; // last N times (ms)
  seen: number;
}

/** Algorithms for a case, user's own first. */
export function algsFor(c: { id: string; algs: string[] }, custom: Record<string, string[]>): string[] {
  const mine = custom[c.id] ?? [];
  return [...mine, ...c.algs.filter((a) => !mine.includes(a))];
}
