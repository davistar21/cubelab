// Core 3x3 cube model.
// State = 54-char facelet string in URFDLB order (Kociemba convention).
// Each char is the face letter whose colour sits on that sticker.

export type Face = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';
export const FACES: Face[] = ['U', 'R', 'F', 'D', 'L', 'B'];
export const SOLVED = FACES.map((f) => f.repeat(9)).join('');

type V3 = [number, number, number];
export interface Sticker {
  pos: V3; // cubie position, each coord in {-1,0,1}
  normal: V3; // outward normal
}

// Map (face,row,col) -> 3D sticker. x = right, y = up, z = front.
function stickerOf(face: Face, r: number, c: number): Sticker {
  switch (face) {
    case 'U': return { pos: [c - 1, 1, r - 1], normal: [0, 1, 0] };
    case 'R': return { pos: [1, 1 - r, 1 - c], normal: [1, 0, 0] };
    case 'F': return { pos: [c - 1, 1 - r, 1], normal: [0, 0, 1] };
    case 'D': return { pos: [c - 1, -1, 1 - r], normal: [0, -1, 0] };
    case 'L': return { pos: [-1, 1 - r, c - 1], normal: [-1, 0, 0] };
    case 'B': return { pos: [1 - c, 1 - r, -1], normal: [0, 0, -1] };
  }
}

export const STICKERS: Sticker[] = [];
for (const f of FACES) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) STICKERS.push(stickerOf(f, r, c));

const key = (p: V3, n: V3) => `${p.join(',')}|${n.join(',')}`;
const INDEX = new Map<string, number>();
STICKERS.forEach((s, i) => INDEX.set(key(s.pos, s.normal), i));

// Rotate a vector a quarter turn about an axis. dir=+1 is counter-clockwise looking from +axis.
function rot(v: V3, axis: 0 | 1 | 2, dir: 1 | -1): V3 {
  const [x, y, z] = v;
  if (axis === 0) return dir === 1 ? [x, -z, y] : [x, z, -y];
  if (axis === 1) return dir === 1 ? [z, y, -x] : [-z, y, x];
  return dir === 1 ? [-y, x, z] : [y, -x, z];
}

export interface MoveDef {
  axis: 0 | 1 | 2;
  layers: number[]; // coordinate values along axis that turn
  dir: 1 | -1; // direction of a single clockwise quarter (in axis terms)
}

// Base moves (clockwise quarter). Wide lower-case variants handled in table.
export const MOVE_DEFS: Record<string, MoveDef> = {
  U: { axis: 1, layers: [1], dir: -1 },
  D: { axis: 1, layers: [-1], dir: 1 },
  R: { axis: 0, layers: [1], dir: -1 },
  L: { axis: 0, layers: [-1], dir: 1 },
  F: { axis: 2, layers: [1], dir: -1 },
  B: { axis: 2, layers: [-1], dir: 1 },
  M: { axis: 0, layers: [0], dir: 1 },
  E: { axis: 1, layers: [0], dir: 1 },
  S: { axis: 2, layers: [0], dir: -1 },
  u: { axis: 1, layers: [1, 0], dir: -1 },
  d: { axis: 1, layers: [-1, 0], dir: 1 },
  r: { axis: 0, layers: [1, 0], dir: -1 },
  l: { axis: 0, layers: [-1, 0], dir: 1 },
  f: { axis: 2, layers: [1, 0], dir: -1 },
  b: { axis: 2, layers: [-1, 0], dir: 1 },
  x: { axis: 0, layers: [-1, 0, 1], dir: -1 },
  y: { axis: 1, layers: [-1, 0, 1], dir: -1 },
  z: { axis: 2, layers: [-1, 0, 1], dir: -1 },
};

export interface Move {
  base: string; // key of MOVE_DEFS
  amount: 1 | 2 | -1; // quarter turns clockwise (-1 = prime)
}

// Permutation for a clockwise quarter of each base move: next[dest] = cur[perm[dest]]
const PERMS: Record<string, number[]> = {};
for (const [name, def] of Object.entries(MOVE_DEFS)) {
  const perm = new Array<number>(54);
  STICKERS.forEach((s, src) => {
    if (!def.layers.includes(s.pos[def.axis])) {
      perm[src] = src;
      return;
    }
    const dest = INDEX.get(key(rot(s.pos, def.axis, def.dir), rot(s.normal, def.axis, def.dir)))!;
    perm[dest] = src;
  });
  PERMS[name] = perm;
}

export function applyMove(state: string, m: Move): string {
  const perm = PERMS[m.base];
  const n = m.amount === 2 ? 2 : m.amount === 1 ? 1 : 3;
  let s = state;
  for (let k = 0; k < n; k++) {
    let out = '';
    for (let i = 0; i < 54; i++) out += s[perm[i]];
    s = out;
  }
  return s;
}

export function applyMoves(state: string, moves: Move[]): string {
  return moves.reduce(applyMove, state);
}

export function applyAlg(state: string, alg: string): string {
  return applyMoves(state, parseAlg(alg));
}

// ---------- notation ----------
const TOKEN = /([URFDLBMESurfdlbxyz])(w?)(\d*)('?)/g;

export function parseAlg(alg: string): Move[] {
  const out: Move[] = [];
  const cleaned = alg.replace(/[()\[\]]/g, ' ').replace(/’/g, "'").replace(/X/g, 'x').replace(/Y/g, 'y').replace(/Z/g, 'z');
  for (const m of cleaned.matchAll(TOKEN)) {
    let [, letter, w, num, prime] = m;
    let base = letter;
    if (w && 'URFDLB'.includes(letter)) base = letter.toLowerCase();
    const count = num ? parseInt(num, 10) % 4 : 1;
    if (count === 0) continue;
    let amt = prime ? (4 - count) % 4 : count;
    out.push({ base, amount: amt === 3 ? -1 : (amt as 1 | 2) });
  }
  return out;
}

export function moveToString(m: Move): string {
  const b = m.base;
  return b + // wide moves stay lowercase (u, d, r…), like ruwix writes them
    (m.amount === 2 ? '2' : m.amount === -1 ? "'" : '');
}

export function algToString(moves: Move[]): string {
  return moves.map(moveToString).join(' ');
}

export function invertMoves(moves: Move[]): Move[] {
  return moves
    .slice()
    .reverse()
    .map((m) => ({ base: m.base, amount: m.amount === 2 ? 2 : (m.amount === 1 ? -1 : 1) as 1 | -1 }));
}

export function invertAlg(alg: string): string {
  return algToString(invertMoves(parseAlg(alg)));
}

// Merge consecutive moves on the same base (R R -> R2, R R' -> nothing).
export function simplify(moves: Move[]): Move[] {
  const out: Move[] = [];
  for (const m of moves) {
    const last = out[out.length - 1];
    if (last && last.base === m.base) {
      const q = (((last.amount === -1 ? 3 : last.amount) + (m.amount === -1 ? 3 : m.amount)) % 4) as 0 | 1 | 2 | 3;
      out.pop();
      if (q) out.push({ base: m.base, amount: q === 3 ? -1 : q });
    } else out.push(m);
  }
  return out;
}

export function countMoves(moves: Move[]): number {
  return moves.filter((m) => !'xyz'.includes(m.base)).length;
}

// ---------- orientation helpers ----------
const ROTATIONS: string[] = (() => {
  const list: string[] = [];
  for (const a of ['', 'x', 'x2', "x'", 'z', "z'"]) for (const b of ['', 'y', 'y2', "y'"]) list.push(`${a} ${b}`.trim());
  return list;
})();
export const ALL_ROTATIONS = ROTATIONS;

/** Rotate the whole cube so centres are back home (U on top, F in front). */
export function normalizeOrientation(state: string): string {
  if (state[4] === 'U' && state[22] === 'F') return state;
  for (const r of ROTATIONS) {
    const s = applyAlg(state, r);
    if (s[4] === 'U' && s[22] === 'F') return s;
  }
  return state;
}

/**
 * Moves that set up the case `alg` solves, seen from the hold you START the algorithm in
 * (white on top, front in front). Algorithms with d/u/x/y can end with the cube turned, so
 * the inverse has to begin from that turned hold; otherwise the case comes out rotated.
 */
export function caseSetup(alg: string): string {
  const end = applyAlg(SOLVED, alg);
  const turn = ROTATIONS.find((r) => { const s = applyAlg(SOLVED, r); return s[4] === end[4] && s[22] === end[22]; }) ?? '';
  return `${turn} ${invertAlg(alg)}`;
}

export function isSolved(state: string): boolean {
  for (let f = 0; f < 6; f++) {
    const c = state[f * 9];
    for (let i = 1; i < 9; i++) if (state[f * 9 + i] !== c) return false;
  }
  return true;
}

// ---------- piece-tracking ("which sticker came from where") ----------
// Track identity of each sticker: use 54 distinct chars so we can follow pieces.
const IDS = Array.from({ length: 54 }, (_, i) => String.fromCharCode(48 + i)).join('');
export function trackAlg(alg: string): number[] {
  // returns for each position the home index of the sticker now there
  const s = applyAlg(IDS, alg);
  return [...s].map((ch) => ch.charCodeAt(0) - 48);
}
export function trackMoves(moves: Move[], start?: number[]): number[] {
  const init = start ? start.map((i) => String.fromCharCode(48 + i)).join('') : IDS;
  const s = applyMoves(init, moves);
  return [...s].map((ch) => ch.charCodeAt(0) - 48);
}

/** Normalize a tracked state so centres are home. */
export function normalizeTracked(t: number[]): number[] {
  const asStr = t.map((i) => String.fromCharCode(48 + i)).join('');
  for (const r of ROTATIONS) {
    const s = applyAlg(asStr, r);
    if (s.charCodeAt(4) - 48 === 4 && s.charCodeAt(22) - 48 === 22) return [...s].map((c) => c.charCodeAt(0) - 48);
  }
  return t;
}

export function trackedToFacelets(t: number[]): string {
  return t.map((h) => FACES[Math.floor(h / 9)]).join('');
}

// ---------- random-ish scramble moves ----------
export function randomMoveScramble(length = 22): string {
  const faces = ['U', 'D', 'R', 'L', 'F', 'B'];
  const axisOf: Record<string, number> = { U: 1, D: 1, R: 0, L: 0, F: 2, B: 2 };
  const out: string[] = [];
  let last = '', prevAxisFaces: string[] = [];
  while (out.length < length) {
    const f = faces[Math.floor(Math.random() * 6)];
    if (f === last || prevAxisFaces.includes(f)) continue;
    if (last && axisOf[last] === axisOf[f]) prevAxisFaces = [last, f];
    else prevAxisFaces = [];
    last = f;
    out.push(f + ['', "'", '2'][Math.floor(Math.random() * 3)]);
  }
  return out.join(' ');
}
