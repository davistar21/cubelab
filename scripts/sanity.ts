import { SOLVED, applyAlg, isSolved, invertAlg } from '../src/cube/engine.ts';
const t = (name: string, alg: string, reps: number) => {
  let s = SOLVED; for (let i = 0; i < reps; i++) s = applyAlg(s, alg);
  console.log(name, isSolved(s) ? 'ok' : 'FAIL ' + s);
};
t('sexy x6', "R U R' U'", 6);
t('T perm x2', "R U R' U' R' F R2 U' R' U' R U R' F'", 2);
t('H perm x2', 'M2 U M2 U2 M2 U M2', 2);
t('Ua x3', "M2 U M U2 M' U M2", 3);
t('x y z 4', 'x y z', 4);
t('wide', "Rw U Rw' U'", 6);
t('inverse', "R U F' D2 L B' M E S x y z' " + invertAlg("R U F' D2 L B' M E S x y z'"), 1);
console.log(applyAlg(SOLVED, 'R').slice(0, 9), '(U face after R: expect UUFUUFUUF)');
console.log(applyAlg(SOLVED, 'U').slice(18, 27), '(F face after U: expect RRRFFFFFF)');
console.log(applyAlg(SOLVED, 'M').slice(18, 27), '(F after M: expect FUFFUFFUF)');
