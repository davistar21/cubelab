import { useMemo, useState } from 'react';
import { HelpButton } from '../ui/Help';
import { useStored, type Solve } from '../store';
import { averageOf, formatTime, meanOf } from '../ui/format';
import { StopwatchPad, useStopwatch } from '../ui/Stopwatch';
import { Icon } from '../ui/Icon';

export default function Timer() {
  const [solves, setSolves] = useStored<Solve[]>('solves', []);
  const [fresh, setFresh] = useState<number | null>(null); // the solve just finished, which can still be discarded
  const watch = useStopwatch({
    onDone: (time) => {
      const id = Date.now();
      setSolves((p) => [{ id, time, date: id }, ...p]);
      setFresh(id);
    },
  });
  const remove = (id: number) => setSolves((list) => list.filter((s) => s.id !== id));

  const stats = useMemo(() => {
    const times = solves.map((s) => s.time);
    const bestOf = (n: number) => {
      let best: number | null = null;
      for (let i = 0; i + n <= times.length && i < 2000; i++) {
        const a = averageOf(times.slice(i, i + n), n);
        if (a != null && (best == null || a < best)) best = a;
      }
      return best;
    };
    return {
      best: times.length ? times.reduce((a, b) => Math.min(a, b)) : null,
      last5: averageOf(times, 5), last12: averageOf(times, 12), last100: averageOf(times, 100),
      best5: bestOf(5), best12: bestOf(12), mean: meanOf(times),
    };
  }, [solves]);

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="row" style={{ gap: 4 }}><h1>Timer</h1><HelpButton page="timer" /></div>
          <p>Tap to start, tap to stop. Every time is saved for you.</p>
        </div>
      </div>

      <div className="stack" style={{ gap: 18 }}>
        <StopwatchPad watch={watch} last={solves[0]?.time ?? null}
          onDiscardLast={fresh != null && solves[0]?.id === fresh ? () => remove(fresh) : undefined} />

        <div className="grid-2">
          <div className="stack">
            <div className="stats">
              <Stat k="Best" v={stats.best} />
              <Stat k="Average" v={stats.mean} />
              <Stat k="Last 5" v={stats.last5} />
              <Stat k="Last 12" v={stats.last12} />
              <Stat k="Last 100" v={stats.last100} />
              <Stat k="Best 5 in a row" v={stats.best5} />
              <Stat k="Best 12 in a row" v={stats.best12} />
              <div className="stat"><div className="k">Solves</div><div className="v">{solves.length}</div></div>
            </div>
            <p className="faint" style={{ margin: 0, fontSize: 13 }}>Groups of 5, 12 and 100 show the average without your fastest and slowest solves, so one lucky or bad one doesn't throw it off.</p>
          </div>
          <div className="panel">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h3>Solves</h3>
              {solves.length > 0 && <button className="btn ghost sm" onClick={() => { if (confirm(`Delete all ${solves.length} solves? This can't be undone.`)) setSolves([]); }}><Icon name="trash" />Clear</button>}
            </div>
            <div className="solve-list" style={{ marginTop: 8 }}>
              {solves.slice(0, 200).map((s, i) => (
                <div key={s.id} className="solve-row">
                  <span className="faint" style={{ fontSize: 13, fontWeight: 700 }}>{solves.length - i}</span>
                  <span className="t">{formatTime(s.time)}</span>
                  <span className="acts">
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
