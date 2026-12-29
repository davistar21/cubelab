export function formatTime(ms: number | null | undefined, digits = 2): string {
  if (ms == null || !isFinite(ms)) return '–';
  const s = ms / 1000;
  if (s < 60) return s.toFixed(digits);
  const m = Math.floor(s / 60);
  const rest = (s - m * 60).toFixed(digits).padStart(digits + 3, '0');
  return `${m}:${rest}`;
}

/** Average of the first n times without the fastest and slowest 5% (at least one each). */
export function averageOf(times: number[], n: number): number | null {
  if (times.length < n) return null;
  const sorted = times.slice(0, n).sort((a, b) => a - b);
  const trim = Math.max(1, Math.ceil(n * 0.05));
  return meanOf(sorted.slice(trim, n - trim));
}

export function meanOf(times: number[]): number | null {
  if (!times.length) return null;
  return times.reduce((a, b) => a + b, 0) / times.length;
}
