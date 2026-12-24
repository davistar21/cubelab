import { useApp } from '../App';
import { Icon, type IconName } from '../ui/Icon';
import { holdText } from '../cube/colors';
import { SOLVED } from '../cube/engine';
import { StateIsoView } from '../ui/CaseDiagram';
import { F2L, OLL, PLL } from '../cube/algs';

const TOOLS: { path: string; icon: IconName; title: string; what: string; how: string }[] = [
  { path: 'library', icon: 'book', title: 'Algorithms', what: 'All 41 F2L, 57 OLL and 21 PLL cases.', how: 'Mark the ones you are learning. Everything else uses this.' },
  { path: 'train/cases', icon: 'target', title: 'Case trainer', what: 'Timed drills of single cases on your real cube.', how: 'Do the scramble, solve the case, see how fast you were.' },
  { path: 'train/recog', icon: 'eye', title: 'Recognition', what: 'Pick the algorithm from a picture, against the clock.', how: 'No cube needed. Great on your phone.' },
  { path: 'train/cross', icon: 'cube', title: 'Cross trainer', what: 'Plan the cross in 15 seconds, then see the optimal one.', how: 'Better crosses make for better F2L lookahead.' },
  { path: 'timer', icon: 'timer', title: 'Timer', what: 'Full solves with inspection, splits and averages.', how: 'Turn on splits to see which phase is slowest.' },
  { path: 'visualize', icon: 'play', title: 'Visualizer', what: 'Any algorithm, move by move.', how: 'Loop it slowly to learn a new algorithm.' },
  { path: 'play', icon: 'cube', title: 'Playground', what: 'A virtual cube you turn with the keyboard.', how: 'Scramble, solve, experiment.' },
];

const ROUTINE = [
  { min: 5, title: 'Recognition warm-up', body: 'PLL, then OLL. Aim for answers in under a second.', path: 'train/recog' },
  { min: 10, title: 'Drill your learning cases', body: 'Case trainer on "Learning". Promote a case to Learned once it feels automatic.', path: 'train/cases' },
  { min: 5, title: 'Ten crosses', body: 'Plan the whole cross in inspection, then compare with the optimal one.', path: 'train/cross' },
  { min: 10, title: 'An average of 12', body: 'Timer with splits on. Watch your F2L time; that is where most of yours goes.', path: 'timer' },
];

export default function Home({ onSettings }: { onSettings: () => void }) {
  const { go, scheme, status } = useApp();
  const learned = (list: { id: string }[]) => list.filter((c) => status[c.id] === 'learned').length;
  const started = Object.keys(status).length > 0;

  return (
    <div className="stagger">
      <section className="hero">
        <div className="stack" style={{ gap: 14 }}>
          <h1 className="hero-title">Your cube lab.</h1>
          <p className="muted" style={{ margin: 0, fontSize: 17, maxWidth: 520 }}>
            Learn CFOP cases properly, drill them on your own cube, and track where your time goes.
          </p>
          <div className="row">
            <button className="btn primary" onClick={() => go(started ? 'train/cases' : 'library')}>
              <Icon name={started ? 'target' : 'book'} />{started ? 'Continue training' : 'Start with the algorithms'}
            </button>
            <button className="btn" onClick={() => go('timer')}><Icon name="timer" />Timer</button>
          </div>
        </div>
        <button className="hold-card" onClick={onSettings} title="Change how you hold the cube">
          <div style={{ width: 92 }}><StateIsoView facelets={SOLVED} scheme={scheme} /></div>
          <div style={{ textAlign: 'left' }}>
            <div className="faint" style={{ fontSize: 12, fontWeight: 800 }}>YOUR HOLD</div>
            <div style={{ fontWeight: 800 }}>{holdText(scheme)}</div>
            <div className="muted" style={{ fontSize: 13 }}>Cross on {scheme.names.D} · tap to change</div>
          </div>
        </button>
      </section>

      <section className="stack">
        <h3>Your progress</h3>
        <div className="stats">
          {[['F2L', F2L], ['OLL', OLL], ['PLL', PLL]].map(([name, list]) => {
            const l = list as typeof F2L;
            const n = learned(l);
            return (
              <button key={name as string} className="stat progress-stat" onClick={() => go(`library/${name}`)}>
                <div className="k">{name as string}</div>
                <div className="v">{n}<span className="faint" style={{ fontSize: 15 }}> / {l.length}</span></div>
                <div className="bar"><i style={{ width: `${(n / l.length) * 100}%` }} /></div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="stack">
        <h3>Start here</h3>
        <ol className="start-steps">
          <li><b>Set your hold.</b> It's {holdText(scheme).toLowerCase()} right now. Change it any time from <button className="link" onClick={onSettings}>settings</button>.</li>
          <li><b>Mark what you're learning.</b> In <button className="link" onClick={() => go('library')}>Algorithms</button>, click a case's tag to set it to Learning. Start with the PLLs you don't know yet.</li>
          <li><b>Drill it.</b> The <button className="link" onClick={() => go('train/cases')}>case trainer</button> gives you a scramble for your real cube and times just that case.</li>
          <li><b>Check the result.</b> Do an ao12 on the <button className="link" onClick={() => go('timer')}>timer</button> with phase splits on.</li>
        </ol>
        <p className="faint" style={{ margin: 0, fontSize: 13 }}>Lost on a page? Every page has a <Icon name="help" size={13} /> button that explains it.</p>
      </section>

      <section className="stack">
        <h3>A 30-minute session</h3>
        <div className="routine">
          {ROUTINE.map((r, i) => (
            <button key={r.title} className="routine-item" onClick={() => go(r.path)}>
              <span className="routine-n">{i + 1}</span>
              <span style={{ flex: 1, textAlign: 'left' }}>
                <b>{r.title}</b> <span className="faint">· {r.min} min</span>
                <span className="muted" style={{ display: 'block', fontSize: 14 }}>{r.body}</span>
              </span>
              <Icon name="fwd" size={14} />
            </button>
          ))}
        </div>
      </section>

      <section className="stack">
        <h3>Everything in the lab</h3>
        <div className="tool-grid stagger">
          {TOOLS.map((t) => (
            <button key={t.path} className="tool-card" onClick={() => go(t.path)}>
              <span className="tool-icon"><Icon name={t.icon} /></span>
              <b>{t.title}</b>
              <span className="muted" style={{ fontSize: 14 }}>{t.what}</span>
              <span className="faint" style={{ fontSize: 13 }}>{t.how}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
