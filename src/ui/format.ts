import type { Solve } from '../store';

export function formatTime(ms: number | null | undefined, digits = 2): string {
  if (ms == null || !isFinite(ms)) return 'DNF';
  const s = ms / 1000;
  if (s < 60) return s.toFixed(digits);
  const m = Math.floor(s / 60);
  const rest = (s - m * 60).toFixed(digits).padStart(digits + 3, '0');
  return `${m}:${rest}`;
}

/** effective time (Infinity for DNF) */
export const effective = (s: Solve) => (s.penalty === -1 ? Infinity : s.time + (s.penalty === 2 ? 2000 : 0));

/** WCA-style average of n: drop best & worst 5% (at least 1 each); more than that many DNFs = DNF */
export function averageOf(solves: Solve[], n: number): number | null {
  if (solves.length < n) return null;
  const times = solves.slice(0, n).map(effective).sort((a, b) => a - b);
  const trim = Math.max(1, Math.ceil(n * 0.05));
  const mid = times.slice(trim, n - trim);
  if (mid.some((t) => !isFinite(t))) return Infinity;
  return mid.reduce((a, b) => a + b, 0) / mid.length;
}

export function meanOf(times: number[]): number | null {
  if (!times.length) return null;
  return times.reduce((a, b) => a + b, 0) / times.length;
}
