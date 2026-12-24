import { memo, useMemo } from 'react';
import { STICKERS, invertAlg, normalizeTracked, trackAlg, trackedToFacelets } from '../cube/engine';
import type { Scheme } from '../cube/colors';
import type { AlgCase } from '../cube/algs';

export type DiagramKind = 'oll' | 'pll' | 'f2l';

/** Facelets + mask for a case (setup = inverse of its main algorithm, centres normalised). */
export function caseView(c: AlgCase, auf = '', post = ''): { facelets: string; mask: boolean[] } {
  const t = normalizeTracked(trackAlg(`${auf} ${invertAlg(c.algs[0])} ${post}`));
  const facelets = trackedToFacelets(t);
  let mask: boolean[];
  if (c.set === 'F2L') {
    // grey out last-layer pieces (home cubie in top layer)
    mask = t.map((home) => STICKERS[home].pos[1] === 1);
  } else if (c.set === 'OLL') {
    mask = [...facelets].map((f) => f !== 'U');
    // 2-look edge step: only the edges matter, so grey out the corners
    if (c.id.startsWith('EO-')) mask = mask.map((m, i) => m || STICKERS[i].pos.every((v) => v !== 0));
  } else {
    mask = new Array(54).fill(false);
  }
  return { facelets, mask };
}

export interface Arrow { from: number; to: number; both: boolean; corner: boolean }

/** Score a permutation drawing: fewer moving pieces first, then avoid 4-cycles (G perms read as 3+3). */
function drawScore(moves: Map<number, number>): number {
  let longest = 0;
  const seen = new Set<number>();
  for (const start of moves.keys()) {
    if (seen.has(start)) continue;
    let n = 0, p = start;
    while (!seen.has(p) && moves.has(p)) { seen.add(p); p = moves.get(p)!; n++; }
    longest = Math.max(longest, n);
  }
  return moves.size * 10 + (longest > 3 ? 5 : 0);
}

/**
 * PLL movement arrows: for each top-layer piece, an arrow to the square it belongs on.
 * Many algorithms have a U turn built in, so we try the four angles of the case and keep
 * the one where the fewest pieces move (the "pure" permutation a human sees).
 * Returns the arrows plus the pre-turn (`auf`) the diagram must be drawn with.
 * A 2-cycle becomes one double-headed arrow. Positions are U-face sticker indices (0..8).
 */
export function pllArrows(c: AlgCase): { arrows: Arrow[]; auf: string } {
  const inv = invertAlg(c.algs[0]);
  let best: { moves: Map<number, number>; auf: string } | null = null;
  for (const auf of ['', 'U', 'U2', "U'"]) {
    // the case drawn with this pre-turn; each piece's arrow points at its home square
    const t = normalizeTracked(trackAlg(`${auf} ${inv}`));
    const moves = new Map<number, number>();
    for (let p = 0; p < 9; p++) if (p !== 4 && t[p] < 9 && t[p] !== p) moves.set(p, t[p]);
    if (!best || drawScore(moves) < drawScore(best.moves)) best = { moves, auf };
  }
  const out: Arrow[] = [];
  const done = new Set<number>();
  for (const [from, to] of best!.moves) {
    if (done.has(from)) continue;
    const both = best!.moves.get(to) === from;
    if (both) done.add(to);
    done.add(from);
    out.push({ from, to, both, corner: from % 2 === 0 });
  }
  return { arrows: out, auf: best!.auf };
}

const TOP_LAYOUT: { idx: number; x: number; y: number; w: number; h: number }[] = (() => {
  const out: { idx: number; x: number; y: number; w: number; h: number }[] = [];
  const S = 1, strip = 0.32, g = 0.08, o = strip + g;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out.push({ idx: r * 3 + c, x: o + c * S, y: o + r * S, w: S, h: S });
  const B = [47, 46, 45], R = [11, 10, 9], F = [18, 19, 20], L = [36, 37, 38];
  for (let i = 0; i < 3; i++) {
    out.push({ idx: B[i], x: o + i * S, y: 0, w: S, h: strip });
    out.push({ idx: F[i], x: o + i * S, y: o + 3 + g, w: S, h: strip });
    out.push({ idx: L[i], x: 0, y: o + i * S, w: strip, h: S });
    out.push({ idx: R[i], x: o + 3 + g, y: o + i * S, w: strip, h: S });
  }
  return out;
})();
const TOP_SIZE = 3 + 2 * (0.32 + 0.08);

const ARROW_COLORS = { corner: '#1d4ed8', edge: '#be123c' };
const cellCenter = (i: number): [number, number] => {
  const o = 0.4;
  return [o + (i % 3) + 0.5, o + Math.floor(i / 3) + 0.5];
};

function ArrowLayer({ arrows }: { arrows: Arrow[] }) {
  const head = 0.16, trim = 0.2;
  return (
    <g className="pll-arrows" strokeLinecap="round" strokeLinejoin="round">
      {arrows.map((a, k) => {
        const [x1, y1] = cellCenter(a.from), [x2, y2] = cellCenter(a.to);
        const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
        const sx = x1 + ux * (a.both ? trim : trim * 0.6), sy = y1 + uy * (a.both ? trim : trim * 0.6);
        const ex = x2 - ux * trim, ey = y2 - uy * trim;
        const color = a.corner ? ARROW_COLORS.corner : ARROW_COLORS.edge;
        const tip = (tx: number, ty: number, dx: number, dy: number) =>
          `${tx},${ty} ${tx - dx * head - dy * head * 0.75},${ty - dy * head + dx * head * 0.75} ${tx - dx * head + dy * head * 0.75},${ty - dy * head - dx * head * 0.75}`;
        return (
          <g key={k} style={{ ['--i' as string]: k }} className="pll-arrow">
            <line x1={sx} y1={sy} x2={ex - ux * head * 0.6} y2={ey - uy * head * 0.6} stroke={color} strokeWidth={0.09} />
            <polygon points={tip(ex, ey, ux, uy)} fill={color} />
            {a.both ? <polygon points={tip(sx, sy, -ux, -uy)} fill={color} /> : <circle cx={sx} cy={sy} r={0.08} fill={color} />}
          </g>
        );
      })}
    </g>
  );
}

function TopView({ facelets, mask, scheme, arrows }: { facelets: string; mask: boolean[]; scheme: Scheme; arrows?: Arrow[] }) {
  const cols = scheme;
  const pad = 0.05;
  return (
    <svg viewBox={`-0.05 -0.05 ${TOP_SIZE + 0.1} ${TOP_SIZE + 0.1}`} className="diagram">
      {TOP_LAYOUT.map(({ idx, x, y, w, h }) => (
        <rect key={idx} x={x + pad} y={y + pad} width={w - 2 * pad} height={h - 2 * pad} rx={0.1}
          fill={mask[idx] ? 'var(--sticker-off)' : cols[facelets[idx] as 'U']} />
      ))}
      {arrows && <ArrowLayer arrows={arrows} />}
    </svg>
  );
}

// isometric projection of U, F, R faces
const ISO = (x: number, y: number, z: number): [number, number] => [(x - z) * 0.866, (x + z) * 0.5 - y];
const ISO_POLYS = STICKERS.map((s, i) => {
  const n = s.normal;
  if (!(n[1] === 1 || n[2] === 1 || n[0] === 1)) return null;
  const c = s.pos.map((p, k) => p + n[k] * 0.5);
  const axes = [0, 1, 2].filter((k) => n[k] === 0);
  const pts: [number, number][] = [];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const p = [...c];
    p[axes[0]] += a * 0.44;
    p[axes[1]] += b * 0.44;
    pts.push(ISO(p[0], p[1], p[2]));
  }
  return { i, points: pts.map((p) => p.map((v) => v.toFixed(3)).join(',')).join(' ') };
}).filter(Boolean) as { i: number; points: string }[];

function IsoView({ facelets, mask, scheme }: { facelets: string; mask: boolean[]; scheme: Scheme }) {
  const cols = scheme;
  return (
    <svg viewBox="-2.75 -3.1 5.5 6.2" className="diagram">
      {ISO_POLYS.map(({ i, points }) => (
        <polygon key={i} points={points} strokeLinejoin="round"
          fill={mask[i] ? 'var(--sticker-off)' : cols[facelets[i] as 'U']} />
      ))}
    </svg>
  );
}

/**
 * A case diagram. PLL cases show movement arrows unless `stickersOnly` is set
 * (the recognition trainer hides them, since arrows give the answer away).
 */
export const CaseDiagram = memo(function CaseDiagram({ c, scheme, auf = '', post = '', stickersOnly = false }: { c: AlgCase; scheme: Scheme; auf?: string; post?: string; stickersOnly?: boolean }) {
  const pll = useMemo(() => (c.set === 'PLL' && !stickersOnly && !auf && !post ? pllArrows(c) : null), [c, stickersOnly, auf, post]);
  const { facelets, mask } = useMemo(() => caseView(c, pll ? pll.auf : auf, post), [c, pll, auf, post]);
  const arrows = pll?.arrows;
  return c.set === 'F2L' ? <IsoView facelets={facelets} mask={mask} scheme={scheme} /> : <TopView facelets={facelets} mask={mask} scheme={scheme} arrows={arrows} />;
});

/** Isometric view (U, F, R) of an arbitrary state. */
export function StateIsoView({ facelets, scheme }: { facelets: string; scheme: Scheme }) {
  return <IsoView facelets={facelets} mask={new Array(54).fill(false)} scheme={scheme} />;
}

/** Top view of an arbitrary state (used for scramble previews). */
export function StateTopView({ facelets, scheme }: { facelets: string; scheme: Scheme }) {
  return <TopView facelets={facelets} mask={new Array(54).fill(false)} scheme={scheme} />;
}

/** Flat net of an arbitrary state (scramble preview). */
export function NetView({ facelets, scheme }: { facelets: string; scheme: Scheme }) {
  const cols = scheme;
  // net positions: U(1,0) L(0,1) F(1,1) R(2,1) B(3,1) D(1,2)
  const facePos: Record<string, [number, number]> = { U: [1, 0], L: [0, 1], F: [1, 1], R: [2, 1], B: [3, 1], D: [1, 2] };
  const order = ['U', 'R', 'F', 'D', 'L', 'B'];
  const rects = [];
  for (let f = 0; f < 6; f++) {
    const [fx, fy] = facePos[order[f]];
    for (let k = 0; k < 9; k++) {
      const r = Math.floor(k / 3), c = k % 3;
      rects.push(
        <rect key={f * 9 + k} x={fx * 3.15 + c + 0.05} y={fy * 3.15 + r + 0.05} width={0.9} height={0.9} rx={0.12}
          fill={cols[facelets[f * 9 + k] as 'U']} />,
      );
    }
  }
  return <svg viewBox="0 0 12.6 9.45" className="diagram net">{rects}</svg>;
}
