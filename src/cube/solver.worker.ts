/// <reference lib="webworker" />
// Kociemba two-phase solver (cubejs) running off the main thread.
import Cube from 'cubejs';

let ready = false;
function ensure() {
  if (!ready) {
    Cube.initSolver();
    ready = true;
  }
}

self.onmessage = (e: MessageEvent<{ id: number; type: 'init' | 'solve' | 'scramble'; state?: string }>) => {
  const { id, type, state } = e.data;
  try {
    ensure();
    let result = '';
    if (type === 'solve') result = Cube.fromString(state!).solve();
    else if (type === 'scramble') result = Cube.scramble();
    (self as unknown as Worker).postMessage({ id, ok: true, result });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, ok: false, error: String(err) });
  }
};
