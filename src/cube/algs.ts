// CFOP algorithm sets. All cases are generated from the algorithms themselves
// (setup = inverse of the algorithm), and validated by scripts/validate.ts.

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
  f2l(12, 'Corner in top, edge in middle', "R U' R' U F' U F"),
  f2l(13, 'Corner in top, edge in middle', "U F' U F U F' U2 F"),
  f2l(14, 'Corner in top, edge in middle', "U F' U' F U' R U R'"),
  f2l(15, 'Corner in top, edge in middle', "U' R U' R' U' R U2 R'"),
  f2l(16, 'Corner in top, edge in middle', "U' R U R' U F' U' F"),
  f2l(17, 'Corner pointing outwards, edge in top', "R U' R' U2 F' U' F"),
  f2l(18, 'Corner pointing outwards, edge in top', "F' U F U2 R U R'"),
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
  f2l(29, 'Corner pointing upwards, edge in top', "R U R' U2 R U R' U' R U R'"),
  f2l(30, 'Corner pointing upwards, edge in top', "F' U' F U2 F' U' F U F' U' F"),
  f2l(31, 'Corner pointing upwards, edge in top', "U2 R U R' U R U' R'"),
  f2l(32, 'Corner pointing upwards, edge in top', "U2 F' U' F U' F' U F"),
  f2l(33, 'Corner pointing upwards, edge in top', "U R U2 R' U R U' R'"),
  f2l(34, 'Corner pointing upwards, edge in top', "U' F' U2 F U' F' U F"),
  f2l(35, 'Corner pointing upwards, edge in top', "R U2 R' U' R U R'"),
  f2l(36, 'Corner pointing upwards, edge in top', "F' U2 F U F' U' F"),
  f2l(37, 'Corner in bottom, edge in middle', "R U' R' U F' U2 F U F' U2 F"),
  f2l(38, 'Corner in bottom, edge in middle', "R U' R' U R U2 R' U R U' R'"),
  f2l(39, 'Corner in bottom, edge in middle', "R U' R' U' R U R' U' R U2 R'"),
  f2l(40, 'Corner in bottom, edge in middle', "R U R' U' R U' R' U2 F' U' F"),
  f2l(41, 'Corner in bottom, edge in middle', "R U' R' U F' U' F U' F' U' F"),
];

// OLL: standard numbering (1–57).
export const OLL: AlgCase[] = [
  oll(1, 'Dot', ["R U2 R2 F R F' U2 R' F R F'"]),
  oll(2, 'Dot', ["F R U R' U' F' f R U R' U' f'"]),
  oll(3, 'Dot', ["f R U R' U' f' U' F R U R' U' F'"]),
  oll(4, 'Dot', ["f R U R' U' f' U F R U R' U' F'"]),
  oll(17, 'Dot', ["R U R' U R' F R F' U2 R' F R F'"]),
  oll(18, 'Dot', ["r U R' U R U2 r2 U' R U' R' U2 r"]),
  oll(19, 'Dot', ["r' R U R U R' U' M' R' F R F'"]),
  oll(20, 'Dot', ["r U R' U' M2 U R U' R' U' M'"]),
  oll(21, 'Cross (OCLL)', ["R U2 R' U' R U R' U' R U' R'"], true),
  oll(22, 'Cross (OCLL)', ["R U2 R2 U' R2 U' R2 U2 R"], true),
  oll(23, 'Cross (OCLL)', ["R2 D' R U2 R' D R U2 R"], true),
  oll(24, 'Cross (OCLL)', ["r U R' U' r' F R F'"], true),
  oll(25, 'Cross (OCLL)', ["F' r U R' U' r' F R"], true),
  oll(26, 'Cross (OCLL)', ["R U2 R' U' R U' R'"], true),
  oll(27, 'Cross (OCLL)', ["R U R' U R U2 R'"], true),
  oll(28, 'Corners oriented', ["r U R' U' r' R U R U' R'"]),
  oll(57, 'Corners oriented', ["R U R' U' M' U R U' r'"]),
  oll(51, 'Line', ["F U R U' R' U R U' R' F'"]),
  oll(52, 'Line', ["R U R' U R U' B U' B' R'"]),
  oll(55, 'Line', ["R' F R U R U' R2 F' R2 U' R' U R U R'"]),
  oll(56, 'Line', ["r' U' r U' R' U R U' R' U R r' U r"]),
  oll(5, 'Square', ["r' U2 R U R' U r"]),
  oll(6, 'Square', ["r U2 R' U' R U' r'"]),
  oll(7, 'Small lightning bolt', ["r U R' U R U2 r'"]),
  oll(8, 'Small lightning bolt', ["l' U' L U' L' U2 l"]),
  oll(11, 'Small lightning bolt', ["r U R' U R' F R F' R U2 r'"]),
  oll(12, 'Small lightning bolt', ["M' R' U' R U' R' U2 R U' M"]),
  oll(39, 'Big lightning bolt', ["L F' L' U' L U F U' L'"]),
  oll(40, 'Big lightning bolt', ["R' F R U R' U' F' U R"]),
  oll(9, 'Fish', ["R U R' U' R' F R2 U R' U' F'"]),
  oll(10, 'Fish', ["R U R' U R' F R F' R U2 R'"]),
  oll(35, 'Fish', ["R U2 R2 F R F' R U2 R'"]),
  oll(37, 'Fish', ["F R' F' R U R U' R'"]),
  oll(13, 'Knight move', ["F U R U' R2 F' R U R U' R'"]),
  oll(14, 'Knight move', ["R' F R U R' F' R F U' F'"]),
  oll(15, 'Knight move', ["r' U' r R' U' R U r' U r"]),
  oll(16, 'Knight move', ["r U r' R U R' U' r U' r'"]),
  oll(29, 'Awkward', ["R U R' U' R U' R' F' U' F R U R'"]),
  oll(30, 'Awkward', ["F R' F R2 U' R' U' R U R' F2"]),
  oll(41, 'Awkward', ["R U R' U R U2 R' F R U R' U' F'"]),
  oll(42, 'Awkward', ["R' U' R U' R' U2 R F R U R' U' F'"]),
  oll(31, 'P shape', ["R' U' F U R U' R' F' R"]),
  oll(32, 'P shape', ["L U F' U' L' U L F L'"]),
  oll(43, 'P shape', ["F' U' L' U L F"]),
  oll(44, 'P shape', ["F U R U' R' F'"]),
  oll(33, 'T shape', ["R U R' U' R' F R F'"]),
  oll(45, 'T shape', ["F R U R' U' F'"]),
  oll(34, 'C shape', ["R U R2 U' R' F R U R U' F'"]),
  oll(46, 'C shape', ["R' U' R' F R F' U R"]),
  oll(36, 'W shape', ["L' U' L U' L' U L U L F' L' F"]),
  oll(38, 'W shape', ["R U R' U R U' R' U' R' F R F'"]),
  oll(47, 'L shape', ["R' U' R' F R F' R' F R F' U R"]),
  oll(48, 'L shape', ["F R U R' U' R U R' U' F'"]),
  oll(49, 'L shape', ["r U' r2 U r2 U r2 U' r"]),
  oll(50, 'L shape', ["r' U r2 U' r2 U' r2 U r'"]),
  oll(53, 'L shape', ["l' U2 L U L' U' L U L' U l"]),
  oll(54, 'L shape', ["r U2 R' U' R U R' U' R U' r'"]),
];

// PLL: standard names. The first algorithm of each case is ruwix's (their labels:
// A1=Aa A2=Ab U1=Ub U2=Ua J1=Ja J2=Jb R1=Ra R2=Rb G1..G4=Ga..Gd N1=Na N2=Nb); the rest are alternatives.
// Aa, Ab and E get the closing rotation ruwix leaves off, so white ends on top again.
// scripts/pllaudit.ts checks every one against its name.
export const PLL: AlgCase[] = [
  pll('Ua', 'Edges only', ["R U' R U R U R U' R' U' R2", "M2 U M U2 M' U M2"], true),
  pll('Ub', 'Edges only', ["R2 U R U R' U' R' U' R' U R'", "M2 U' M U2 M' U' M2"], true),
  pll('H', 'Edges only', ['M2 U M2 U2 M2 U M2'], true),
  pll('Z', 'Edges only', ["M2 U M2 U M' U2 M2 U2 M' U2", "M' U M2 U M2 U M' U2 M2"], true),
  pll('Aa', 'Corners only', ["x R' U R' D2 R U' R' D2 R2 x'"], true),
  pll('Ab', 'Corners only', ["x' R U' R D2 R' U R D2 R2 x", "x R2 D2 R U R' D2 R U' R x'"]),
  pll('E', 'Corners only', ["x' R U' R' D R U R' u2 R' U R D R' U' R y2 x", "x' R U' R' D R U R' D' R U R' D R U' R' D' x"]),
  pll('T', 'Adjacent swap', ["R U R' U' R' F R2 U' R' U' R U R' F'"], true),
  pll('F', 'Adjacent swap', ["R' U2 R' d' R' F' R2 U' R' U R' F R U' F", "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R"]),
  pll('Ja', 'Adjacent swap', ["R' U L' U2 R U' R' U2 R L U'", "x R2 F R F' R U2 r' U r U2 x'", "R' U L' U2 R U' R' U2 R L"]),
  pll('Jb', 'Adjacent swap', ["R U R' F' R U R' U' R' F R2 U' R' U'", "R U R' F' R U R' U' R' F R2 U' R'"]),
  pll('Ra', 'Adjacent swap', ["L U2 L' U2 L F' L' U' L U L F L2 U", "R U' R' U' R U R D R' U' R D' R' U2 R'"]),
  pll('Rb', 'Adjacent swap', ["R' U2 R U2 R' F R U R' U' R' F' R2 U'", "R2 F R U R U' R' F' R U2 R' U2 R"]),
  pll('Ga', 'G perms', ["R2 u R' U R' U' R u' R2 y' R' U R", "R2 U R' U R' U' R U' R2 U' D R' U R D'"]),
  pll('Gb', 'G perms', ["R' U' R y R2 u R' U R U' R u' R2", "R' U' R U D' R2 U R' U R U' R U' R2 D"]),
  pll('Gc', 'G perms', ["R2 u' R U' R U R' u R2 y R U' R'", "R2 U' R U' R U R' U R2 U D' R U' R' D"]),
  pll('Gd', 'G perms', ["R U R' y' R2 u' R U' R' U R' u R2", "R U R' U' D R2 U' R U' R' U R' U R2 D'"]),
  pll('V', 'Diagonal swap', ["R' U R' d' R' F' R2 U' R' U R' F R F", "R' U R' U' y R' F' R2 U' R' U R' F R F"]),
  pll('Y', 'Diagonal swap', ["F R U' R' U' R U R' F' R U R' U' R' F R F'"], true),
  pll('Na', 'Diagonal swap', ["L U' R U2 L' U R' L U' R U2 L' U R' U", "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'"]),
  pll('Nb', 'Diagonal swap', ["R' U L' U2 R U' L R' U L' U2 R U' L U'", "R' U R U' R' F' U' F R U R' F R' F' R U' R"]),
];

// 2-look OLL edge-orientation step (not full OLL cases).
export const EO_2LOOK: AlgCase[] = [
  { id: 'EO-line', set: 'OLL', name: 'Line', group: '2-look edges', algs: ["F R U R' U' F'"], twoLook: true },
  { id: 'EO-L', set: 'OLL', name: 'L', group: '2-look edges', algs: ["f R U R' U' f'"], twoLook: true },
  { id: 'EO-dot', set: 'OLL', name: 'Dot', group: '2-look edges', algs: ["F R U R' U' F' f R U R' U' f'"], twoLook: true },
];

export const ALL_CASES: AlgCase[] = [...F2L, ...OLL, ...PLL];
export const CASE_BY_ID = new Map(ALL_CASES.map((c) => [c.id, c]));

/** What each PLL does. Letters are just names (several match the arrow shape); a/b are the two variants. */
export const PLL_NOTES: Record<string, string> = {
  Ua: 'Three edges cycle. Ua and Ub cycle them in opposite directions. Ruwix calls this U 2.',
  Ub: 'Three edges cycle, the opposite direction to Ua. Ruwix calls this U 1.',
  H: 'Both pairs of opposite edges swap. The arrows make an H (a plus sign).',
  Z: 'Two pairs of neighbouring edges swap. The arrows zig-zag like a Z.',
  Aa: 'Three corners cycle; edges stay. Aa and Ab cycle in opposite directions. Ruwix calls this A 1.',
  Ab: 'Three corners cycle, the opposite direction to Aa. Ruwix calls this A 2.',
  E: 'All four corners move: two pairs swap. Edges stay.',
  T: 'Two neighbouring corners swap, and the left and right edges swap. The arrows make a T.',
  F: 'Two neighbouring corners swap, plus an edge swap.',
  Ja: 'Two neighbouring corners and two neighbouring edges swap, leaving a solved bar. Ruwix calls this J 1.',
  Jb: 'Two neighbouring corners and two neighbouring edges swap (the other J). Ruwix calls this J 2.',
  Ra: 'Two neighbouring corners swap, plus an edge swap (Ra and Rb are mirrors). Ruwix calls this R 1.',
  Rb: 'Two neighbouring corners swap, plus an edge swap (the other R). Ruwix calls this R 2.',
  Ga: 'Three corners and three edges cycle. There are four G perms: a, b, c, d. Ruwix calls this G 1.',
  Gb: 'Three corners and three edges cycle. Ruwix calls this G 2.',
  Gc: 'Three corners and three edges cycle. Ruwix calls this G 3.',
  Gd: 'Three corners and three edges cycle. Ruwix calls this G 4.',
  V: 'Two diagonal corners swap, plus an edge swap.',
  Y: 'Two diagonal corners swap, plus an edge swap.',
  Na: 'Two diagonal corners swap and two opposite edges swap. Na and Nb are mirrors. Ruwix calls this N 1.',
  Nb: 'Two diagonal corners swap and two opposite edges swap (the other N). Ruwix calls this N 2.',
};
