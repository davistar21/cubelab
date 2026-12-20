import { useEffect } from 'react';
import { useApp } from '../App';
import { COLOR_LIST, HEX, frontsFor, holdText, cap, type ColorName } from '../cube/colors';
import { SOLVED } from '../cube/engine';
import { StateIsoView } from './CaseDiagram';
import { Icon } from './Icon';
import Portal from './Portal';
import type { Theme } from '../store';

function Swatches({ options, value, onPick, label }: { options: ColorName[]; value: ColorName; onPick: (c: ColorName) => void; label: string }) {
  return (
    <div className="swatches" role="radiogroup" aria-label={label}>
      {options.map((c) => (
        <button key={c} role="radio" aria-checked={value === c} title={cap(c)}
          className={`swatch ${value === c ? 'on' : ''}`} style={{ background: HEX[c] }} onClick={() => onPick(c)} />
      ))}
    </div>
  );
}

export default function SettingsDrawer({ onClose }: { onClose: () => void }) {
  const { settings, setSettings, scheme } = useApp();

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);

  const pickUp = (up: ColorName) => {
    const fronts = frontsFor(up);
    setSettings({ up, front: fronts.includes(settings.front) ? settings.front : fronts[0] });
  };

  return (
    <Portal>
    <div className="scrim" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h1>Settings</h1>
          <button className="btn ghost icon" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>

        <section className="stack enter">
          <h3>How you hold the cube</h3>
          <div className="card row" style={{ gap: 20, flexWrap: 'nowrap', alignItems: 'center' }}>
            <div style={{ width: 110, flexShrink: 0 }}><StateIsoView facelets={SOLVED} scheme={scheme} /></div>
            <div className="stack" style={{ gap: 14 }}>
              <div>
                <div className="label">Top</div>
                <Swatches label="Top colour" options={COLOR_LIST} value={settings.up} onPick={pickUp} />
              </div>
              <div>
                <div className="label">Front</div>
                <Swatches label="Front colour" options={frontsFor(settings.up)} value={settings.front} onPick={(front) => setSettings({ front })} />
              </div>
            </div>
          </div>
          <p className="faint" style={{ margin: 0, fontSize: 13 }}>
            {holdText(scheme)}, {scheme.names.R} on the right. Every cube, diagram and scramble in the app uses this hold, and the cross is on the bottom ({scheme.names.D}).
          </p>
        </section>

        <section className="stack enter">
          <h3>Theme</h3>
          <div className="seg" style={{ alignSelf: 'flex-start' }}>
            {(['system', 'light', 'dark'] as Theme[]).map((t) => (
              <button key={t} className={settings.theme === t ? 'on' : ''} onClick={() => setSettings({ theme: t })}>{cap(t)}</button>
            ))}
          </div>
        </section>

        <section className="stack enter">
          <h3>Turn speed</h3>
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <span className="faint" style={{ fontSize: 13, fontWeight: 700 }}>Slow</span>
            <input type="range" min={40} max={600} step={10} value={640 - settings.speed} onChange={(e) => setSettings({ speed: 640 - +e.target.value })} />
            <span className="faint" style={{ fontSize: 13, fontWeight: 700 }}>Fast</span>
          </div>
        </section>
      </aside>
    </div>
    </Portal>
  );
}
