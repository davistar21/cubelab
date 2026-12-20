// cstimer-style virtual cube key bindings.
export const KEYMAP: Record<string, string> = {
  i: 'R', k: "R'", w: 'B', o: "B'", s: 'D', l: "D'",
  d: 'L', e: "L'", j: 'U', f: "U'", h: 'F', g: "F'",
  u: 'r', m: "r'", v: 'l', r: "l'",
  ';': 'y', a: "y'", t: 'x', y: 'x', n: "x'", b: "x'", p: 'z', q: "z'",
  '5': 'M', '6': 'M', x: "M'", '.': "M'",
  z: 'd', '/': "d'", c: 'u', ',': "u'",
  '2': 'E', '9': "E'", '1': 'S', '0': "S'",
};

export const KEY_GROUPS: { label: string; keys: [string, string][] }[] = [
  { label: 'Right', keys: [['I', 'R'], ['K', "R'"]] },
  { label: 'Left', keys: [['D', 'L'], ['E', "L'"]] },
  { label: 'Up', keys: [['J', 'U'], ['F', "U'"]] },
  { label: 'Down', keys: [['S', 'D'], ['L', "D'"]] },
  { label: 'Front', keys: [['H', 'F'], ['G', "F'"]] },
  { label: 'Back', keys: [['W', 'B'], ['O', "B'"]] },
  { label: 'Wide', keys: [['U', 'r'], ['M', "r'"], ['V', 'l'], ['R', "l'"], ['C', 'u'], [',', "u'"], ['Z', 'd'], ['/', "d'"]] },
  { label: 'Slice', keys: [['5 / 6', 'M'], ['X / .', "M'"], ['2', 'E'], ['9', "E'"], ['1', 'S'], ['0', "S'"]] },
  { label: 'Rotate', keys: [['T / Y', 'x'], ['B / N', "x'"], [';', 'y'], ['A', "y'"], ['P', 'z'], ['Q', "z'"]] },
];

/** Returns true if the keyboard event should be ignored (typing in an input). */
export function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
}
