// CFOP algorithm sets. Every algorithm is copied from ruwix.com's F2L, OLL and PLL pages, one per
// case (scripts/ruwix.json is the extracted source; scripts/validate.ts checks the two match).
// OLL 3 is in the source of ruwix's OLL page but hidden on the page itself. All cases are generated from the algorithms themselves
// (see caseSetup in engine.ts), as seen from the hold you start in.

export type AlgSet = 'F2L' | 'OLL' | 'PLL';

export interface AlgCase {
  id: string; // unique, e.g. "OLL-21"
  set: AlgSet;
  name: string; // e.g. "21", "T", "Aa"
  group: string;
  algs: string[]; // first is default
  twoLook?: boolean; // part of the 2-look / 4LLL subset
}

const f2l = (n: number, group: string, ...algs: string[]): AlgCase => ({
  id: `F2L-${n}`, set: 'F2L', name: String(n), group, algs,
});
const oll = (n: number, group: string, algs: string[], twoLook = false): AlgCase => ({
  id: `OLL-${n}`, set: 'OLL', name: String(n), group, algs, twoLook,
});
const pll = (name: string, group: string, algs: string[], twoLook = false): AlgCase => ({
  id: `PLL-${name}`, set: 'PLL', name, group, algs, twoLook,
});

// F2L: grouping & order follow ruwix's CFOP page. Pair goes into the front-right slot.
export const F2L: AlgCase[] = [
  f2l(1, 'Easy cases', "R U R'"),
  f2l(2, 'Easy cases', "F' U' F"),
  f2l(3, 'Easy cases', "U' F' U F"),
  f2l(4, 'Easy cases', "U R U' R'"),
  f2l(5, 'Corner in bottom, edge in top', "U R U' R' U' F' U F"),
  f2l(6, 'Corner in bottom, edge in top', "U' F' U F U R U' R'"),
  f2l(7, 'Corner in bottom, edge in top', "F' U F U' F' U F"),
  f2l(8, 'Corner in bottom, edge in top', "R U R' U' R U R'"),
  f2l(9, 'Corner in bottom, edge in top', "R U' R' U R U' R'"),
  f2l(10, 'Corner in bottom, edge in top', "F' U' F U F' U' F"),
  f2l(11, 'Corner in top, edge in middle', "R U R' U' R U R' U' R U R'"),
  f2l(12, 'Corner in top, edge in middle', "R U' R' d R' U R"),
  f2l(13, 'Corner in top, edge in middle', "U F' U F U F' U2 F"),
  f2l(14, 'Corner in top, edge in middle', "U F' U' F d' F U F'"),
  f2l(15, 'Corner in top, edge in middle', "U' R U' R' U' R U2 R'"),
  f2l(16, 'Corner in top, edge in middle', "U' R U R' d R' U' R"),
  f2l(17, 'Corner pointing outwards, edge in top', "R U' R' U d R' U' R"),
  f2l(18, 'Corner pointing outwards, edge in top', "F' U F U' d' F U F'"),
  f2l(19, 'Corner pointing outwards, edge in top', "U F' U2 F U F' U2 F"),
  f2l(20, 'Corner pointing outwards, edge in top', "U' R U2 R' U' R U2 R'"),
  f2l(21, 'Corner pointing outwards, edge in top', "U F' U' F U F' U2 F"),
  f2l(22, 'Corner pointing outwards, edge in top', "U' R U R' U' R U2 R'"),
  f2l(23, 'Corner pointing outwards, edge in top', "U' R U' R' U R U R'"),
  f2l(24, 'Corner pointing outwards, edge in top', "U F' U F U' F' U' F"),
  f2l(25, 'Corner pointing outwards, edge in top', "U' R U R' U R U R'"),
  f2l(26, 'Corner pointing outwards, edge in top', "U F' U' F U' F' U' F"),
  f2l(27, 'Corner pointing outwards, edge in top', "U F' U2 F U' R U R'"),
  f2l(28, 'Corner pointing outwards, edge in top', "U' R U2 R' U F' U' F"),
  f2l(29, 'Corner pointing upwards, edge in top', "R U R' U' U' R U R' U' R U R'"),
  f2l(30, 'Corner pointing upwards, edge in top', "y' R' U' R U U R' U' R U R' U' R"),
  f2l(31, 'Corner pointing upwards, edge in top', "U2 R U R' U R U' R'"),
  f2l(32, 'Corner pointing upwards, edge in top', "U2 F' U' F U' F' U F"),
  f2l(33, 'Corner pointing upwards, edge in top', "U R U2 R' U R U' R'"),
  f2l(34, 'Corner pointing upwards, edge in top', "U' F' U2 F U' F' U F"),
  f2l(35, 'Corner pointing upwards, edge in top', "R U2 R' U' R U R'"),
  f2l(36, 'Corner pointing upwards, edge in top', "F' U2 F U F' U' F"),
  f2l(37, 'Corner in bottom, edge in middle', "R U' R' d R' U2 R U R' U2 R"),
  f2l(38, 'Corner in bottom, edge in middle', "R U' R' U R U2 R' U R U' R'"),
  f2l(39, 'Corner in bottom, edge in middle', "R U' R' U' R U R' U' R U2 R'"),
  f2l(40, 'Corner in bottom, edge in middle', "R U R' U' R U' R' U d R' U' R"),
  f2l(41, 'Corner in bottom, edge in middle', "R U' R' d R' U' R U' R' U' R"),
];

// OLL: standard numbering (1–57).
export const OLL: AlgCase[] = [
  oll(1, 'Dot', ["R U B' l U l2 x' U' R' F R F'"]),
  oll(2, 'Dot', ["R' F R F' U2 R' F R y' R2 U2 R"]),
  oll(3, 'Dot', ["y L' R2 B R' B L U2 L' B M'"]),
  oll(4, 'Dot', ["R' U2 x R' U R U' y R' U' R' U R' F"]),
  oll(17, 'Dot', ["R U R' U R' F R F' U2 R' F R F'"]),
  oll(18, 'Dot', ["F R U R' U y' R' U2 R' F R F'"]),
  oll(19, 'Dot', ["R' U2 F R U R' U' y' R2 U2 x' R U"]),
  oll(20, 'Dot', ["M' U2 M U2 M' U M U2 M' U2 M"]),
  oll(21, 'Cross (OCLL)', ["R U R' U R U' R' U R U2 R'"], true),
  oll(22, 'Cross (OCLL)', ["L U' R' U L' U R U R' U R"], true),
  oll(23, 'Cross (OCLL)', ["R2 D R' U2 R D' R' U2 R'"], true),
  oll(24, 'Cross (OCLL)', ["R' F' L F R F' L' F"], true),
  oll(25, 'Cross (OCLL)', ["R' F' L' F R F' L F"], true),
  oll(26, 'Cross (OCLL)', ["L' U R U' L U R'"], true),
  oll(27, 'Cross (OCLL)', ["R' U2 R U R' U R"], true),
  oll(28, 'Corners oriented', ["y M' U' M U2 M' U' M"]),
  oll(57, 'Corners oriented', ["L' R U R' U' L R' F R F'"]),
  oll(51, 'Line', ["F U R U' R' U R U' R' F'"]),
  oll(52, 'Line', ["R' U' y L' U L' y' L F L' F R"]),
  oll(55, 'Line', ["R U' y R2 D R' U2 R D' R2 d R'"]),
  oll(56, 'Line', ["L' B' L U' R' U R U' R' U R L' B L"]),
  oll(5, 'Square', ["r' U2 R U R' U r"]),
  oll(6, 'Square', ["r U2 R' U' R U' r'"]),
  oll(7, 'Small lightning bolt', ["L F R' F R F2 L'"]),
  oll(8, 'Small lightning bolt', ["L' B' L U' R' U R L' B L"]),
  oll(11, 'Small lightning bolt', ["U2 l' L2 U L' U L U2 L' U M"]),
  oll(12, 'Small lightning bolt', ["U2 r R2 U' R U' R' U2 R U' M"]),
  oll(39, 'Big lightning bolt', ["L F' L' U' L U y' R d' L'"]),
  oll(40, 'Big lightning bolt', ["R' F R U R' U' y L' d R"]),
  oll(9, 'Fish', ["R' U' R y' x' R U' R' F R U R'"]),
  oll(10, 'Fish', ["R U R' y R' F R U' R' F' R"]),
  oll(35, 'Fish', ["R' U2 l R U' R' U l' U2 R"]),
  oll(37, 'Fish', ["F R' F' R U R U' R'"]),
  oll(13, 'Knight move', ["L F' L' U' L F L' y' R' U R"]),
  oll(14, 'Knight move', ["R' F R U R' F' R y L U' L'"]),
  oll(15, 'Knight move', ["L' B' L R' U' R U L' B L"]),
  oll(16, 'Knight move', ["R B R' L U L' U' R B' R'"]),
  oll(29, 'Awkward', ["x' U' R U' R2 F x R U R' U' R B2"]),
  oll(30, 'Awkward', ["R2 U R' B' R U' R2 U l U l'"]),
  oll(41, 'Awkward', ["U' R U2 R' U' R U' R2 y' R' U' R U B"]),
  oll(42, 'Awkward', ["U' R' U2 R U R' U R2 y R U R' U' F'"]),
  oll(31, 'P shape', ["R' d' L d R U' R' F' R"]),
  oll(32, 'P shape', ["L d R' d' L' U L F L'"]),
  oll(43, 'P shape', ["F' U' L' U L F"]),
  oll(44, 'P shape', ["F U R U' R' F'"]),
  oll(33, 'T shape', ["R U R' U' R' F R F'"]),
  oll(45, 'T shape', ["F R U R' U' F'"]),
  oll(34, 'C shape', ["R U R' U' x D' R' U R E'"]),
  oll(46, 'C shape', ["R U x' R U' R' U x U' R'"]),
  oll(36, 'W shape', ["R' U' R U' R' U R U y F R' F' R"]),
  oll(38, 'W shape', ["L U L' U L U' L' U' y2 R' F R F'"]),
  oll(47, 'L shape', ["F' L' U' L U L' U' L U F"]),
  oll(48, 'L shape', ["F R U R' U' R U R' U' F'"]),
  oll(49, 'L shape', ["R' F R' F' R2 U2 x' U' R U R'"]),
  oll(50, 'L shape', ["L U' y' R' U2 R' U R U' R U2 R d' L'"]),
  oll(53, 'L shape', ["R' F R F' U2 R2 y R' F' R F'"]),
  oll(54, 'L shape', ["L F' L' F U2 L2 y' L F L' F"]),
];

// PLL: standard names (ruwix's A1=Aa A2=Ab U1=Ub U2=Ua J1=Ja J2=Jb R1=Ra R2=Rb G1..G4=Ga..Gd N1=Na N2=Nb).
export const PLL: AlgCase[] = [
  pll('Ua', 'Edges only', ["R U' R U R U R U' R' U' R2"], true),
  pll('Ub', 'Edges only', ["R2 U R U R' U' R' U' R' U R'"], true),
  pll('H', 'Edges only', ["M2 U M2 U2 M2 U M2"], true),
  pll('Z', 'Edges only', ["M2 U M2 U M' U2 M2 U2 M' U2"], true),
  pll('Aa', 'Corners only', ["x R' U R' D2 R U' R' D2 R2"], true),
  pll('Ab', 'Corners only', ["x' R U' R D2 R' U R D2 R2"]),
  pll('E', 'Corners only', ["x' R U' R' D R U R' u2 R' U R D R' U' R"]),
  pll('T', 'Adjacent swap', ["R U R' U' R' F R2 U' R' U' R U R' F'"], true),
  pll('F', 'Adjacent swap', ["R' U2 R' d' R' F' R2 U' R' U R' F R U' F"]),
  pll('Ja', 'Adjacent swap', ["R' U L' U2 R U' R' U2 R L U'"]),
  pll('Jb', 'Adjacent swap', ["R U R' F' R U R' U' R' F R2 U' R' U'"]),
  pll('Ra', 'Adjacent swap', ["L U2 L' U2 L F' L' U' L U L F L2 U"]),
  pll('Rb', 'Adjacent swap', ["R' U2 R U2 R' F R U R' U' R' F' R2 U'"]),
  pll('Ga', 'Corners and edges cycle', ["R2 u R' U R' U' R u' R2 y' R' U R"]),
  pll('Gb', 'Corners and edges cycle', ["R' U' R y R2 u R' U R U' R u' R2"]),
  pll('Gc', 'Corners and edges cycle', ["R2 u' R U' R U R' u R2 y R U' R'"]),
  pll('Gd', 'Corners and edges cycle', ["R U R' y' R2 u' R U' R' U R' u R2"]),
  pll('V', 'Diagonal swap', ["R' U R' d' R' F' R2 U' R' U R' F R F"]),
  pll('Y', 'Diagonal swap', ["F R U' R' U' R U R' F' R U R' U' R' F R F'"], true),
  pll('Na', 'Diagonal swap', ["L U' R U2 L' U R' L U' R U2 L' U R' U"]),
  pll('Nb', 'Diagonal swap', ["R' U L' U2 R U' L R' U L' U2 R U' L U'"]),
];

// 2-look OLL edge step: ruwix's OLL algorithms, used only to orient the edges.
export const EO_2LOOK: AlgCase[] = [
  { id: 'EO-line', set: 'OLL', name: 'Line', group: '2-look edges', algs: ["F R U R' U' F'"], twoLook: true },
  { id: 'EO-L', set: 'OLL', name: 'L', group: '2-look edges', algs: ["F U R U' R' F'"], twoLook: true },
  { id: 'EO-dot', set: 'OLL', name: 'Dot', group: '2-look edges', algs: ["R U R' U R' F R F' U2 R' F R F'"], twoLook: true },
];

export const ALL_CASES: AlgCase[] = [...F2L, ...OLL, ...PLL];
export const CASE_BY_ID = new Map(ALL_CASES.map((c) => [c.id, c]));
