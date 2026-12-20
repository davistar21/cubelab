import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { schemeFor, type Scheme } from './cube/colors';
import { DEFAULT_SETTINGS, useStored, type Settings, type LearnStatus } from './store';
import { Icon, type IconName } from './ui/Icon';
import Home from './pages/Home';
import Playground from './pages/Playground';
import Visualizer from './pages/Visualizer';
import Library from './pages/Library';
import Timer from './pages/Timer';
import Train from './pages/Train';
import { initSolver } from './cube/solver';
import SettingsDrawer from './ui/SettingsDrawer';

// ---------- global app context ----------
interface Ctx {
  settings: Settings;
  scheme: Scheme;
  setSettings: (p: Partial<Settings>) => void;
  status: Record<string, LearnStatus>;
  setStatus: (id: string, s: LearnStatus) => void;
  customAlgs: Record<string, string[]>; // user algs per case (first = preferred)
  setCustomAlgs: (id: string, algs: string[]) => void;
  go: (route: string) => void;
}
const AppCtx = createContext<Ctx>(null!);
export const useApp = () => useContext(AppCtx);

const ROUTES: { path: string; label: string; icon: IconName }[] = [
  { path: 'home', label: 'Home', icon: 'home' },
  { path: 'play', label: 'Playground', icon: 'cube' },
  { path: 'visualize', label: 'Visualizer', icon: 'play' },
  { path: 'library', label: 'Algorithms', icon: 'book' },
  { path: 'train', label: 'Train', icon: 'target' },
  { path: 'timer', label: 'Timer', icon: 'timer' },
];

function useRoute(): [string, string, (r: string) => void] {
  const read = () => (location.hash.replace(/^#\/?/, '') || 'home');
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => setRoute(read());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  const [page, ...rest] = route.split('/');
  return [page, decodeURIComponent(rest.join('/')), (r) => (location.hash = '/' + r)];
}

function useThemeEffect(theme: Settings['theme']) {
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#000000' : '#ffffff');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}

export default function App() {
  const [settings, setSettingsRaw] = useStored<Settings>('settings', DEFAULT_SETTINGS);
  const [status, setStatusMap] = useStored<Record<string, LearnStatus>>('status', {});
  const [customAlgs, setCustomMap] = useStored<Record<string, string[]>>('customAlgs', {});
  const [page, param, go] = useRoute();
  const [showSettings, setShowSettings] = useState(false);
  useEffect(() => { setShowSettings(false); window.scrollTo(0, 0); }, [page]);
  const s = { ...DEFAULT_SETTINGS, ...settings };
  useThemeEffect(s.theme);
  const scheme = useMemo(() => schemeFor(s.up, s.front), [s.up, s.front]);
  useEffect(() => { initSolver(); }, []);

  const ctx: Ctx = {
    settings: s,
    scheme,
    setSettings: (p) => setSettingsRaw((prev) => ({ ...prev, ...p })),
    status,
    setStatus: (id, st) => setStatusMap((prev) => ({ ...prev, [id]: st })),
    customAlgs,
    setCustomAlgs: (id, algs) => setCustomMap((prev) => {
      const next = { ...prev };
      if (algs.length) next[id] = algs; else delete next[id];
      return next;
    }),
    go,
  };

  const cycleTheme = () => ctx.setSettings({ theme: s.theme === 'system' ? 'dark' : s.theme === 'dark' ? 'light' : 'system' });

  let content: ReactNode;
  switch (page) {
    case 'visualize': content = <Visualizer param={param} />; break;
    case 'library': content = <Library param={param} />; break;
    case 'timer': content = <Timer />; break;
    case 'train': content = <Train param={param} />; break;
    case 'play': content = <Playground />; break;
    default: content = <Home onSettings={() => setShowSettings(true)} />;
  }

  return (
    <AppCtx.Provider value={ctx}>
      <div className="app">
        <header className="topbar">
          <a className="brand" href="#/home" style={{ color: 'inherit', textDecoration: 'none' }}>
            <span className="brand-mark">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span>
            cubelab
          </a>
          <nav className="nav">
            {ROUTES.map((r) => (
              <a key={r.path} href={`#/${r.path}`} className={page === r.path || (r.path === 'home' && !ROUTES.some((x) => x.path === page)) ? 'active' : ''}>
                <Icon name={r.icon} />{r.label}
              </a>
            ))}
          </nav>
          <span className="spacer" />
          <button className="btn ghost icon" onClick={cycleTheme} title={`Theme: ${s.theme}`} aria-label="Toggle theme">
            <Icon name={s.theme === 'dark' ? 'moon' : s.theme === 'light' ? 'sun' : 'auto'} />
          </button>
          <button className="btn ghost icon" onClick={() => setShowSettings(true)} title="Settings" aria-label="Settings">
            <Icon name="gear" />
          </button>
        </header>
        <main key={page} className="page">{content}</main>
        <nav className="tabbar">
          {ROUTES.map((r) => (
            <a key={r.path} href={`#/${r.path}`} className={page === r.path || (r.path === 'home' && !ROUTES.some((x) => x.path === page)) ? 'active' : ''}>
              <Icon name={r.icon} />{r.label === 'Algorithms' ? 'Algs' : r.label === 'Playground' ? 'Play' : r.label === 'Visualizer' ? 'Watch' : r.label}
            </a>
          ))}
        </nav>
        {showSettings && <SettingsDrawer onClose={() => setShowSettings(false)} />}
      </div>
    </AppCtx.Provider>
  );
}
