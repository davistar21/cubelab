import { SOLVED, STICKERS, applyAlg, invertAlg, isSolved, normalizeOrientation, parseAlg } from './engine.ts';
import type { AlgCase } from './algs.ts';

const isTop = (i: number) => STICKERS[i].pos[1] === 1;

/** Does `alg` solve this case (allowing a pre- and post-AUF)? */
export function algSolvesCase(c: AlgCase, alg: string): boolean {
  if (!parseAlg(alg).length) return false;
  const AUF = ['', 'U', 'U2', "U'"];
  const setup = applyAlg(SOLVED, invertAlg(c.algs[0]));
  for (const pre of AUF) {
    const s = normalizeOrientation(applyAlg(setup, `${pre} ${alg}`));
    let f2lOk = true;
    for (let i = 0; i < 54; i++) if (!isTop(i) && s[i] !== SOLVED[i]) { f2lOk = false; break; }
    if (!f2lOk) continue;
    if (c.set === 'F2L') return true;
    if (c.set === 'OLL' && s.slice(0, 9) === 'UUUUUUUUU') return true;
    if (c.set === 'PLL' && AUF.some((post) => isSolved(applyAlg(s, post)))) return true;
  }
  return false;
}
