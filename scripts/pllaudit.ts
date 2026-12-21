// Audits PLL names: every alg listed for a case must solve that case, and an independent
// reference alg for that name (ruwix where they list it) must solve it too.
// Each check allows a pre-AUF, a post-AUF and holding the cube from any side (y rotations).
import { PLL } from '../src/cube/algs.ts';
import { SOLVED, STICKERS, applyAlg, invertAlg, isSolved, normalizeOrientation } from '../src/cube/engine.ts';

const REF: Record<string, [string, string][]> = {
  Aa: [['ruwix A1', "x R' U R' D2 R U' R' D2 R2 x'"]],
  Ab: [['ruwix A2', "x' R U' R D2 R' U R D2 R2 x"]],
  Ua: [['ruwix U2', "R U' R U R U R U' R' U' R2"]],
  Ub: [['ruwix U1', "R2 U R U R' U' R' U' R' U R'"]],
  H: [['ruwix H', 'M2 U M2 U2 M2 U M2']],
  T: [['ruwix T', "R U R' U' R' F R2 U' R' U' R U R' F'"]],
  Ja: [['ruwix J1', "R' U L' U2 R U' R' U2 R L U'"]],
  Jb: [['ruwix J2', "R U R' F' R U R' U' R' F R2 U' R' U'"]],
  Ra: [['ruwix R1', "L U2 L' U2 L F' L' U' L U L F L2 U"]],
  Rb: [['ruwix R2', "R' U2 R U2 R' F R U R' U' R' F' R2 U'"]],
  Z: [['standard Z', "M2 U M2 U M' U2 M2 U2 M' U2"]],
  E: [['standard E', "x' R U' R' D R U R' D' R U R' D R U' R' D' x"]],
  F: [['standard F', "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R"]],
  Ga: [['standard Ga', "R2 U R' U R' U' R U' R2 D U' R' U R D'"]],
  Gb: [['standard Gb', "R' U' R U D' R2 U R' U R U' R U' R2 D"]],
  Gc: [['standard Gc', "R2 U' R U' R U R' U R2 D' U R U' R' D"]],
  Gd: [['standard Gd', "R U R' U' D R2 U' R U' R' U R' U R2 D'"]],
  V: [['standard V', "R' U R' U' y R' F' R2 U' R' U R' F R F"]],
  Y: [['standard Y', "F R U' R' U' R U R' F' R U R' U' R' F R F'"]],
  Na: [['standard Na', "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'"]],
  Nb: [['standard Nb', "R' U R U' R' F' U' F R U R' F R' F' R U' R"]],
};
const isTop = (i: number) => STICKERS[i].pos[1] === 1;
const AUF = ['', 'U', 'U2', "U'"], Y = ['', 'y', 'y2', "y'"];
function solves(caseAlg: string, alg: string): boolean {
  const setup = normalizeOrientation(applyAlg(SOLVED, invertAlg(caseAlg)));
  for (const rot of Y) for (const pre of AUF) {
    const s = normalizeOrientation(applyAlg(setup, `${rot} ${pre} ${alg}`));
    let ok = true;
    for (let i = 0; i < 54; i++) if (!isTop(i) && s[i] !== SOLVED[i]) { ok = false; break; }
    if (ok && AUF.some((p) => isSolved(applyAlg(s, p)))) return true;
  }
  return false;
}
let bad = 0;
// negative control: the audit must reject wrong algorithms
const byName = (n: string) => PLL.find((c) => c.name === n)!.algs[0];
for (const [a, b] of [["Ua", "Ub"], ["Aa", "Ab"], ["Ja", "Jb"], ["Ra", "Rb"], ["Ga", "Gb"], ["Na", "Nb"]]) if (solves(byName(a), REF[b][0][1])) { bad++; console.log(`audit is broken: ${b} alg accepted for ${a}`); }
for (const c of PLL) {
  const notes: string[] = [];
  c.algs.forEach((a, i) => { if (i && !solves(c.algs[0], a)) { bad++; notes.push(`alg ${i + 1} solves a DIFFERENT case: ${a}`); } });
  for (const [src, a] of REF[c.name] ?? []) {
    if (!solves(c.algs[0], a)) {
      bad++;
      const really = PLL.filter((o) => solves(o.algs[0], a)).map((o) => o.name);
      notes.push(`${src} does NOT solve it (that alg solves our ${really.join('/') || 'nothing'})`);
    }
  }
  console.log(c.name.padEnd(3), notes.length ? notes.join('; ') : 'ok');
}
console.log(bad ? `${bad} PROBLEMS` : 'ALL PLL NAMES OK');
