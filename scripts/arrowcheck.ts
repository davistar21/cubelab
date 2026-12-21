// Prints the arrow summary for every PLL (same logic as pllArrows in src/ui/CaseDiagram.tsx).
import { PLL } from '../src/cube/algs.ts';
import { invertAlg, normalizeTracked, trackAlg } from '../src/cube/engine.ts';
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

for (const c of PLL) {
  const inv = invertAlg(c.algs[0]);
  let best: Map<number, number> | null = null, bestAuf = '';
  for (const auf of ['', 'U', 'U2', "U'"]) {
    const t = normalizeTracked(trackAlg(`${auf} ${inv}`));
    const m = new Map<number, number>();
    for (let p = 0; p < 9; p++) if (p !== 4 && t[p] < 9 && t[p] !== p) m.set(p, t[p]);
    if (!best || drawScore(m) < drawScore(best)) { best = m; bestAuf = auf; }
  }
  let cs = 0, cc = 0, es = 0, ec = 0; const seen = new Set<number>();
  for (const [a, b] of best!) { if (seen.has(a)) continue; const both = best!.get(b) === a; seen.add(a); if (both) seen.add(b);
    const corner = a % 2 === 0; if (both) corner ? cs++ : es++; else corner ? cc++ : ec++; }
  console.log(c.name.padEnd(3), `corner swaps ${cs}, corner 3-cycle arrows ${cc}, edge swaps ${es}, edge 3-cycle arrows ${ec}  (pre-turn: ${bestAuf || 'none'})`);
}
