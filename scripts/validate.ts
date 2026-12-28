// Checks the algorithm library:
//  1. every algorithm is ruwix's, word for word (scripts/ruwix.json), and there is one per case
//  2. STRICT: hold the cube exactly as the picture shows, run the algorithm, and it solves the case.
//     Only a final U turn is allowed (OLL/F2L need none) — no pre-turns, no "try another side".
//  3. the 41 / 57 / 21 cases are all different
import fs from 'node:fs';
import { EO_2LOOK, F2L, OLL, PLL } from '../src/cube/algs.ts';
import { SOLVED, STICKERS, applyAlg, caseSetup, isSolved, normalizeOrientation as norm, normalizeTracked, trackAlg } from '../src/cube/engine.ts';

let bad = 0;
const fail = (m: string) => { bad++; console.log('FAIL', m); };
const AUF = ['', 'U', 'U2', "U'"];
const top = (i: number) => STICKERS[i].pos[1] === 1;
const f2lOk = (s: string) => [...s].every((x, i) => top(i) || x === SOLVED[i]);
const ref = JSON.parse(fs.readFileSync(new URL('./ruwix.json', import.meta.url), 'utf8'));

const solvesFromPicture = (set: string, picture: string, alg: string) => {
  const s = norm(applyAlg(picture, alg));
  if (!f2lOk(s)) return false;
  if (set === 'F2L') return true;
  if (set === 'OLL') return s.slice(0, 9) === 'UUUUUUUUU';
  return AUF.some((q) => isSolved(applyAlg(s, q)));
};

for (const [set, list, n] of [['F2L', F2L, 41], ['OLL', OLL, 57], ['PLL', PLL, 21]] as const) {
  const theirs = new Set(ref[set.toLowerCase()].map((r: [number, string]) => r[1]));
  const seen = new Map<string, string>();
  for (const c of list) {
    if (c.algs.length !== 1) fail(`${c.id} has ${c.algs.length} algorithms`);
    const a = c.algs[0];
    if (!theirs.delete(a)) fail(`${c.id} is not ruwix's: ${a}`);
    const pic = applyAlg(SOLVED, caseSetup(a));
    if (pic[4] !== 'U' || pic[22] !== 'F') fail(`${c.id} picture is not held white up, front in front`);
    if (solvesFromPicture(set, pic, '')) fail(`${c.id} is already solved`);
    if (!solvesFromPicture(set, pic, a)) fail(`${c.id} does not solve from its picture: ${a}`);
    // F2L: only the front-right pair and the top layer may be disturbed
    const t = normalizeTracked(trackAlg(caseSetup(a)));
    t.forEach((home, p) => {
      const pr = (i: number) => { const [x, y, z] = STICKERS[i].pos; return x === 1 && z === 1 && y <= 0; };
      const free = (i: number) => top(i) || (set === 'F2L' && pr(i));
      if (home !== p && !(free(home) && free(p))) fail(`${c.id} disturbs a solved piece`);
    });
    // identity of the case, ignoring how the top layer is turned
    const keys = AUF.flatMap((u) => (set === 'PLL' ? AUF : ['']).map((pre) => {
      const k = normalizeTracked(trackAlg(`${pre} ${caseSetup(a)} ${u}`));
      if (set === 'F2L') return k.map((h) => (top(h) ? '.' : h)).join(',');
      if (set === 'OLL') return k.map((h) => (STICKERS[h].normal[1] === 1 ? 1 : 0)).join('');
      return k.map((h) => SOLVED[h]).join('');
    })).sort();
    if (seen.has(keys[0])) fail(`${c.id} is the same case as ${seen.get(keys[0])}`);
    seen.set(keys[0], c.id);
  }
  if (theirs.size) fail(`${set}: ruwix algorithms not in the app: ${[...theirs].join(' | ')}`);
  console.log(`${set}: ${seen.size} different cases (expect ${n})`);
  if (seen.size !== n) fail(`${set} count`);
}

const crossed = (s: string) => [1, 3, 5, 7].every((i) => s[i] === 'U');
for (const c of EO_2LOOK) {
  if (![...ref.oll].some((r: [number, string]) => r[1] === c.algs[0])) fail(`${c.id} is not ruwix's`);
  const pic = applyAlg(SOLVED, caseSetup(c.algs[0]));
  if (crossed(pic) || !crossed(norm(applyAlg(pic, c.algs[0])))) fail(`${c.id} does not make the cross`);
}
console.log(bad ? `${bad} PROBLEMS` : 'ALL GOOD');
process.exit(bad ? 1 : 0);
