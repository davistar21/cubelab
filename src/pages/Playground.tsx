import { useCallback, useEffect, useRef, useState } from 'react';
import { HelpButton } from '../ui/Help';
import Cube3D, { type Cube3DHandle } from '../ui/Cube3D';
import MovePad from '../ui/MovePad';
import { Icon } from '../ui/Icon';
import { useApp } from '../App';
import { KEYMAP, KEY_GROUPS, isTyping } from '../cube/keymap';
import {
  ALL_ROTATIONS, SOLVED, applyAlg, applyMove, invertMoves, isSolved, moveToString, parseAlg, simplify, type Move, countMoves,
} from '../cube/engine';
import { randomStateScramble, solveState } from '../cube/solver';
import { solveCross } from '../cube/cross';
import type { Face } from '../cube/engine';
import { formatTime } from '../ui/format';
import { cap, holdText } from '../cube/colors';

type Phase = 'free' | 'scrambled' | 'solving' | 'done';

export default function Playground() {
  const { settings, scheme } = useApp();
  const cube = useRef<Cube3DHandle>(null);
  const state = useRef(SOLVED); // logical state after all queued moves
  const [history, setHistory] = useState<Move[]>([]);
  const [redo, setRedo] = useState<Move[]>([]);
  const [scramble, setScramble] = useState('');
  const [busy, setBusy] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('free');
  const [solveStart, setSolveStart] = useState(0);
  const [result, setResult] = useState<{ time: number; moves: number } | null>(null);
  const [now, setNow] = useState(0);
  const [showKeys, setShowKeys] = useState(true);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const movesSinceScramble = useRef(0);
  const solveStartRef = useRef(0);

  const doMoves = useCallback((moves: Move[], record = true) => {
    if (!moves.length) return;
    for (const m of moves) state.current = applyMove(state.current, m);
    cube.current?.play(moves);
    setHint(null);
    if (record) {
      setHistory((h) => [...h, ...moves]);
      setRedo([]);
    }
    // virtual solve timing
    if (phaseRef.current === 'scrambled') {
      setPhase('solving');
      solveStartRef.current = performance.now();
      setSolveStart(solveStartRef.current);
      movesSinceScramble.current = 0;
    }
    if (phaseRef.current === 'scrambled' || phaseRef.current === 'solving') {
      movesSinceScramble.current += countMoves(moves);
      if (isSolved(state.current)) {
        setPhase('done');
        setResult({ time: performance.now() - solveStartRef.current, moves: movesSinceScramble.current });
      }
    }
  }, []);

  // live clock while solving
  useEffect(() => {
    if (phase !== 'solving') return;
    let raf = 0;
    const tick = () => { setNow(performance.now()); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      const last = h[h.length - 1];
      const inv = invertMoves([last]);
      for (const m of inv) state.current = applyMove(state.current, m);
      cube.current?.play(inv);
      setRedo((r) => [last, ...r]);
      return h.slice(0, -1);
    });
  }, []);
  const redoMove = useCallback(() => {
    setRedo((r) => {
      if (!r.length) return r;
      const [m, ...rest] = r;
      state.current = applyMove(state.current, m);
      cube.current?.play([m]);
      setHistory((h) => [...h, m]);
      return rest;
    });
  }, []);

  const reset = useCallback(() => {
    state.current = SOLVED;
    cube.current?.setState(SOLVED);
    cube.current?.resetView();
    setHistory([]); setRedo([]); setScramble(''); setHint(null); setPhase('free'); setResult(null);
  }, []);

  const doScramble = useCallback(async () => {
    setBusy('Scrambling…');
    const scr = await randomStateScramble();
    setBusy('');
    state.current = applyAlg(SOLVED, scr);
    cube.current?.setState(state.current);
    setScramble(scr); setHistory([]); setRedo([]); setHint(null); setResult(null);
    setPhase('scrambled');
  }, []);

  const autoSolve = useCallback(async () => {
    // bring centres home first (if the user rotated the cube)
    let rot = '';
    for (const r of ALL_ROTATIONS) if (applyAlg(state.current, r).slice(4, 5) === 'U' && applyAlg(state.current, r)[22] === 'F') { rot = r; break; }
    const base = applyAlg(state.current, rot);
    if (isSolved(base)) return;
    setBusy('Solving…');
    try {
      const sol = await solveState(base);
      setPhase('free');
      doMoves(parseAlg(`${rot} ${sol}`));
    } catch {
      setHint('Could not solve this state.');
    } finally { setBusy(''); }
  }, [doMoves]);

  const crossHint = useCallback(() => {
    // cross on the bottom face of the current hold
    const r = solveCross(state.current, 'D' as Face, 1);
    setHint(r.length === 0 ? `${cap(scheme.names.D)} cross is already solved.` : `${r.rotation ? r.rotation + '  ' : ''}${r.solutions[0]}  ·  ${r.length} moves (optimal)`);
  }, [scheme]);

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redoMove() : undo(); }
        return;
      }
      if (e.key === 'Escape') { reset(); return; }
      if (e.key === ' ') { e.preventDefault(); doScramble(); return; }
      if (e.key === 'Backspace') { e.preventDefault(); undo(); return; }
      const mv = KEYMAP[e.key.toLowerCase()];
      if (mv) { e.preventDefault(); doMoves(parseAlg(mv)); }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [doMoves, undo, redoMove, reset, doScramble]);

  const shown = simplify(history);
  const elapsed = phase === 'solving' ? now - solveStart : result?.time ?? 0;

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="row" style={{ gap: 4 }}><h1>Playground</h1><HelpButton page="play" /></div>
          <p>Turn the cube with your keyboard<span className="only-mobile"> or the move pad</span>. Drag to look around.</p>
        </div>
        <div className="row">
          <button className="btn primary" onClick={doScramble} disabled={!!busy}><Icon name="shuffle" />Scramble</button>
          <button className="btn" onClick={reset}><Icon name="reset" />Reset</button>
        </div>
      </div>

      <div className="grid-2">
        <div className="stack">
          <div className="stage">
            <Cube3D ref={cube} scheme={scheme} speed={settings.speed} />
            <div className="stage-overlay">
              <div className="row">
                {(phase === 'solving' || phase === 'done') && (
                  <span className="chip accent" style={{ height: 30, fontSize: 15, padding: '0 14px' }}>
                    {formatTime(elapsed)}{phase === 'done' && result ? ` · ${result.moves} moves · ${(result.moves / (result.time / 1000)).toFixed(2)} tps` : ''}
                  </span>
                )}
                {phase === 'done' && <span className="chip learned" style={{ height: 30 }}>Solved</span>}
              </div>
              <div className="row">
                <button className="btn icon sm" onClick={undo} disabled={!history.length} title="Undo (Backspace)"><Icon name="undo" /></button>
                <button className="btn icon sm" onClick={redoMove} disabled={!redo.length} title="Redo (Ctrl+Shift+Z)"><Icon name="redo" /></button>
              </div>
            </div>
          </div>
          <div className="only-mobile">
            <MovePad onMove={(m) => doMoves(parseAlg(m))} />
          </div>
        </div>

        <div className="stack">
          {scramble && (
            <div className="card">
              <h3>Scramble</h3>
              <div key={scramble} className="alg" style={{ marginTop: 8, fontSize: 16, lineHeight: 1.5 }}>{scramble}</div>
              <p className="faint" style={{ margin: '8px 0 0', fontSize: 13 }}>{holdText(scheme)}. The timer starts on your first move.</p>
            </div>
          )}
          <div className="card">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h3>Moves {shown.length ? `· ${countMoves(shown)}` : ''}</h3>
              <button className="btn ghost sm" disabled={!shown.length} onClick={() => navigator.clipboard?.writeText(shown.map(moveToString).join(' '))}><Icon name="copy" />Copy</button>
            </div>
            <div className="moves" style={{ marginTop: 8 }}>
              {shown.length ? shown.map((m, i) => <span key={i} className="done">{moveToString(m)}</span>) : <span className="faint" style={{ padding: 0 }}>No moves yet</span>}
            </div>
          </div>
          <div className="row">
            <button className="btn" onClick={crossHint}><Icon name="eye" />Optimal {scheme.names.D} cross</button>
            <button className="btn" onClick={autoSolve} disabled={!!busy}><Icon name="wand" />Solve it</button>
            <button className="btn ghost" onClick={() => doMoves(parseAlg('z2'))} title="Flip (z2)"><Icon name="flip" />z2</button>
          </div>
          {(hint || busy) && <div key={busy || hint} className="card alg" style={{ fontSize: 15 }}>{busy || hint}</div>}

          <div className="panel hide-mobile">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h3><Icon name="keyboard" size={14} /> Keys</h3>
              <button className="btn ghost sm" onClick={() => setShowKeys((v) => !v)}>{showKeys ? 'Hide' : 'Show'}</button>
            </div>
            {showKeys && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px 18px', marginTop: 12 }}>
                  {KEY_GROUPS.map((g) => (
                    <div key={g.label}>
                      <div className="faint" style={{ fontSize: 12, fontWeight: 800, marginBottom: 4 }}>{g.label}</div>
                      <div className="row" style={{ gap: 6 }}>
                        {g.keys.map(([k, m]) => (
                          <span key={k + m} className="row" style={{ gap: 4, fontSize: 13, fontWeight: 700 }}><span className="kbd">{k}</span>{m}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="faint" style={{ fontSize: 13, margin: '12px 0 0' }}>
                  <span className="kbd">Space</span> scramble · <span className="kbd">Esc</span> reset · <span className="kbd">⌫</span> undo
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
