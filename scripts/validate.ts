import { F2L, OLL, PLL } from '../src/cube/algs.ts';
import { trackAlg, normalizeTracked, invertAlg, applyAlg, SOLVED, normalizeOrientation, STICKERS } from '../src/cube/engine.ts';

let bad = 0;
const fail = (m: string) => { bad++; console.log('FAIL', m); };
const isU = (i: number) => STICKERS[i].pos[1] === 1; // sticker's home cubie in top layer
const U = (k: number) => ['', 'U', 'U2', "U'"][k];

function setupTracked(alg: string, pre = '') {
  // tracked state reached by doing pre, then inverse(alg), from solved
  return normalizeTracked(trackAlg(`${pre} ${invertAlg(alg)}`));
}
const keyOf = (t: number[], positions: number[]) => positions.map((p) => t[p]).join(',');

// ---------- F2L ----------
const pairHome = new Set<number>();
STICKERS.forEach((s, i) => {
  const [x, y, z] = s.pos;
  if (x === 1 && z === 1 && y <= 0) pairHome.add(i); // DFR corner + FR edge stickers
});
const f2lKeys = new Map<string, string>();
for (const c of F2L) for (const alg of c.algs) {
  const t = setupTracked(alg);
  // every non-U, non-pair sticker must be home
  let ok = true;
  t.forEach((h, p) => { if (!isU(p) && !pairHome.has(p) && h !== p) ok = false; if (!isU(h) && !pairHome.has(h) && h !== p) ok = false; });
  if (!ok) { fail(`F2L ${c.name} breaks other pieces: ${alg}`); continue; }
  if ([...pairHome].every((p) => t[p] === p)) { fail(`F2L ${c.name} is already solved`); continue; }
  // canonical key: where pair stickers sit, minimised over AUF
  let best = '';
  for (let k = 0; k < 4; k++) {
    const tk = normalizeTracked(trackAlg(`${invertAlg(alg)} ${U(k)}`));
    const where = [...pairHome].map((h) => tk.indexOf(h)).join(',');
    if (!best || where < best) best = where;
  }
  const prev = f2lKeys.get(best);
  if (prev && prev !== c.name) fail(`F2L ${c.name} duplicates case ${prev}`);
  f2lKeys.set(best, c.name);
}
console.log('F2L distinct cases:', f2lKeys.size, '(expect 41)');

// ---------- OLL ----------
const llPositions = STICKERS.map((s, i) => i).filter((i) => isU(i));
const ollKeys = new Map<string, string>();
for (const c of OLL) for (const alg of c.algs) {
  const s = normalizeOrientation(applyAlg(SOLVED, invertAlg(alg)));
  // F2L intact
  let ok = true;
  for (let i = 0; i < 54; i++) if (!isU(i) && s[i] !== SOLVED[i]) ok = false;
  if (!ok) { fail(`OLL ${c.name} breaks F2L: ${alg}`); continue; }
  let best = '';
  for (let k = 0; k < 4; k++) {
    const sk = applyAlg(s, U(k));
    const pat = llPositions.map((p) => (sk[p] === 'U' ? '1' : '0')).join('');
    if (!best || pat < best) best = pat;
  }
  if (!best.includes('0')) { fail(`OLL ${c.name} is already oriented`); continue; }
  const prev = ollKeys.get(best);
  if (prev && prev !== c.name) fail(`OLL ${c.name} duplicates ${prev}`);
  ollKeys.set(best, c.name);
  // group sanity
  const uFace = [1, 3, 5, 7].filter((i) => s[i] === 'U').length;
  const uCorners = [0, 2, 6, 8].filter((i) => s[i] === 'U').length;
  const grp = c.group;
  if (grp === 'Dot' && uFace !== 0) fail(`OLL ${c.name} not a dot`);
  if ((grp.startsWith('Cross')) && uFace !== 4) fail(`OLL ${c.name} not cross`);
  if (grp === 'Corners oriented' && uCorners !== 4) fail(`OLL ${c.name} corners not oriented`);
}
console.log('OLL distinct cases:', ollKeys.size, '(expect 57)');

// ---------- PLL ----------
const pllKeys = new Map<string, string>();
for (const c of PLL) for (const alg of c.algs) {
  let best = '';
  for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) {
    const s = normalizeOrientation(applyAlg(SOLVED, `${U(b)} ${invertAlg(alg)} ${U(a)}`));
    for (let i = 0; i < 54; i++) if (!isU(i) && s[i] !== SOLVED[i]) { fail(`PLL ${c.name} breaks F2L: ${alg}`); a = b = 9; break; }
    if (a === 9) break;
    if (s.slice(0, 9) !== 'UUUUUUUUU') { fail(`PLL ${c.name} misorients: ${alg}`); a = b = 9; break; }
    // relabel colours relative to AUF so the key is invariant
    const key = llPositions.map((p) => s[p]).join('');
    if (!best || key < best) best = key;
  }
  if (!best) continue;
  if (best === llPositions.map((p) => SOLVED[p]).join('')) { fail(`PLL ${c.name} is just an AUF`); continue; }
  const prev = pllKeys.get(best);
  if (prev && prev !== c.name) fail(`PLL ${c.name} duplicates ${prev}`);
  pllKeys.set(best, c.name);
}
console.log('PLL distinct cases:', new Set(pllKeys.values()).size, '(expect 21)');
// ---------- hold ----------
// Every library alg must end with the U centre back on top, or case setups come out wrong.
import { ALL_CASES } from '../src/cube/algs.ts';
for (const c of ALL_CASES) for (const alg of c.algs) if (applyAlg(SOLVED, alg)[4] !== 'U') fail(`${c.id} ends with the cube tipped over (add the closing x/z): ${alg}`);

console.log(bad ? `${bad} problems` : 'ALL GOOD');
