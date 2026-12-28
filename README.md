# cubelab

A personal Rubik's cube playground for CFOP practice. It runs entirely in the browser, with no backend; everything is saved in localStorage.

```
npm install
npm run dev        # http://localhost:5173
npm run validate   # checks every algorithm, the cross solver and the engine
npm run deploy     # builds and uploads to Cloudflare Pages (https://cubelab-1rq.pages.dev)
```

New here? Read the [how-to guide](GUIDE.md).

## Pages
- **Home**: what each tool is for, your progress, and a suggested 30-minute session. Every page also has a **?** button with a short how-to.
- **Playground**: 3D cube with cstimer-style keys (move pad on phones), undo/redo, random-state scramble, virtual solve timer with TPS, optimal white cross, auto-solve.
- **Visualizer**: any algorithm or case, with play/pause/step/scrub/loop. Shown as a case (ends solved) or applied to a solved cube.
- **Algorithms**: 41 F2L (grouped and ordered like ruwix), 57 OLL, 21 PLL, plus the 2-look subset. One algorithm per case, copied from ruwix.com. Diagrams are generated from the algorithms, in the hold you start from. Mark cases new/learning/learned, and add your own algorithms (each one is checked against the case first).
- **Train**: case trainer (random-state scramble for your physical cube, weighted toward your slow cases), recognition trainer (multiple choice, pick the algorithm), cross trainer (optimal cross for white or all colours).
- **Timer**: hold Space or press the screen, 15s WCA inspection with +2/DNF, optional cross/F2L/OLL/PLL splits, ao5/ao12/ao100 and best averages.

## Your hold
Open **Settings** (gear icon) to choose which colour is on top and which is in front. The default is white on top and red in front. Every cube, diagram, scramble and cross hint follows it, and the cross is always on the bottom face.

## Code map
- `src/cube/engine.ts`: facelet model (URFDLB, Kociemba order), all moves (wide, slice, rotations), parse/invert.
- `src/cube/algs.ts`: case data. `scripts/validate.ts` proves every algorithm is valid and every case is distinct.
- `src/cube/cross.ts`: optimal cross via a full distance table (instant).
- `src/cube/solver*.ts`: Kociemba two-phase solver (cubejs) in a web worker, used for random-state and case scrambles.
- `scripts/make-icons.py`: regenerates the app icons in `public/`.
- `src/ui/Cube3D.tsx`: three.js cube with a move-animation queue.
