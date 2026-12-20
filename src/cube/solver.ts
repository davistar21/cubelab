// Main-thread client for the solver worker.
import { invertAlg, randomMoveScramble } from './engine.ts';

let worker: Worker | null = null;
let seq = 0;
let ready = false;
let readyPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();
const pending = new Map<number, { resolve: (v: string) => void; reject: (e: unknown) => void }>();

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./solver.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ id: number; ok: boolean; result?: string; error?: string }>) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      pending.delete(e.data.id);
      if (e.data.ok) p.resolve(e.data.result ?? '');
      else p.reject(new Error(e.data.error));
    };
  }
  return worker;
}

function call(type: 'init' | 'solve' | 'scramble', state?: string): Promise<string> {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ id, type, state });
  });
}

/** Warm the solver tables in the background (takes several seconds, once per page load). */
export function initSolver(): Promise<void> {
  if (!readyPromise) {
    readyPromise = call('init').then(
      () => { ready = true; listeners.forEach((l) => l()); },
      () => undefined,
    );
  }
  return readyPromise;
}
export const solverReady = () => ready;
export function onSolverReady(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** Kociemba solution for a facelet state (centres must be home). */
export const solveState = async (state: string) => {
  await initSolver();
  return call('solve', state);
};

/** Random-state scramble (WCA style). Uses random moves while the solver is still warming up. */
export async function randomStateScramble(): Promise<string> {
  if (!ready) {
    initSolver();
    return randomMoveScramble(25);
  }
  try {
    return await call('scramble');
  } catch {
    return randomMoveScramble(25);
  }
}

/** A natural-looking scramble that produces exactly `state` from solved. */
export async function scrambleFor(state: string): Promise<string> {
  const sol = await solveState(state);
  return invertAlg(sol);
}
