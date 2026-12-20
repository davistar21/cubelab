import { solveCross, crossSolved } from '../src/cube/cross.ts';
import { SOLVED, applyAlg, randomMoveScramble } from '../src/cube/engine.ts';
let t0 = performance.now();
for (let i = 0; i < 200; i++) {
  const scr = randomMoveScramble();
  const st = applyAlg(SOLVED, scr);
  for (const c of ['D', 'U', 'F', 'R'] as const) {
    const r = solveCross(st, c, 2);
    for (const sol of r.solutions) {
      const after = applyAlg(applyAlg(st, r.rotation), sol);
      if (!crossSolved(after)) { console.log('FAIL', scr, c, r); process.exit(1); }
    }
    if (i === 0) console.log(c, r);
  }
}
console.log('200x4 crosses verified in', Math.round(performance.now() - t0), 'ms');
