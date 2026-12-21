import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HelpButton } from '../ui/Help';
import { useApp } from '../App';
import { F2L, OLL, PLL, type AlgCase, type AlgSet } from '../cube/algs';
import { CaseDiagram, NetView } from '../ui/CaseDiagram';
import { Icon } from '../ui/Icon';
import { algsFor, useStored, type CaseStat, type LearnStatus } from '../store';
import { SOLVED, applyAlg, invertAlg, normalizeOrientation, parseAlg, type Face } from '../cube/engine';
import { onSolverReady, randomStateScramble, scrambleFor, solverReady } from '../cube/solver';
import { solveCross } from '../cube/cross';
import { formatTime, meanOf } from '../ui/format';
import { useHoldTimer } from './Timer';
import { isTyping } from '../cube/keymap';
import Cube3D, { type Cube3DHandle } from '../ui/Cube3D';
import { cap, holdText } from '../cube/colors';

const SETS: Record<AlgSet, AlgCase[]> = { F2L, OLL, PLL };
const AUF = ['', 'U', 'U2', "U'"];
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
type Pool = 'learning' | 'learned' | 'both' | 'all' | '2look';
type Mode = 'cases' | 'recog' | 'cross';

function poolCases(set: AlgSet, pool: Pool, status: Record<string, LearnStatus>): AlgCase[] {
  return SETS[set].filter((c) => {
    const s = status[c.id] ?? 'new';
    if (pool === 'all') return true;
    if (pool === '2look') return c.twoLook;
    if (pool === 'both') return s !== 'new';
    return s === pool;
  });
}

/** Slower / less-practised cases come up more often. */
function weightedPick(cases: AlgCase[], stats: Record<string, CaseStat>, avoid?: string): AlgCase {
  const avgs = cases.map((c) => meanOf(stats[c.id]?.times ?? []));
  const known = avgs.filter((a): a is number => a != null);
  const overall = meanOf(known) ?? 1;
  const weights = cases.map((c, i) => {
    if (cases.length > 1 && c.id === avoid) return 0;
    const seen = stats[c.id]?.seen ?? 0;
    if (seen < 2) return 3;
    return Math.max(0.5, Math.min(4, ((avgs[i] ?? overall) / overall) ** 2 * 1.5));
  });
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < cases.length; i++) if ((r -= weights[i]) <= 0) return cases[i];
  return cases[cases.length - 1];
}

/** A full cube state containing this case, with a random last layer where it doesn't matter. */
function caseState(c: AlgCase): string {
  const inv = invertAlg(c.algs[0]);
  let seq: string;
  if (c.set === 'PLL') seq = `${pick(AUF)} ${inv} ${pick(AUF)}`;
  else if (c.set === 'OLL') seq = `${invertAlg(pick(PLL).algs[0])} ${pick(AUF)} ${inv} ${pick(AUF)}`;
  else seq = `${invertAlg(pick(PLL).algs[0])} ${pick(AUF)} ${invertAlg(pick(OLL).algs[0])} ${pick(AUF)} ${inv}`;
  return normalizeOrientation(applyAlg(SOLVED, seq));
}

export default function Train({ param }: { param: string }) {
  const { go } = useApp();
  const [modeRaw, setArg] = param.split('/');
  const mode: Mode = modeRaw === 'recog' || modeRaw === 'cross' ? modeRaw : 'cases';
  const setFromParam = (['F2L', 'OLL', 'PLL'] as AlgSet[]).find((s) => s === setArg);

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="row" style={{ gap: 4 }}><h1>Train</h1><HelpButton page="train" /></div>
          <p>{mode === 'cases' ? 'Timed case drills on your physical cube.' : mode === 'recog' ? 'Name the case as fast as you can. No cube needed.' : 'Plan the optimal cross during inspection.'}</p>
        </div>
        <div className="seg">
          <button className={mode === 'cases' ? 'on' : ''} onClick={() => go('train/cases')}>Cases</button>
          <button className={mode === 'recog' ? 'on' : ''} onClick={() => go('train/recog')}>Recognition</button>
          <button className={mode === 'cross' ? 'on' : ''} onClick={() => go('train/cross')}>Cross</button>
        </div>
      </div>
      {mode === 'cases' && <CaseTrainer initialSet={setFromParam} />}
      {mode === 'recog' && <RecogTrainer />}
      {mode === 'cross' && <CrossTrainer />}
    </div>
  );
}

function PoolPicker({ set, setSet, pool, setPool, count }: { set: AlgSet; setSet: (s: AlgSet) => void; pool: Pool; setPool: (p: Pool) => void; count: number }) {
  return (
    <div className="row" style={{ marginBottom: 18 }}>
      <div className="seg">
        {(['F2L', 'OLL', 'PLL'] as AlgSet[]).map((s) => <button key={s} className={set === s ? 'on' : ''} onClick={() => setSet(s)}>{s}</button>)}
      </div>
      <div className="seg">
        {([['learning', 'Learning'], ['learned', 'Learned'], ['both', 'Both'], ['all', 'All'], ...(set !== 'F2L' ? [['2look', '2-look']] : [])] as [Pool, string][]).map(([p, l]) => (
          <button key={p} className={pool === p ? 'on' : ''} onClick={() => setPool(p)}>{l}</button>
        ))}
      </div>
      <span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>{count} case{count === 1 ? '' : 's'}</span>
    </div>
  );
}

// ---------------- case trainer ----------------
function CaseTrainer({ initialSet }: { initialSet?: AlgSet }) {
  const { status, customAlgs, go, scheme } = useApp();
  const [set, setSet] = useStored<AlgSet>('train.set', 'PLL');
  const [pool, setPool] = useStored<Pool>('train.pool', 'all');
  const [stats, setStats] = useStored<Record<string, CaseStat>>('caseStats', {});
  const [peek, setPeek] = useStored('train.peek', false);
  const [current, setCurrent] = useState<{ c: AlgCase; scramble: string } | null>(null);
  const [last, setLast] = useState<{ c: AlgCase; time: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(solverReady());
  useEffect(() => onSolverReady(() => setReady(true)), []);
  useEffect(() => { if (initialSet) setSet(initialSet); }, [initialSet, setSet]);

  const cases = useMemo(() => poolCases(set, pool, status), [set, pool, status]);
  const reqId = useRef(0);

  const next = useCallback(async (avoid?: string) => {
    if (!cases.length) { setCurrent(null); return; }
    const c = weightedPick(cases, stats, avoid);
    const id = ++reqId.current;
    setLoading(true);
    const scramble = await scrambleFor(caseState(c)).catch(() => invertAlg(c.algs[0]));
    if (id !== reqId.current) return;
    setCurrent({ c, scramble });
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cases]);

  useEffect(() => { setLast(null); next(); }, [set, pool]); // eslint-disable-line react-hooks/exhaustive-deps

  const timer = useHoldTimer({
    inspection: false,
    splits: 0,
    enabled: !!current && !loading,
    onDone: (ms) => {
      if (!current) return;
      const { c } = current;
      setStats((p) => {
        const s = p[c.id] ?? { times: [], seen: 0 };
        return { ...p, [c.id]: { times: [ms, ...s.times].slice(0, 12), seen: s.seen + 1 } };
      });
      setLast({ c, time: ms });
      next(c.id);
    },
  });

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      if (e.key === ' ') { e.preventDefault(); if (!e.repeat) timer.down(); }
      else if (timer.phase === 'running') { e.preventDefault(); timer.down(); }
    };
    const ku = (e: KeyboardEvent) => { if (e.key === ' ' && !isTyping(e)) { e.preventDefault(); timer.up(); } };
    addEventListener('keydown', kd);
    addEventListener('keyup', ku);
    return () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); };
  }, [timer]);

  const running = timer.phase === 'running';
  const cls = timer.phase === 'holding' ? 'hold' : timer.phase === 'ready' ? 'ready' : '';
  const ranked = useMemo(() => cases
    .map((c) => ({ c, avg: meanOf((stats[c.id]?.times ?? []).slice(0, 5)), n: stats[c.id]?.seen ?? 0 }))
    .sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1)), [cases, stats]);

  return (
    <>
      <PoolPicker set={set} setSet={setSet} pool={pool} setPool={setPool} count={cases.length} />
      {!cases.length ? (
        <div className="card">
          <p style={{ margin: 0 }}>No cases in this pool yet.</p>
          <p className="muted" style={{ margin: '6px 0 12px' }}>Mark cases as <b>Learning</b> in the library, or pick <b>All</b>.</p>
          <button className="btn" onClick={() => go(`library/${set}`)}><Icon name="book" />Open {set} library</button>
        </div>
      ) : (
        <div className="grid-2">
          <div className="stack">
            <div className="card" style={{ opacity: running ? 0.1 : 1, transition: 'opacity .2s' }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3>Scramble</h3>
                <label className="check" style={{ fontSize: 13 }}><input type="checkbox" checked={peek} onChange={(e) => setPeek(e.target.checked)} />Show case first</label>
              </div>
              <div key={current?.scramble ?? String(loading)} className="scramble-text" style={{ marginTop: 10 }}>{loading || !current ? (ready ? '…' : 'Warming up the solver (first time takes ~10s)…') : current.scramble}</div>
              <p className="faint" style={{ textAlign: 'center', fontSize: 13, margin: '8px 0 0' }}>Start from solved. {holdText(scheme)}.</p>
              {peek && current && !loading && <div style={{ width: 120, margin: '12px auto 0' }}><CaseDiagram c={current.c} scheme={scheme} /></div>}
            </div>
            <div className="timer-zone"
              onPointerDown={(e) => { e.preventDefault(); timer.down(); }}
              onPointerUp={(e) => { e.preventDefault(); timer.up(); }}
              onContextMenu={(e) => e.preventDefault()}>
              <div className={`timer-display ${cls}`}>{formatTime(timer.phase === 'idle' && last ? last.time : timer.display, running ? 1 : 2)}</div>
              <p className="faint" style={{ textAlign: 'center', fontSize: 13, margin: '10px 0 0' }}>Hold Space (or press here), release to start, then any key to stop.</p>
            </div>
          </div>
          <div className="stack">
            {last ? (
              <div key={last.c.id + last.time} className="card row" style={{ flexWrap: 'nowrap', gap: 16, alignItems: 'center' }}>
                <div style={{ width: 96, flexShrink: 0 }}><CaseDiagram c={last.c} scheme={scheme} /></div>
                <div style={{ minWidth: 0 }}>
                  <div className="faint" style={{ fontSize: 12, fontWeight: 800 }}>LAST CASE · {formatTime(last.time)}</div>
                  <h2>{last.c.set === 'PLL' ? `${last.c.name} perm` : `${last.c.set} ${last.c.name}`}</h2>
                  <div className="alg" style={{ marginTop: 4 }}>{algsFor(last.c, customAlgs)[0]}</div>
                  <button className="btn ghost sm" style={{ marginTop: 6, marginLeft: -10 }} onClick={() => go(`visualize/${last.c.id}`)}><Icon name="play" />Watch</button>
                </div>
              </div>
            ) : (
              <div className="card muted">Solve the case on your cube, and the name and algorithm show up here.</div>
            )}
            <div className="panel">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3>Your cases · slowest first</h3>
                <button className="btn ghost sm" onClick={() => { if (confirm('Reset trainer times for these cases?')) setStats((p) => { const n = { ...p }; cases.forEach((c) => delete n[c.id]); return n; }); }}>Reset</button>
              </div>
              <div className="solve-list" style={{ marginTop: 8, maxHeight: 360 }}>
                {ranked.map(({ c, avg, n }) => (
                  <div key={c.id} className="solve-row" style={{ gridTemplateColumns: '44px 1fr auto' }}>
                    <div style={{ width: 36 }}><CaseDiagram c={c} scheme={scheme} /></div>
                    <span style={{ fontWeight: 800 }}>{c.set === 'PLL' ? c.name : `${c.set} ${c.name}`}<span className="faint" style={{ fontWeight: 600, fontSize: 12 }}> · {n}×</span></span>
                    <span className="t">{avg == null ? '–' : formatTime(avg)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ---------------- recognition trainer ----------------
function RecogTrainer() {
  const { status, customAlgs, scheme } = useApp();
  const [set, setSet] = useStored<AlgSet>('recog.set', 'PLL');
  const [pool, setPool] = useStored<Pool>('recog.pool', 'all');
  const [answerBy, setAnswerBy] = useStored<'name' | 'alg'>('recog.by', 'name');
  const cases = useMemo(() => poolCases(set, pool, status), [set, pool, status]);
  const [q, setQ] = useState<{ c: AlgCase; pre: string; post: string; options: AlgCase[]; t0: number } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0, times: [] as number[] });
  const by = set === 'F2L' ? 'alg' : answerBy;

  const newQ = useCallback((avoid?: string) => {
    if (cases.length < 2) { setQ(null); return; }
    const choices = cases.length > 1 ? cases.filter((c) => c.id !== avoid) : cases;
    const c = pick(choices);
    const n = Math.min(4, cases.length);
    const sameGroup = SETS[set].filter((x) => x.id !== c.id && x.group === c.group);
    const others = SETS[set].filter((x) => x.id !== c.id && x.group !== c.group).sort(() => Math.random() - 0.5);
    const distractors = [...sameGroup.sort(() => Math.random() - 0.5), ...others].slice(0, n - 1);
    const options = [c, ...distractors].sort(() => Math.random() - 0.5);
    setQ({ c, pre: set === 'F2L' ? '' : pick(AUF), post: set === 'F2L' ? '' : pick(AUF), options, t0: performance.now() });
    setPicked(null);
  }, [cases, set]);

  useEffect(() => { newQ(); setScore({ right: 0, total: 0, streak: 0, times: [] }); }, [set, pool]); // eslint-disable-line react-hooks/exhaustive-deps

  const answer = useCallback((id: string) => {
    if (!q || picked) return;
    const ok = id === q.c.id;
    const dt = performance.now() - q.t0;
    setPicked(id);
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1, streak: ok ? s.streak + 1 : 0, times: ok ? [dt, ...s.times].slice(0, 20) : s.times }));
    setTimeout(() => newQ(q.c.id), ok ? 450 : 1600);
  }, [q, picked, newQ]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (isTyping(e) || !q) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= q.options.length) answer(q.options[n - 1].id);
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [q, answer]);

  const label = (c: AlgCase) => (by === 'alg' ? algsFor(c, customAlgs)[0] : c.set === 'PLL' ? `${c.name} perm` : `${c.set} ${c.name}`);

  return (
    <>
      <PoolPicker set={set} setSet={setSet} pool={pool} setPool={setPool} count={cases.length} />
      {cases.length < 2 ? (
        <div className="card muted">Pick a pool with at least 2 cases.</div>
      ) : q && (
        <div className="grid-2">
          <div className="card stack" style={{ alignItems: 'center', padding: 28 }}>
            <div key={q.c.id + q.pre + q.post + q.t0} className="enter" style={{ width: 'min(260px, 70vw)' }}><CaseDiagram c={q.c} scheme={scheme} auf={q.pre} post={q.post} stickersOnly /></div>
          </div>
          <div className="stack">
            {set !== 'F2L' && (
              <div className="seg" style={{ alignSelf: 'flex-start' }}>
                <button className={answerBy === 'name' ? 'on' : ''} onClick={() => setAnswerBy('name')}>Answer by name</button>
                <button className={answerBy === 'alg' ? 'on' : ''} onClick={() => setAnswerBy('alg')}>by algorithm</button>
              </div>
            )}
            <div className="choices" style={by === 'alg' ? { gridTemplateColumns: '1fr' } : undefined}>
              {q.options.map((o, i) => (
                <button key={o.id}
                  className={`choice ${picked && o.id === q.c.id ? 'right' : ''} ${picked === o.id && o.id !== q.c.id ? 'wrong' : ''}`}
                  style={by === 'alg' ? { height: 'auto', minHeight: 52, padding: '10px 14px', fontSize: 15, textAlign: 'left' } : undefined}
                  onClick={() => answer(o.id)}>
                  <span className="faint hide-mobile" style={{ marginRight: 10, fontSize: 13 }}>{i + 1}</span>
                  <span className={by === 'alg' ? 'alg' : ''}>{label(o)}</span>
                </button>
              ))}
            </div>
            <div className="stats">
              <div className="stat"><div className="k">Accuracy</div><div className="v">{score.total ? Math.round((score.right / score.total) * 100) : 0}%</div></div>
              <div className="stat"><div className="k">Streak</div><div className="v">{score.streak}</div></div>
              <div className="stat"><div className="k">Avg recog</div><div className="v">{score.times.length ? formatTime(meanOf(score.times)) : '–'}</div></div>
            </div>
            {picked && picked !== q.c.id && <div className="card"><b>{q.c.set === 'PLL' ? `${q.c.name} perm` : `${q.c.set} ${q.c.name}`}</b> · <span className="alg">{algsFor(q.c, customAlgs)[0]}</span></div>}
          </div>
        </div>
      )}
    </>
  );
}

// ---------------- cross trainer ----------------
function CrossTrainer() {
  const { settings, scheme } = useApp();
  const cube = useRef<Cube3DHandle>(null);
  const [scramble, setScramble] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [neutral, setNeutral] = useStored('cross.neutral', false);
  const [inspect, setInspect] = useStored('cross.inspect', true);
  const [t0, setT0] = useState(0);
  const [now, setNow] = useState(0);

  const next = useCallback(async () => {
    setRevealed(false);
    const s = await randomStateScramble();
    setScramble(s);
    cube.current?.setState(applyAlg(SOLVED, s));
    setT0(performance.now());
  }, []);
  useEffect(() => { next(); }, [next]);

  useEffect(() => {
    if (!inspect || revealed || !t0) return;
    const id = setInterval(() => setNow(performance.now()), 200);
    return () => clearInterval(id);
  }, [inspect, revealed, t0]);
  const left = Math.max(0, 15 - Math.floor((now - t0) / 1000));
  useEffect(() => { if (inspect && t0 && left === 0 && !revealed) setRevealed(true); }, [left, inspect, t0, revealed]);

  const state = useMemo(() => applyAlg(SOLVED, scramble), [scramble]);
  const results = useMemo(() => {
    if (!scramble) return [];
    const faces: Face[] = neutral ? ['D', 'U', 'F', 'B', 'R', 'L'] : ['D'];
    return faces.map((f) => ({ f, ...solveCross(state, f, 3) })).sort((a, b) => a.length - b.length);
  }, [state, scramble, neutral]);

  const watch = (rotation: string, sol: string) => {
    cube.current?.setState(state);
    cube.current?.play(parseAlg(`${rotation} ${sol}`));
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      if (e.key === ' ') { e.preventDefault(); if (revealed) next(); else setRevealed(true); }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [revealed, next]);

  return (
    <div className="grid-2">
      <div className="stack">
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h3>Scramble · {holdText(scheme).toLowerCase()}</h3>
            <div className="row">
              <label className="check" style={{ fontSize: 13 }}><input type="checkbox" checked={inspect} onChange={(e) => setInspect(e.target.checked)} />15s</label>
              <label className="check" style={{ fontSize: 13 }}><input type="checkbox" checked={neutral} onChange={(e) => setNeutral(e.target.checked)} />All colours</label>
            </div>
          </div>
          <div key={scramble} className="scramble-text" style={{ marginTop: 10 }}>{scramble || '…'}</div>
        </div>
        <div className="stage">
          <Cube3D ref={cube} scheme={scheme} speed={Math.max(settings.speed, 220)} />
          <div className="stage-overlay">
            {!revealed && inspect ? <span className="chip accent" style={{ height: 30, fontSize: 15, padding: '0 14px' }}>{left}s</span> : <span />}
          </div>
        </div>
      </div>
      <div className="stack">
        {!revealed ? (
          <div className="card stack" style={{ alignItems: 'flex-start' }}>
            <p style={{ margin: 0 }}>Plan your cross{neutral ? ' (any colour)' : ` (${scheme.names.D}, on the bottom)`}, then reveal the optimal solution.</p>
            <div style={{ width: 220 }}><NetView facelets={state} scheme={scheme} /></div>
            <button className="btn primary" onClick={() => setRevealed(true)}><Icon name="eye" />Reveal <span className="kbd" style={{ marginLeft: 4, color: 'var(--fg)' }}>Space</span></button>
          </div>
        ) : (
          <>
            {results.map((r) => (
              <div key={r.f} className="card stack" style={{ gap: 8 }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <h2>{cap(scheme.names[r.f])} cross</h2>
                  <span className="chip accent">{r.length} moves</span>
                </div>
                <span className="faint" style={{ fontSize: 13, fontWeight: 700 }}>Rotate first: {r.rotation || 'none'}</span>
                {r.length === 0 ? <span className="muted">Already solved.</span> : r.solutions.map((sol) => (
                  <div key={sol} className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                    <span className="alg" style={{ fontSize: 17 }}>{sol}</span>
                    <button className="btn ghost sm" onClick={() => watch(r.rotation, sol)}><Icon name="play" />Watch</button>
                  </div>
                ))}
              </div>
            ))}
            <button className="btn primary" style={{ alignSelf: 'flex-start' }} onClick={next}><Icon name="shuffle" />Next scramble <span className="kbd" style={{ marginLeft: 4, color: 'var(--fg)' }}>Space</span></button>
          </>
        )}
      </div>
    </div>
  );
}

