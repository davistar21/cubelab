import { ALL_ROTATIONS, SOLVED, applyAlg, type Face } from './engine.ts';

export type ColorName = 'white' | 'yellow' | 'green' | 'blue' | 'red' | 'orange';
export const COLOR_LIST: ColorName[] = ['white', 'yellow', 'red', 'orange', 'blue', 'green'];

export const HEX: Record<ColorName, string> = {
  white: '#f6f6f2',
  yellow: '#ffd500',
  green: '#00b35f',
  blue: '#1f5fff',
  red: '#e8222b',
  orange: '#ff7a00',
};

// Standard colour scheme (white opposite yellow, green opposite blue, red opposite orange),
// in the WCA reference hold: white up, green front, red right.
const STANDARD: Record<Face, ColorName> = { U: 'white', F: 'green', R: 'red', D: 'yellow', L: 'orange', B: 'blue' };
const OPPOSITE: Record<ColorName, ColorName> = { white: 'yellow', yellow: 'white', green: 'blue', blue: 'green', red: 'orange', orange: 'red' };

export interface Scheme {
  U: string; R: string; F: string; D: string; L: string; B: string;
  mask: string;
  names: Record<Face, ColorName>;
  key: string;
}

const cache = new Map<string, Scheme>();

/** Colours of each face when the cube is held with `up` on top and `front` facing you. */
export function schemeFor(up: ColorName, front: ColorName): Scheme {
  const key = `${up}-${front}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let names: Record<Face, ColorName> = { ...STANDARD };
  for (const r of ALL_ROTATIONS) {
    const s = applyAlg(SOLVED, r);
    const at = (i: number) => STANDARD[s[i] as Face];
    if (at(4) === up && at(22) === front) {
      names = { U: at(4), R: at(13), F: at(22), D: at(31), L: at(40), B: at(49) };
      break;
    }
  }
  const scheme: Scheme = {
    U: HEX[names.U], R: HEX[names.R], F: HEX[names.F], D: HEX[names.D], L: HEX[names.L], B: HEX[names.B],
    mask: '#7a7a7a', names, key,
  };
  cache.set(key, scheme);
  return scheme;
}

/** Colours that can be in front for a given up colour (anything except up and its opposite). */
export const frontsFor = (up: ColorName) => COLOR_LIST.filter((c) => c !== up && c !== OPPOSITE[up]);

export const holdText = (s: Scheme) => `${cap(s.names.U)} on top, ${s.names.F} in front`;
export const cap = (w: string) => w[0].toUpperCase() + w.slice(1);
