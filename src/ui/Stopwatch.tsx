import { useCallback, useEffect, useRef, useState } from 'react';
import Portal from './Portal';
import { formatTime } from './format';
import { isTyping } from '../cube/keymap';
import { Icon } from './Icon';

type Phase = 'idle' | 'armed' | 'running' | 'stopped';
const LINGER_MS = 450; // the finished time stays up briefly, which also swallows a stray second tap

/**
 * Tap to start, tap to stop. The clock starts when you let go of Space (or the screen) and
 * stops the instant you press any key or touch anywhere. Esc or the X throws the attempt away.
 */
export function useStopwatch({ enabled = true, onDone }: { enabled?: boolean; onDone: (ms: number) => void }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [display, setDisplay] = useState(0);
  const ref = useRef({ phase: 'idle' as Phase, start: 0 });
  const opts = useRef({ enabled, onDone });
  opts.current = { enabled, onDone };
  const set = (p: Phase) => { ref.current.phase = p; setPhase(p); };

  const press = useCallback(() => {
    const s = ref.current;
    if (s.phase === 'running') {
      const ms = performance.now() - s.start;
      set('stopped');
      setDisplay(ms);
      opts.current.onDone(ms);
    } else if (s.phase === 'idle' && opts.current.enabled) set('armed');
  }, []);
  const release = useCallback(() => {
    if (ref.current.phase !== 'armed') return;
    ref.current.start = performance.now();
    setDisplay(0);
    set('running');
  }, []);
  const discard = useCallback(() => { if (ref.current.phase === 'running') { setDisplay(0); set('idle'); } }, []);
  const disarm = useCallback(() => { if (ref.current.phase === 'armed') set('idle'); }, []);

  useEffect(() => {
    if (phase === 'stopped') {
      const t = setTimeout(() => set('idle'), LINGER_MS);
      return () => clearTimeout(t);
    }
    if (phase !== 'running') return;
    let raf = requestAnimationFrame(function tick() {
      setDisplay(performance.now() - ref.current.start);
      raf = requestAnimationFrame(tick);
    });
    // keep a phone's screen on during the solve, where the browser allows it
    let lock: { release(): Promise<void> } | null = null, over = false;
    navigator.wakeLock?.request('screen').then((l) => { if (over) l.release(); else lock = l; }).catch(() => {});
    return () => { over = true; cancelAnimationFrame(raf); lock?.release().catch(() => {}); };
  }, [phase]);

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      const p = ref.current.phase;
      if (p === 'running') { e.preventDefault(); if (e.key === 'Escape') discard(); else if (!e.repeat) press(); return; }
      if (e.key !== ' ' || isTyping(e) || document.querySelector('.scrim')) return;
      e.preventDefault();
      if (!e.repeat) press();
    };
    const ku = (e: KeyboardEvent) => { if (e.key === ' ' && !isTyping(e)) { e.preventDefault(); release(); } };
    addEventListener('keydown', kd);
    addEventListener('keyup', ku);
    addEventListener('blur', disarm);
    return () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', disarm); };
  }, [press, release, disarm, discard]);

  return { phase, display, press, release, disarm, discard };
}

type Watch = ReturnType<typeof useStopwatch>;

/** The big tappable time, plus a full-screen view while it runs so a tap anywhere stops it. */
export function StopwatchPad({ watch, last, onDiscardLast }: { watch: Watch; last: number | null; onDiscardLast?: () => void }) {
  const { phase, display, press, release, disarm, discard } = watch;
  return (
    <div className="timer-wrap">
      <div className={`timer-zone ${phase === 'armed' ? 'armed' : ''}`} role="button" aria-label="Start the timer"
        onPointerDown={(e) => { e.preventDefault(); press(); }}
        onPointerUp={(e) => { e.preventDefault(); release(); }}
        onPointerCancel={disarm}
        onContextMenu={(e) => e.preventDefault()}>
        <div className="timer-display">{formatTime(last ?? 0)}</div>
        <p className="timer-hint">Tap here or press <span className="kbd">Space</span> to start</p>
      </div>
      {onDiscardLast && <button className="btn sm timer-discard" onClick={onDiscardLast}><Icon name="x" />Discard</button>}
      {(phase === 'running' || phase === 'stopped') && (
        <Portal>
          <div className="run-screen" role="button" aria-label="Stop the timer"
            onPointerDown={(e) => { e.preventDefault(); press(); }}
            onContextMenu={(e) => e.preventDefault()}>
            {phase === 'running' && (
              <button className="btn run-discard" onPointerDown={(e) => e.stopPropagation()} onClick={discard}><Icon name="x" />Discard</button>
            )}
            <div className={`timer-display ${phase === 'stopped' ? 'ready' : ''}`}>{formatTime(display, phase === 'stopped' ? 2 : 1)}</div>
            <p className="timer-hint">{phase === 'stopped' ? 'Saved' : 'Tap anywhere or press any key to stop'}</p>
          </div>
        </Portal>
      )}
    </div>
  );
}
