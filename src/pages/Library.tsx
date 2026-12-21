import { useEffect, useMemo, useState } from 'react';
import { HelpButton } from '../ui/Help';
import { useApp } from '../App';
import { EO_2LOOK, F2L, OLL, PLL, CASE_BY_ID, PLL_NOTES, type AlgCase, type AlgSet } from '../cube/algs';
import { CaseDiagram } from '../ui/CaseDiagram';
import { Icon } from '../ui/Icon';
import { algsFor, type LearnStatus } from '../store';
import { algSolvesCase } from '../cube/caseCheck';
import { countMoves, parseAlg } from '../cube/engine';
import Portal from '../ui/Portal';
import { holdText } from '../cube/colors';

const SETS: Record<AlgSet, AlgCase[]> = { F2L, OLL, PLL };
type Filter = 'all' | 'new' | 'learning' | 'learned' | '2look';
const NEXT: Record<LearnStatus, LearnStatus> = { new: 'learning', learning: 'learned', learned: 'new' };
const LABEL: Record<LearnStatus, string> = { new: 'New', learning: 'Learning', learned: 'Learned' };

export function StatusChip({ id }: { id: string }) {
  const { status, setStatus } = useApp();
  const s = status[id] ?? 'new';
  return (
    <span role="button" className={`chip ${s}`} title="Click to change status"
      onClick={(e) => { e.stopPropagation(); setStatus(id, NEXT[s]); }}>
      {LABEL[s]}
    </span>
  );
}

export default function Library({ param }: { param: string }) {
  const { status, customAlgs, go, scheme } = useApp();
  const initialSet = (['F2L', 'OLL', 'PLL'] as AlgSet[]).find((s) => param.startsWith(s)) ?? 'PLL';
  const [set, setSet] = useState<AlgSet>(initialSet);
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<AlgCase | null>(() => CASE_BY_ID.get(param) ?? null);

  useEffect(() => {
    const c = CASE_BY_ID.get(param);
    if (c) { setSet(c.set); setOpen(c); }
  }, [param]);

  const cases = SETS[set];
  const learned = cases.filter((c) => status[c.id] === 'learned').length;
  const learning = cases.filter((c) => status[c.id] === 'learning').length;

  const visible = useMemo(() => cases.filter((c) => {
    const s = status[c.id] ?? 'new';
    if (filter === '2look') return c.twoLook;
    return filter === 'all' || s === filter;
  }), [cases, filter, status]);

  const groups = useMemo(() => {
    const m = new Map<string, AlgCase[]>();
    for (const c of visible) m.set(c.group, [...(m.get(c.group) ?? []), c]);
    return [...m.entries()];
  }, [visible]);

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="row" style={{ gap: 4 }}><h1>Algorithms</h1><HelpButton page="library" /></div>
          <p>CFOP cases, shown held {holdText(scheme).toLowerCase()}. Click a status to mark progress.</p>
        </div>
        <div className="seg">
          {(['F2L', 'OLL', 'PLL'] as AlgSet[]).map((s) => (
            <button key={s} className={set === s ? 'on' : ''} onClick={() => { setSet(s); setFilter('all'); }}>{s}</button>
          ))}
        </div>
      </div>

      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 22 }}>
        <div className="seg">
          {(['all', 'new', 'learning', 'learned', ...(set !== 'F2L' ? ['2look'] : [])] as Filter[]).map((f) => (
            <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
              {f === '2look' ? '2-look' : f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <div className="row" style={{ gap: 14 }}>
          <div style={{ width: 160, height: 8, borderRadius: 99, background: 'var(--surface-2)', overflow: 'hidden', display: 'flex' }}>
            <div style={{ width: `${(learned / cases.length) * 100}%`, background: 'var(--good)' }} />
            <div style={{ width: `${(learning / cases.length) * 100}%`, background: 'var(--warn)' }} />
          </div>
          <span className="muted" style={{ fontWeight: 700, fontSize: 13 }}>{learned}/{cases.length} learned</span>
          <button className="btn sm" onClick={() => go(`train/cases/${set}`)}><Icon name="target" />Train {set}</button>
        </div>
      </div>

      {set === 'PLL' && (
        <div className="callout enter">
          <Icon name="help" size={18} />
          <span>
            Arrows show where each piece goes: <span className="legend-dot" style={{ background: '#1d4ed8' }} />corners,
            <span className="legend-dot" style={{ background: '#be123c' }} />edges. A double-headed arrow means the two pieces swap.
            The letters are just names (U, H, Z, T and others match the arrow shape), and <b>a/b</b> are the two versions
            of the same idea, usually mirrors or opposite directions. Ruwix writes these as 1 and 2.
          </span>
        </div>
      )}

      {filter === '2look' && set === 'OLL' && (
        <>
          <div className="group-title"><h2>Edge orientation</h2><span className="faint">step 1 of 2-look OLL</span></div>
          <div className="case-grid">
            {EO_2LOOK.map((c) => (
              <div key={c.id} className="case-card" style={{ cursor: 'default' }}>
                <div className="name">{c.name}</div>
                <div className="alg">{c.algs[0]}</div>
              </div>
            ))}
          </div>
          <div className="group-title"><h2>Corner orientation</h2><span className="faint">step 2 · OLL 21–27</span></div>
        </>
      )}

      {groups.map(([g, list]) => (
        <section key={g}>
          {!(filter === '2look' && set === 'OLL') && <div className="group-title"><h2>{g}</h2><span className="faint">{list.length}</span></div>}
          <div className="case-grid">
            {list.map((c) => (
              <button key={c.id} className="case-card" onClick={() => setOpen(c)}>
                <StatusChip id={c.id} />
                <CaseDiagram c={c} scheme={scheme} />
                <div className="name">{c.set === 'PLL' ? `${c.name} perm` : `${c.set} ${c.name}`}</div>
                <div className="alg">{algsFor(c, customAlgs)[0]}</div>
              </button>
            ))}
          </div>
        </section>
      ))}
      {!groups.length && <p className="muted">Nothing here yet. Mark cases as learning or learned to fill this view.</p>}

      {open && <CaseDrawer c={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function CaseDrawer({ c, onClose }: { c: AlgCase; onClose: () => void }) {
  const { status, setStatus, customAlgs, setCustomAlgs, go, scheme } = useApp();
  const [draft, setDraft] = useState('');
  const [err, setErr] = useState('');
  const algs = algsFor(c, customAlgs);
  const mine = customAlgs[c.id] ?? [];
  const st = status[c.id] ?? 'new';

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);

  const add = () => {
    const a = draft.trim().replace(/\s+/g, ' ');
    if (!a) return;
    if (!algSolvesCase(c, a)) { setErr("That doesn't solve this case. Check the notation."); return; }
    setCustomAlgs(c.id, [a, ...mine.filter((x) => x !== a)]);
    setDraft(''); setErr('');
  };
  const makeMain = (a: string) => setCustomAlgs(c.id, [a, ...mine.filter((x) => x !== a)]);
  const remove = (a: string) => setCustomAlgs(c.id, mine.filter((x) => x !== a));

  return (
    <Portal>
    <div className="scrim" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div>
            <div className="faint" style={{ fontWeight: 800, fontSize: 13 }}>{c.set} · {c.group}</div>
            <h1>{c.set === 'PLL' ? `${c.name} perm` : `${c.set} ${c.name}`}</h1>
            {c.set === 'PLL' && PLL_NOTES[c.name] && <p className="name-note" style={{ margin: '4px 0 0' }}>{PLL_NOTES[c.name]}</p>}
          </div>
          <button className="btn ghost icon" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        <div style={{ width: 200, margin: '0 auto' }}><CaseDiagram c={c} scheme={scheme} /></div>
        <div className="seg" style={{ alignSelf: 'center' }}>
          {(['new', 'learning', 'learned'] as LearnStatus[]).map((s) => (
            <button key={s} className={st === s ? 'on' : ''} onClick={() => setStatus(c.id, s)}>{LABEL[s]}</button>
          ))}
        </div>
        <div className="stack" style={{ gap: 8 }}>
          <h3>Algorithms</h3>
          {algs.map((a, i) => (
            <div key={a} className="card row" style={{ padding: '12px 14px', justifyContent: 'space-between', flexWrap: 'nowrap', gap: 8 }}>
              <div>
                <div className="alg" style={{ fontSize: 16 }}>{a}</div>
                <div className="faint" style={{ fontSize: 12, fontWeight: 700, marginTop: 2 }}>
                  {countMoves(parseAlg(a))} moves{i === 0 ? ' · main' : ''}{mine.includes(a) ? ' · yours' : ''}
                </div>
              </div>
              <div className="row" style={{ gap: 2, flexWrap: 'nowrap' }}>
                <button className="btn ghost icon sm" title="Watch" onClick={() => go(`visualize/${c.id}`)}><Icon name="play" /></button>
                {i > 0 && <button className="btn ghost icon sm" title="Make main" onClick={() => makeMain(a)}><Icon name="check" /></button>}
                {mine.includes(a) && <button className="btn ghost icon sm" title="Remove" onClick={() => remove(a)}><Icon name="trash" /></button>}
              </div>
            </div>
          ))}
        </div>
        <div className="stack" style={{ gap: 8 }}>
          <h3>Add your own</h3>
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <input type="text" className="alg" value={draft} onChange={(e) => { setDraft(e.target.value); setErr(''); }} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="e.g. R U R' U' …" spellCheck={false} />
            <button className="btn primary icon" onClick={add} aria-label="Add"><Icon name="plus" /></button>
          </div>
          {err && <span style={{ color: 'var(--bad)', fontSize: 13, fontWeight: 700 }}>{err}</span>}
          <span className="faint" style={{ fontSize: 13 }}>It's checked against the case before it's saved, and becomes your main algorithm.</span>
        </div>
        <div className="row">
          <button className="btn" onClick={() => go(`visualize/${c.id}`)}><Icon name="play" />Watch in 3D</button>
          <button className="btn" onClick={() => go(`train/cases/${c.set}`)}><Icon name="target" />Train {c.set}</button>
        </div>
      </aside>
    </div>
    </Portal>
  );
}
