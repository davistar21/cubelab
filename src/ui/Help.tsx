import { useEffect, useState, type ReactNode } from 'react';
import { Icon } from './Icon';
import Portal from './Portal';

export type HelpPage = 'play' | 'visualize' | 'library' | 'train' | 'timer';

const K = ({ children }: { children: ReactNode }) => <span className="kbd">{children}</span>;

export const HELP: Record<HelpPage, { title: string; intro: string; steps: ReactNode[]; keys?: ReactNode }> = {
  play: {
    title: 'Playground',
    intro: 'A free virtual cube. Turn it, scramble it, or let it solve itself.',
    steps: [
      <>Turn faces with the keyboard: <K>I</K>/<K>K</K> is R/R′, <K>J</K>/<K>F</K> is U/U′, <K>H</K>/<K>G</K> is F/F′. The full key list is on the page. On a phone, use the move pad.</>,
      <>Press <b>Scramble</b> (or <K>Space</K>) for a random-state scramble. A timer starts on your first move and stops when it's solved, showing moves and TPS.</>,
      <><b>Optimal cross</b> shows the shortest cross for the bottom colour from the current state.</>,
      <><b>Solve it</b> animates a full computer solution. Drag the cube to look around; double-click resets the view.</>,
    ],
    keys: <><K>Space</K> scramble · <K>Esc</K> reset · <K>⌫</K> undo · <K>Ctrl</K>+<K>Shift</K>+<K>Z</K> redo</>,
  },
  visualize: {
    title: 'Visualizer',
    intro: 'Watch any algorithm move by move, slowly enough to see what each turn does.',
    steps: [
      <>Pick a case from the dropdown, or type your own algorithm in the box.</>,
      <><b>Show as case</b> starts from the scrambled case, so playing it ends solved. <b>Apply to solved</b> starts from a solved cube.</>,
      <>Play, pause, step, or drag the slider to scrub. Click any move to jump straight to it.</>,
      <>Use <b>Loop</b> with a slow speed to drill the finger trick until it's automatic.</>,
    ],
    keys: <><K>Space</K> play/pause · <K>←</K> <K>→</K> step · <K>Home</K> <K>End</K> jump</>,
  },
  library: {
    title: 'Algorithms',
    intro: 'Every F2L, OLL and PLL case, with your progress on each one.',
    steps: [
      <>Switch between <b>F2L</b>, <b>OLL</b> and <b>PLL</b> at the top. Cases are grouped by shape.</>,
      <>Click the status tag on a card to cycle <b>New → Learning → Learned</b>. The trainers use these to pick what you practise.</>,
      <>Open a card to see every algorithm, watch it in 3D, or add your own (it's checked before it's saved, and becomes your main one).</>,
      <>Short on time? The <b>2-look</b> filter shows just what you need for 4-look last layer.</>,
    ],
  },
  train: {
    title: 'Train',
    intro: 'Three drills that target what actually makes you faster: recognition, case execution and cross planning.',
    steps: [
      <><b>Cases:</b> do the scramble on your real cube (from solved, in your hold), then hold <K>Space</K>, release, solve the case, and press any key. The case name and algorithm appear after. Slow cases come up more often.</>,
      <><b>Recognition:</b> a case appears and you pick its name (or algorithm) as fast as you can. No cube needed. Keys <K>1</K>–<K>4</K> answer.</>,
      <><b>Cross:</b> 15 seconds to plan the cross for a scramble, then reveal the optimal solution and compare. Turn on <b>All colours</b> to practise colour neutrality.</>,
      <>Choose the pool at the top: <b>Learning</b>, <b>Learned</b>, <b>All</b>, or <b>2-look</b>.</>,
    ],
  },
  timer: {
    title: 'Timer',
    intro: 'A WCA-style timer for full solves.',
    steps: [
      <>Scramble your cube with the scramble shown (in your hold).</>,
      <>Tap <K>Space</K> to start the 15-second inspection, then hold <K>Space</K> until the time turns green and release to start. On touch screens, press and hold the timer.</>,
      <>Press any key to stop. Starting late gives +2, and very late gives DNF, just like a competition.</>,
      <>Turn on <b>Phase splits</b> to tap at the end of the cross, F2L and OLL. You'll see where your time actually goes.</>,
    ],
    keys: <><K>Space</K> inspect / start / stop · <K>Esc</K> cancel</>,
  },
};

export function HelpButton({ page }: { page: HelpPage }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn ghost icon" onClick={() => setOpen(true)} title="How to use this page" aria-label="Help"><Icon name="help" /></button>
      {open && <HelpModal page={page} onClose={() => setOpen(false)} />}
    </>
  );
}

export function HelpModal({ page, onClose }: { page: HelpPage; onClose: () => void }) {
  const h = HELP[page];
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <Portal>
    <div className="scrim center" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="row enter" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
          <div>
            <div className="faint" style={{ fontSize: 12, fontWeight: 800 }}>HOW TO USE</div>
            <h1>{h.title}</h1>
          </div>
          <button className="btn ghost icon" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        <p className="muted enter" style={{ margin: 0 }}>{h.intro}</p>
        <ol className="steps">
          {h.steps.map((s, i) => <li key={i} className="enter">{s}</li>)}
        </ol>
        {h.keys && <p className="faint enter" style={{ fontSize: 13, margin: 0 }}>{h.keys}</p>}
      </div>
    </div>
    </Portal>
  );
}
