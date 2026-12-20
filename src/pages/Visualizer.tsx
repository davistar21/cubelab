import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Cube3D, { type Cube3DHandle } from '../ui/Cube3D';
import { Icon } from '../ui/Icon';
import { useApp } from '../App';
import { SOLVED, applyAlg, applyMoves, invertMoves, moveToString, parseAlg, countMoves } from '../cube/engine';
import { ALL_CASES, CASE_BY_ID } from '../cube/algs';
import { algsFor } from '../store';
import { isTyping } from '../cube/keymap';
import type { TopColor } from '../cube/colors';

type Mode = 'case' | 'solved';

export default function Visualizer({ param }: { param: string }) {
  const { settings, setSettings, customAlgs } = useApp();
  const cube = useRef<Cube3DHandle>(null);

  const initialCase = CASE_BY_ID.get(param);
  const [alg, setAlg] = useState(() => (initialCase ? algsFor(initialCase, customAlgs)[0] : param.startsWith('alg=') ? param.slice(4) : "R U R' U' R' F R2 U' R' U' R U R' F'"));
  const [setup, setSetup] = useState('');
  const [mode, setMode] = useState<Mode>(initialCase || !param ? 'case' : 'solved');
  const [top, setTop] = useState<TopColor>('yellow');
  const [caseId, setCaseId] = useState(initialCase?.id ?? (param ? '' : 'PLL-T'));
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const fifo = useRef<number[]>([]);
  const indexRef = useRef(0);
  indexRef.current = index;

  // when the route param changes (e.g. "Watch" from the library)
  useEffect(() => {
    const c = CASE_BY_ID.get(param);
    if (c) { setCaseId(c.id); setAlg(algsFor(c, customAlgs)[0]); setMode('case'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [param]);

  const moves = useMemo(() => parseAlg(alg), [alg]);
  const start = useMemo(() => {
    const s = applyAlg(SOLVED, setup);
    return mode === 'case' ? applyMoves(s, invertMoves(moves)) : s;
  }, [moves, setup, mode]);
  const stateAt = useCallback((i: number) => applyMoves(start, moves.slice(0, i)), [start, moves]);

  const jump = useCallback((i: number) => {
    const k = Math.max(0, Math.min(moves.length, i));
    fifo.current = [];
    cube.current?.setState(stateAt(k));
    setIndex(k);
  }, [moves.length, stateAt]);

  // reset whenever the algorithm / start changes
  useEffect(() => { setPlaying(false); jump(0); }, [start, jump]);

  const stepFwd = useCallback(() => {
    const i = indexRef.current + fifo.current.reduce((a, b) => a + b, 0);
    if (i >= moves.length) return;
    fifo.current.push(1);
    cube.current?.play([moves[i]]);
  }, [moves]);
  const stepBack = useCallback(() => {
    const i = indexRef.current + fifo.current.reduce((a, b) => a + b, 0);
    if (i <= 0) return;
    fifo.current.push(-1);
    cube.current?.play(invertMoves([moves[i - 1]]));
  }, [moves]);

  const onState = useCallback(() => {
    const d = fifo.current.shift() ?? 0;
    setIndex((i) => i + d);
  }, []);

  // play loop: keep one move queued while playing
  useEffect(() => {
    if (!playing) return;
    const pendingIndex = index + fifo.current.reduce((a, b) => a + b, 0);
    if (pendingIndex >= moves.length) {
      if (fifo.current.length) return;
      if (loop) {
        const t = setTimeout(() => jump(0), 700);
        return () => clearTimeout(t);
      }
      setPlaying(false);
      return;
    }
    if (!fifo.current.length) stepFwd();
  }, [playing, index, moves.length, loop, jump, stepFwd]);

  const togglePlay = useCallback(() => {
    if (!playing && index >= moves.length) jump(0);
    setPlaying((p) => !p);
  }, [playing, index, moves.length, jump]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      if (e.key === ' ') { e.preventDefault(); togglePlay(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); setPlaying(false); stepFwd(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); setPlaying(false); stepBack(); }
      else if (e.key === 'Home') jump(0);
      else if (e.key === 'End') jump(moves.length);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [togglePlay, stepFwd, stepBack, jump, moves.length]);

  const pickCase = (id: string) => {
    setCaseId(id);
    const c = CASE_BY_ID.get(id);
    if (c) { setAlg(algsFor(c, customAlgs)[0]); setMode('case'); setSetup(''); }
  };
  const current = CASE_BY_ID.get(caseId);
  const caseAlgs = current ? algsFor(current, customAlgs) : [];

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Visualizer</h1>
          <p>Type any algorithm, or pick a case, and watch it move by move.</p>
        </div>
        <div className="seg">
          <button className={top === 'yellow' ? 'on' : ''} onClick={() => setTop('yellow')}>Yellow top</button>
          <button className={top === 'white' ? 'on' : ''} onClick={() => setTop('white')}>White top</button>
        </div>
      </div>

      <div className="grid-2">
        <div className="stack">
          <div className="stage">
            <Cube3D ref={cube} topColor={top} speed={settings.speed} onState={onState} initialState={start} />
          </div>
          <div className="card stack" style={{ gap: 14 }}>
            <div className="row" style={{ justifyContent: 'center', gap: 6 }}>
              <button className="btn icon" onClick={() => { setPlaying(false); jump(0); }} title="Start (Home)"><Icon name="reset" /></button>
              <button className="btn icon" onClick={() => { setPlaying(false); stepBack(); }} title="Step back (←)"><Icon name="back" /></button>
              <button className="btn primary icon" style={{ width: 52, height: 52 }} onClick={togglePlay} title="Play / pause (Space)"><Icon name={playing ? 'pause' : 'play'} /></button>
              <button className="btn icon" onClick={() => { setPlaying(false); stepFwd(); }} title="Step forward (→)"><Icon name="fwd" /></button>
              <button className={`btn sm ${loop ? 'primary' : ''}`} onClick={() => setLoop((l) => !l)}>Loop</button>
            </div>
            <input type="range" min={0} max={moves.length} value={index} onChange={(e) => { setPlaying(false); jump(+e.target.value); }} aria-label="Scrub" />
            <div className="moves">
              {moves.map((m, i) => (
                <span key={i} className={`click ${i === index - 1 ? 'cur' : i < index ? 'done' : ''}`} onClick={() => { setPlaying(false); jump(i + 1); }}>{moveToString(m)}</span>
              ))}
            </div>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>{index} / {moves.length} · {countMoves(moves)} moves</span>
              <label className="row" style={{ gap: 8, fontSize: 13, fontWeight: 700, minWidth: 200 }}>
                <span className="muted">Speed</span>
                <input type="range" min={40} max={600} step={10} value={640 - settings.speed} onChange={(e) => setSettings({ speed: 640 - +e.target.value })} />
              </label>
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="card stack">
            <h3>Case</h3>
            <select value={caseId} onChange={(e) => pickCase(e.target.value)}>
              <option value="">Custom algorithm</option>
              {(['F2L', 'OLL', 'PLL'] as const).map((set) => (
                <optgroup key={set} label={set}>
                  {ALL_CASES.filter((c) => c.set === set).sort((a, b) => (set === 'PLL' ? 0 : +a.name - +b.name)).map((c) => (
                    <option key={c.id} value={c.id}>{set} {c.name} · {c.group}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            {caseAlgs.length > 1 && (
              <div className="stack" style={{ gap: 6 }}>
                {caseAlgs.map((a) => (
                  <button key={a} className={`btn sm ${a === alg ? 'primary' : ''}`} style={{ justifyContent: 'flex-start', height: 'auto', padding: '8px 12px', whiteSpace: 'normal', textAlign: 'left' }} onClick={() => setAlg(a)}>
                    <span className="alg">{a}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="card stack">
            <h3>Algorithm</h3>
            <textarea value={alg} onChange={(e) => { setAlg(e.target.value); setCaseId(''); }} spellCheck={false} className="alg" style={{ fontSize: 16 }} />
            <div className="seg" style={{ alignSelf: 'flex-start' }}>
              <button className={mode === 'case' ? 'on' : ''} onClick={() => setMode('case')}>Show as case</button>
              <button className={mode === 'solved' ? 'on' : ''} onClick={() => setMode('solved')}>Apply to solved</button>
            </div>
            <p className="faint" style={{ margin: 0, fontSize: 13 }}>
              {mode === 'case' ? 'Starts from the case this algorithm solves, so playing it ends solved.' : 'Starts solved and applies the moves.'}
            </p>
            <h3 style={{ marginTop: 6 }}>Setup moves (optional)</h3>
            <input type="text" value={setup} onChange={(e) => setSetup(e.target.value)} placeholder="e.g. U2 or a scramble" className="alg" spellCheck={false} />
          </div>
          <p className="faint hide-mobile" style={{ fontSize: 13, margin: 0 }}>
            <span className="kbd">Space</span> play/pause · <span className="kbd">←</span> <span className="kbd">→</span> step · <span className="kbd">Home</span> <span className="kbd">End</span> jump
          </p>
        </div>
      </div>
    </div>
  );
}
