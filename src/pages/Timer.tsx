import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HelpButton } from '../ui/Help';
import { useApp } from '../App';
import { useStored, type Solve } from '../store';
import { averageOf, effective, formatTime, meanOf } from '../ui/format';
import { randomStateScramble, onSolverReady, solverReady } from '../cube/solver';
import { NetView } from '../ui/CaseDiagram';
import { SOLVED, applyAlg } from '../cube/engine';
import { Icon } from '../ui/Icon';
import { isTyping } from '../cube/keymap';

type Phase = 'idle' | 'holding' | 'ready' | 'inspecting' | 'insp-holding' | 'insp-ready' | 'running';
const HOLD_MS = 300;
const PHASES = ['Cross', 'F2L', 'OLL', 'PLL'];

export function useHoldTimer(opts: { inspection: boolean; splits: number; onDone: (ms: number, penalty: 0 | 2 | -1, splits: number[]) => void; enabled?: boolean }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [display, setDisplay] = useState(0);
  const [splits, setSplits] = useState<number[]>([]);
  const st = useRef({ phase: 'idle' as Phase, holdAt: 0, holdTimer: 0, inspStart: 0, start: 0, splits: [] as number[], penalty: 0 as 0 | 2 | -1 });
  const optsRef = useRef(opts);
  optsRef.current = opts;

  const set = (p: Phase) => { st.current.phase = p; setPhase(p); };

  useEffect(() => {
    if (phase !== 'running' && phase !== 'inspecting' && phase !== 'insp-holding' && phase !== 'insp-ready') return;
    let raf = 0;
    const tick = () => {
      const s = st.current;
      if (s.phase === 'running') setDisplay(performance.now() - s.start);
      else setDisplay(performance.now() - s.inspStart);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const down = useCallback(() => {
    const s = st.current;
    const o = optsRef.current;
    if (o.enabled === false) return;
    if (s.phase === 'running') {
      const t = performance.now() - s.start;
      if (s.splits.length < o.splits) {
        s.splits = [...s.splits, t];
        setSplits(s.splits);
        return;
      }
      set('idle');
      setDisplay(t);
      o.onDone(t, s.penalty, s.splits);
      return;
    }
    if (s.phase === 'idle' || s.phase === 'inspecting') {
      const insp = s.phase === 'inspecting';
      set(insp ? 'insp-holding' : 'holding');
      clearTimeout(s.holdTimer);
      s.holdTimer = window.setTimeout(() => {
        if (st.current.phase === 'holding') set('ready');
        if (st.current.phase === 'insp-holding') set('insp-ready');
      }, o.inspection && !insp ? 0 : HOLD_MS);
    }
  }, []);

  const up = useCallback(() => {
    const s = st.current;
    const o = optsRef.current;
    clearTimeout(s.holdTimer);
    if (s.phase === 'holding') { set('idle'); return; }
    if (s.phase === 'insp-holding') { set('inspecting'); return; }
    if (s.phase === 'ready' && o.inspection) {
      s.inspStart = performance.now();
      set('inspecting');
      return;
    }
    if (s.phase === 'ready' || s.phase === 'insp-ready') {
      const insp = s.phase === 'insp-ready' ? performance.now() - s.inspStart : 0;
      s.penalty = insp > 17000 ? -1 : insp > 15000 ? 2 : 0;
      s.start = performance.now();
      s.splits = [];
      setSplits([]);
      set('running');
    }
  }, []);

  const cancel = useCallback(() => { clearTimeout(st.current.holdTimer); set('idle'); setDisplay(0); }, []);

  return { phase, display, splits, down, up, cancel };
}

export default function Timer() {
  const { settings, setSettings, scheme } = useApp();
  const [solves, setSolves] = useStored<Solve[]>('solves', []);
  const [scramble, setScramble] = useState('');
  const [last, setLast] = useState<Solve | null>(null);
  const [ready, setReady] = useState(solverReady());
  const zone = useRef<HTMLDivElement>(null);

  const next = useCallback(async () => setScramble(await randomStateScramble()), []);
  useEffect(() => { next(); }, [next]);
  useEffect(() => onSolverReady(() => setReady(true)), []);

  const timer = useHoldTimer({
    inspection: settings.inspection,
    splits: settings.splits ? 3 : 0,
    onDone: (ms, penalty, splits) => {
      const s: Solve = { id: Date.now(), time: ms, penalty, scramble, date: Date.now(), splits: splits.length ? splits : undefined };
      setSolves((p) => [s, ...p]);
      setLast(s);
      next();
    },
  });
  const { phase, display, down, up, cancel } = timer;

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      if (e.key === ' ') { e.preventDefault(); if (!e.repeat) down(); }
      else if (e.key === 'Escape') cancel();
      else if (phase === 'running') { e.preventDefault(); down(); } // any key stops
    };
    const ku = (e: KeyboardEvent) => { if (e.key === ' ' && !isTyping(e)) { e.preventDefault(); up(); } };
    addEventListener('keydown', kd);
    addEventListener('keyup', ku);
    return () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); };
  }, [down, up, cancel, phase]);

  const update = (id: number, p: Partial<Solve>) => setSolves((list) => list.map((s) => (s.id === id ? { ...s, ...p } : s)));
  const remove = (id: number) => setSolves((list) => list.filter((s) => s.id !== id));

  const stats = useMemo(() => {
    const bestOf = (n: number) => {
      let best: number | null = null;
      for (let i = 0; i + n <= solves.length && i < 2000; i++) {
        const a = averageOf(solves.slice(i), n);
        if (a != null && isFinite(a) && (best == null || a < best)) best = a;
      }
      return best;
    };
    const finite = solves.map(effective).filter(isFinite);
    return {
      best: finite.length ? Math.min(...finite) : null,
      ao5: averageOf(solves, 5), ao12: averageOf(solves, 12), ao100: averageOf(solves, 100),
      bestAo5: bestOf(5), bestAo12: bestOf(12),
      mean: meanOf(finite),
    };
  }, [solves]);

  const splitAvg = useMemo(() => {
    const withSplits = solves.filter((s) => s.splits?.length === 3 && s.penalty !== -1).slice(0, 12);
    if (!withSplits.length) return null;
    return PHASES.map((_, k) => meanOf(withSplits.map((s) => {
      const pts = [0, ...s.splits!, s.time];
      return pts[k + 1] - pts[k];
    })));
  }, [solves]);

  const running = phase === 'running';
  const inspecting = phase === 'inspecting' || phase === 'insp-holding' || phase === 'insp-ready';
  const inspLeft = 15 - Math.floor(display / 1000);
  const big = inspecting
    ? inspLeft > 0 ? String(inspLeft) : inspLeft > -2 ? '+2' : 'DNF'
    : phase === 'idle' && last ? formatTime(effective(last)) : formatTime(display, running ? 1 : 2);
  const cls = phase === 'holding' || phase === 'insp-holding' ? 'hold' : phase === 'ready' || phase === 'insp-ready' ? 'ready' : inspecting ? 'inspect' : '';

  return (
    <div>
      <div className="page-head" style={{ opacity: running || inspecting ? 0.15 : 1, transition: 'opacity .2s' }}>
        <div>
          <div className="row" style={{ gap: 4 }}><h1>Timer</h1><HelpButton page="timer" /></div>
          <p>Hold <span className="kbd">Space</span> (or press and hold the timer) and release to start.</p>
        </div>
        <div className="row">
          <label className="check"><input type="checkbox" checked={settings.inspection} onChange={(e) => setSettings({ inspection: e.target.checked })} />Inspection</label>
          <label className="check"><input type="checkbox" checked={settings.splits} onChange={(e) => setSettings({ splits: e.target.checked })} />Phase splits</label>
        </div>
      </div>

      <div className="stack" style={{ gap: 18 }}>
        <div className="card" style={{ opacity: running ? 0.1 : 1, transition: 'opacity .2s' }}>
          <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
            <div key={scramble} className="scramble-text" style={{ flex: 1 }}>{scramble || '…'}</div>
            <button className="btn ghost icon sm" onClick={next} title="New scramble"><Icon name="shuffle" /></button>
          </div>
          {!ready && <p className="faint" style={{ textAlign: 'center', fontSize: 12, margin: '6px 0 0' }}>Random-move scramble while the solver warms up (random-state scrambles take over in a few seconds).</p>}
        </div>

        <div ref={zone} className="timer-zone"
          onPointerDown={(e) => { e.preventDefault(); down(); }}
          onPointerUp={(e) => { e.preventDefault(); up(); }}
          onPointerCancel={() => cancel()}
          onContextMenu={(e) => e.preventDefault()}>
          <div className={`timer-display ${cls}`}>{big}</div>
          {settings.splits && (running || timer.splits.length > 0 || last?.splits) && (
            <div className="row" style={{ justifyContent: 'center', gap: 18, marginTop: 14 }}>
              {PHASES.map((p, k) => {
                const sp = running ? timer.splits : last?.splits ?? [];
                const end = k < sp.length ? sp[k] : !running && k === 3 && last ? last.time : null;
                const startT = k === 0 ? 0 : sp[k - 1];
                return (
                  <div key={p} style={{ textAlign: 'center', opacity: end == null ? 0.35 : 1 }}>
                    <div className="faint" style={{ fontSize: 12, fontWeight: 800 }}>{p}</div>
                    <div style={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{end != null && startT != null ? formatTime(end - startT) : '–'}</div>
                  </div>
                );
              })}
            </div>
          )}
          {settings.splits && running && <p className="faint" style={{ textAlign: 'center', fontSize: 13, margin: '10px 0 0' }}>Tap at the end of each phase · {3 - timer.splits.length} split{3 - timer.splits.length === 1 ? '' : 's'} left, then stop</p>}
        </div>

        <div className="grid-2" style={{ opacity: running || inspecting ? 0.1 : 1, transition: 'opacity .2s' }}>
          <div className="stack">
            <div className="stats">
              <Stat k="Best" v={stats.best} />
              <Stat k="ao5" v={stats.ao5} />
              <Stat k="ao12" v={stats.ao12} />
              <Stat k="ao100" v={stats.ao100} />
              <Stat k="Best ao5" v={stats.bestAo5} />
              <Stat k="Best ao12" v={stats.bestAo12} />
              <Stat k="Mean" v={stats.mean} />
              <div className="stat"><div className="k">Solves</div><div className="v">{solves.length}</div></div>
            </div>
            {splitAvg && (
              <div className="card">
                <h3>Phase averages · last {Math.min(12, solves.filter((s) => s.splits).length)}</h3>
                <div style={{ display: 'flex', height: 28, borderRadius: 8, overflow: 'hidden', marginTop: 12 }}>
                  {splitAvg.map((v, k) => (
                    <div key={k} title={`${PHASES[k]} ${formatTime(v)}`} style={{ flex: v ?? 0, background: `color-mix(in srgb, var(--accent) ${100 - k * 22}%, var(--surface-2))` }} />
                  ))}
                </div>
                <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
                  {splitAvg.map((v, k) => <span key={k} style={{ fontSize: 13, fontWeight: 700 }}><span className="muted">{PHASES[k]}</span> {formatTime(v)}</span>)}
                </div>
              </div>
            )}
            {last && (
              <div className="card">
                <h3>Last scramble</h3>
                <div style={{ maxWidth: 260, marginTop: 10 }}><NetView facelets={applyAlg(SOLVED, last.scramble)} scheme={scheme} /></div>
              </div>
            )}
          </div>
          <div className="panel">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h3>Solves</h3>
              {solves.length > 0 && <button className="btn ghost sm" onClick={() => { if (confirm(`Delete all ${solves.length} solves? This can't be undone.`)) { setSolves([]); setLast(null); } }}><Icon name="trash" />Clear</button>}
            </div>
            <div className="solve-list" style={{ marginTop: 8 }}>
              {solves.slice(0, 200).map((s, i) => (
                <div key={s.id} className="solve-row" title={s.scramble}>
                  <span className="faint" style={{ fontSize: 13, fontWeight: 700 }}>{solves.length - i}</span>
                  <span className="t">
                    {s.penalty === -1 ? `DNF (${formatTime(s.time)})` : formatTime(effective(s))}{s.penalty === 2 ? '+' : ''}
                  </span>
                  <span className="acts">
                    <button className={`btn ghost sm ${s.penalty === 2 ? 'primary' : ''}`} onClick={() => update(s.id, { penalty: s.penalty === 2 ? 0 : 2 })}>+2</button>
                    <button className={`btn ghost sm ${s.penalty === -1 ? 'primary' : ''}`} onClick={() => update(s.id, { penalty: s.penalty === -1 ? 0 : -1 })}>DNF</button>
                    <button className="btn ghost icon sm" onClick={() => remove(s.id)} aria-label="Delete"><Icon name="x" /></button>
                  </span>
                </div>
              ))}
              {!solves.length && <p className="faint" style={{ margin: '8px 0' }}>No solves yet.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: number | null }) {
  return <div className="stat"><div className="k">{k}</div><div className="v">{v == null ? '–' : formatTime(v)}</div></div>;
}
