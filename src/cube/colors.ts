export type TopColor = 'yellow' | 'white';

const C = {
  white: '#f6f6f2',
  yellow: '#ffd500',
  green: '#00b35f',
  blue: '#1f5fff',
  red: '#e8222b',
  orange: '#ff7a00',
};

export interface Scheme { U: string; R: string; F: string; D: string; L: string; B: string; mask: string }

/** Face letter -> colour. Yellow top = standard scheme held after z2 (green front). */
export function schemeColors(top: TopColor): Scheme {
  return top === 'white'
    ? { U: C.white, R: C.red, F: C.green, D: C.yellow, L: C.orange, B: C.blue, mask: '#7a7a7a' }
    : { U: C.yellow, R: C.orange, F: C.green, D: C.white, L: C.red, B: C.blue, mask: '#7a7a7a' };
}

export const COLOR_NAMES: Record<TopColor, Record<string, string>> = {
  white: { U: 'white', R: 'red', F: 'green', D: 'yellow', L: 'orange', B: 'blue' },
  yellow: { U: 'yellow', R: 'orange', F: 'green', D: 'white', L: 'red', B: 'blue' },
};
