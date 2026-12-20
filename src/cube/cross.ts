// Optimal cross solver using a complete distance table (BFS over the 4 cross edges).
import { STICKERS, applyAlg, applyMoves, type Move, FACES, type Face } from './engine.ts';

const FACE_MOVES = ['U', 'D', 'R', 'L', 'F', 'B'];
const MOVES: Move[] = FACE_MOVES.flatMap((b) => [{ base: b, amount: 1 }, { base: b, amount: 2 }, { base: b, amount: -1 }] as Move[]);

// edge sticker indices (stickers on edge cubies: exactly one zero coord besides... i.e. two non-zero coords)
const EDGE_STICKERS = STICKERS.map((s, i) => ({ s, i })).filter(({ s }) => s.pos.filter((v) => v !== 0).length === 2).map(({ i }) => i);
const EIDX = new Map(EDGE_STICKERS.map((s, k) => [s, k]));
const N = EDGE_STICKERS.length; // 24

// move tables on edge-sticker slots
const ID_STATE = Array.from({ length: 54 }, (_, i) => String.fromCharCode(48 + i)).join('');
const MOVE_TABLE: number[][] = MOVES.map((m) => {
  const after = applyMoves(ID_STATE, [m]);
  const table = new Array<number>(N);
  for (let p = 0; p < 54; p++) {
    const home = after.charCodeAt(p) - 48;
    const k = EIDX.get(home);
    if (k !== undefined) table[k] = EIDX.get(p)!;
  }
  return table;
});

// D-face cross stickers (the D-coloured sticker of each cross edge), solved positions
const D_EDGES = [28, 30, 32, 34].map((i) => EIDX.get(i)!);
const enc = (a: number, b: number, c: number, d: number) => ((a * N + b) * N + c) * N + d;

let DIST: Uint8Array | null = null;
function table(): Uint8Array {
  if (DIST) return DIST;
  const dist = new Uint8Array(N ** 4).fill(255);
  let frontier = [D_EDGES.slice()];
  dist[enc(D_EDGES[0], D_EDGES[1], D_EDGES[2], D_EDGES[3])] = 0;
  let depth = 0;
  while (frontier.length) {
    const next: number[][] = [];
    for (const st of frontier)
      for (const t of MOVE_TABLE) {
        const ns = [t[st[0]], t[st[1]], t[st[2]], t[st[3]]];
        const code = enc(ns[0], ns[1], ns[2], ns[3]);
        if (dist[code] === 255) {
          dist[code] = depth + 1;
          next.push(ns);
        }
      }
    frontier = next;
    depth++;
  }
  DIST = dist;
  return dist;
}

/** rotation that brings `face`'s centre to the bottom */
export const TO_BOTTOM: Record<Face, string> = { D: '', U: 'z2', F: "x'", B: 'x', R: 'z', L: "z'" };

/**
 * Optimal cross for the given colour (face letter of the colour in the scramble's frame).
 * Returns the rotation to apply first and up to `max` optimal solutions.
 */
export function solveCross(state: string, color: Face, max = 3): { rotation: string; length: number; solutions: string[] } {
  const dist = table();
  // rotate so the chosen centre is on D
  let rotation = '';
  let s = state;
  for (const r of [TO_BOTTOM[color], `${TO_BOTTOM[color]} y`, `${TO_BOTTOM[color]} y2`, `${TO_BOTTOM[color]} y'`]) {
    const t = applyAlg(state, r);
    if (t[31] === color) { rotation = r.trim(); s = t; break; }
  }
  // locate cross-edge stickers: for each D-centre edge position, find where its piece is
  const centres: Record<string, string> = { U: s[4], R: s[13], F: s[22], D: s[31], L: s[40], B: s[49] };
  const pairOf = (i: number) => {
    // the other sticker on the same edge cubie
    const p = STICKERS[i].pos.join(',');
    return STICKERS.findIndex((t, j) => j !== i && t.pos.join(',') === p);
  };
  const pos: number[] = [];
  for (const homeIdx of [28, 30, 32, 34]) {
    const partnerHome = pairOf(homeIdx);
    const partnerFace = FACES[Math.floor(partnerHome / 9)];
    const wantColors = [centres.D, centres[partnerFace]];
    // find sticker positions with colour D whose partner has the right colour
    let found = -1;
    for (const e of EDGE_STICKERS) {
      if (s[e] !== wantColors[0]) continue;
      if (s[pairOf(e)] === wantColors[1]) { found = e; break; }
    }
    pos.push(EIDX.get(found)!);
  }
  const solutions: string[] = [];
  const start = enc(pos[0], pos[1], pos[2], pos[3]);
  const length = dist[start];
  const path: number[] = [];
  const dfs = (st: number[], d: number) => {
    if (solutions.length >= max) return;
    if (d === 0) {
      solutions.push(path.map((m) => fmt(MOVES[m])).join(' '));
      return;
    }
    for (let m = 0; m < MOVES.length; m++) {
      const last = path[path.length - 1];
      if (last !== undefined) {
        const lf = Math.floor(last / 3), mf = Math.floor(m / 3);
        if (lf === mf) continue;
        // parallel faces commute: only allow one order (U before D, R before L, F before B)
        if (Math.floor(lf / 2) === Math.floor(mf / 2) && mf < lf) continue;
      }
      const t = MOVE_TABLE[m];
      const ns = [t[st[0]], t[st[1]], t[st[2]], t[st[3]]];
      if (dist[enc(ns[0], ns[1], ns[2], ns[3])] !== d - 1) continue;
      path.push(m);
      dfs(ns, d - 1);
      path.pop();
    }
  };
  dfs(pos, length);
  return { rotation, length, solutions };
}

const fmt = (m: Move) => m.base + (m.amount === 2 ? '2' : m.amount === -1 ? "'" : '');

export function crossSolved(state: string): boolean {
  return [28, 30, 32, 34].every((i) => state[i] === state[31]) && [25, 16, 52, 43].every((i, k) => state[i] === state[[22, 13, 49, 40][k]]);
}
