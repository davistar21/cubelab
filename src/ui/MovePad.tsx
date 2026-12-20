const ROWS = [
  ['R', "R'", 'U', "U'", 'F', "F'"],
  ['L', "L'", 'D', "D'", 'B', "B'"],
  ['r', "r'", 'M', "M'", 'R2', 'U2'],
];
const ROT = ['x', "x'", 'y', "y'", 'z', "z'"];

export default function MovePad({ onMove }: { onMove: (m: string) => void }) {
  return (
    <div className="stack" style={{ gap: 6 }}>
      {ROWS.map((r, i) => (
        <div key={i} className="movepad">
          {r.map((m) => <button key={m} onClick={() => onMove(m)}>{m}</button>)}
        </div>
      ))}
      <div className="movepad">
        {ROT.map((m) => <button key={m} className="rot" onClick={() => onMove(m)}>{m}</button>)}
      </div>
    </div>
  );
}
