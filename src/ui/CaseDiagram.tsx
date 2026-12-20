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
  } else {
    mask = new Array(54).fill(false);
  }
  return { facelets, mask };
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

function TopView({ facelets, mask, scheme }: { facelets: string; mask: boolean[]; scheme: Scheme }) {
  const cols = scheme;
  const pad = 0.05;
  return (
    <svg viewBox={`-0.05 -0.05 ${TOP_SIZE + 0.1} ${TOP_SIZE + 0.1}`} className="diagram">
      {TOP_LAYOUT.map(({ idx, x, y, w, h }) => (
        <rect key={idx} x={x + pad} y={y + pad} width={w - 2 * pad} height={h - 2 * pad} rx={0.1}
          fill={mask[idx] ? 'var(--sticker-off)' : cols[facelets[idx] as 'U']} />
      ))}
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

export const CaseDiagram = memo(function CaseDiagram({ c, scheme, auf = '', post = '' }: { c: AlgCase; scheme: Scheme; auf?: string; post?: string }) {
  const { facelets, mask } = useMemo(() => caseView(c, auf, post), [c, auf, post]);
  return c.set === 'F2L' ? <IsoView facelets={facelets} mask={mask} scheme={scheme} /> : <TopView facelets={facelets} mask={mask} scheme={scheme} />;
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
