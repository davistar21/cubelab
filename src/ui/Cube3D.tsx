import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { MOVE_DEFS, STICKERS, applyMove, SOLVED, type Move } from '../cube/engine';
import { schemeColors, type TopColor } from '../cube/colors';

export interface Cube3DHandle {
  /** queue moves to animate */
  play: (moves: Move[]) => void;
  /** jump to a state instantly (clears queue) */
  setState: (state: string) => void;
  getState: () => string;
  clearQueue: () => void;
  isBusy: () => boolean;
  resetView: () => void;
}

interface Props {
  initialState?: string;
  topColor: TopColor;
  speed?: number; // ms per quarter turn
  mask?: (boolean | undefined)[]; // true = greyed sticker (54)
  onState?: (state: string, lastMove?: Move) => void;
  onIdle?: () => void;
  className?: string;
}

const STICKER_SIZE = 0.86;
const GAP = 1.0;

function roundedRect(size: number, r: number) {
  const s = size / 2;
  const sh = new THREE.Shape();
  sh.moveTo(-s + r, -s);
  sh.lineTo(s - r, -s);
  sh.quadraticCurveTo(s, -s, s, -s + r);
  sh.lineTo(s, s - r);
  sh.quadraticCurveTo(s, s, s - r, s);
  sh.lineTo(-s + r, s);
  sh.quadraticCurveTo(-s, s, -s, s - r);
  sh.lineTo(-s, -s + r);
  sh.quadraticCurveTo(-s, -s, -s + r, -s);
  return new THREE.ShapeGeometry(sh, 4);
}

const Cube3D = forwardRef<Cube3DHandle, Props>(function Cube3D(
  { initialState = SOLVED, topColor, speed = 160, mask, onState, onIdle, className },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const api = useRef<Cube3DHandle | null>(null);
  const cfg = useRef({ topColor, speed, mask, onState, onIdle });
  cfg.current = { topColor, speed, mask, onState, onIdle };
  const repaintRef = useRef<() => void>(() => {});

  useEffect(() => {
    const host = hostRef.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(4.6, 4.4, 6.6);
    camera.lookAt(0, 0, 0);

    const root = new THREE.Group();
    scene.add(root);
    const DEFAULT_VIEW = new THREE.Euler(0, 0, 0);

    // cubies
    const bodyGeo = new THREE.BoxGeometry(0.98, 0.98, 0.98);
    const bodyMat = new THREE.MeshBasicMaterial({ color: 0x141414 });
    const stickerGeo = roundedRect(STICKER_SIZE, 0.12);
    const cubies: THREE.Group[] = [];
    const cubieAt = new Map<string, THREE.Group>();
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++) {
          if (!x && !y && !z) continue;
          const g = new THREE.Group();
          g.position.set(x * GAP, y * GAP, z * GAP);
          g.userData.home = [x, y, z];
          g.add(new THREE.Mesh(bodyGeo, bodyMat));
          root.add(g);
          cubies.push(g);
          cubieAt.set(`${x},${y},${z}`, g);
        }
    const stickerMats: THREE.MeshBasicMaterial[] = STICKERS.map((s) => {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(stickerGeo, mat);
      const n = new THREE.Vector3(...s.normal);
      mesh.position.copy(n.clone().multiplyScalar(0.495));
      mesh.lookAt(n.clone().multiplyScalar(2));
      cubieAt.get(s.pos.join(','))!.add(mesh);
      return mat;
    });

    let state = initialState;
    const paint = () => {
      const cols = schemeColors(cfg.current.topColor);
      const m = cfg.current.mask;
      for (let i = 0; i < 54; i++) stickerMats[i].color.set(m?.[i] ? cols.mask : cols[state[i] as keyof typeof cols]);
    };
    repaintRef.current = () => { paint(); render(); };

    // animation queue
    const queue: Move[] = [];
    let anim: null | { move: Move; pivot: THREE.Group; target: number; axis: THREE.Vector3; start: number; dur: number; members: THREE.Group[] } = null;
    let raf = 0;

    const render = () => renderer.render(scene, camera);

    const startNext = () => {
      const move = queue.shift();
      if (!move) { cfg.current.onIdle?.(); return; }
      const def = MOVE_DEFS[move.base];
      const members = cubies.filter((c) => def.layers.includes(c.userData.home[def.axis]));
      const pivot = new THREE.Group();
      root.add(pivot);
      members.forEach((c) => pivot.attach(c));
      const quarters = move.amount === 2 ? 2 : move.amount;
      const axis = new THREE.Vector3(def.axis === 0 ? 1 : 0, def.axis === 1 ? 1 : 0, def.axis === 2 ? 1 : 0);
      const backlog = queue.length;
      const base = cfg.current.speed * (move.amount === 2 ? 1.5 : 1);
      const dur = backlog > 3 ? base * 0.4 : base; // speed up when lots queued
      anim = { move, pivot, target: def.dir * quarters * (Math.PI / 2), axis, start: performance.now(), dur, members };
    };

    const finish = () => {
      if (!anim) return;
      anim.members.forEach((c) => {
        root.attach(c);
        const [x, y, z] = c.userData.home;
        c.position.set(x * GAP, y * GAP, z * GAP);
        c.rotation.set(0, 0, 0);
      });
      root.remove(anim.pivot);
      state = applyMove(state, anim.move);
      paint();
      const mv = anim.move;
      anim = null;
      cfg.current.onState?.(state, mv);
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!anim && queue.length) startNext();
      if (anim) {
        const t = cfg.current.speed <= 0 ? 1 : Math.min(1, (now - anim.start) / anim.dur);
        const e = 1 - Math.pow(1 - t, 3);
        anim.pivot.setRotationFromAxisAngle(anim.axis, anim.target * e);
        if (t >= 1) {
          finish();
          if (!queue.length) cfg.current.onIdle?.();
        }
      }
      render();
    };

    // view drag (orbit the whole cube, not turning layers)
    let drag: null | { x: number; y: number; rx: number; ry: number } = null;
    const onDown = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY, rx: root.rotation.x, ry: root.rotation.y };
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) { drag = null; return; }
      root.rotation.y = drag.ry + (e.clientX - drag.x) * 0.01;
      root.rotation.x = Math.max(-1.2, Math.min(1.2, drag.rx + (e.clientY - drag.y) * 0.01));
    };
    const onUp = () => { drag = null; };
    const onDbl = () => { drag = null; root.rotation.copy(DEFAULT_VIEW); };
    const el = renderer.domElement;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('dblclick', onDbl);

    const resize = () => {
      const w = host.clientWidth || 1, h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / h;
      // keep the cube fully in frame on narrow screens
      camera.fov = w < h ? 32 * Math.min(1.6, h / w) : 32;
      camera.updateProjectionMatrix();
      render();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();
    paint();
    raf = requestAnimationFrame(tick);

    api.current = {
      play: (moves) => queue.push(...moves),
      setState: (s) => {
        queue.length = 0;
        if (anim) {
          anim.members.forEach((c) => {
            root.attach(c);
            const [x, y, z] = c.userData.home;
            c.position.set(x * GAP, y * GAP, z * GAP);
            c.rotation.set(0, 0, 0);
          });
          root.remove(anim.pivot);
          anim = null;
        }
        state = s;
        paint();
        render();
      },
      getState: () => state,
      clearQueue: () => { queue.length = 0; },
      isBusy: () => !!anim || queue.length > 0,
      resetView: onDbl,
    };

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('dblclick', onDbl);
      renderer.dispose();
      bodyGeo.dispose();
      stickerGeo.dispose();
      stickerMats.forEach((m) => m.dispose());
      host.removeChild(el);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // repaint on colour / mask changes
  useEffect(() => { repaintRef.current(); }, [topColor, mask]);

  useImperativeHandle(ref, () => ({
    play: (m) => api.current?.play(m),
    setState: (s) => api.current?.setState(s),
    getState: () => api.current?.getState() ?? SOLVED,
    clearQueue: () => api.current?.clearQueue(),
    isBusy: () => api.current?.isBusy() ?? false,
    resetView: () => api.current?.resetView(),
  }));

  return <div ref={hostRef} className={`cube3d ${className ?? ''}`} title="Drag to look around · double-click to reset view" />;
});

export default Cube3D;
