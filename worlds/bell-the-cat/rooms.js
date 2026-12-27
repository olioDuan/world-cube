// What goes on inside the cheese: a mine, a bedroom, a kitchen, the forge the bell came from, the room where the plan was drawn, a bath and a store.
// One floor down: a lake of melted cheese, someone who knits all the scarves, a library, a mushroom garden, a ball game and a gramophone.
import * as THREE from 'three/webgpu';
import { ring } from '../../engine/forms.js';
import { faceTurn, hang, within } from '../../engine/place.js';
import { makeMouse } from './mice.js';
import { S, rng, smooth } from './layout.js';
import { C } from './style.js';

const PI = Math.PI;
const wedge = (b, p, k = 1, ry = 0, c = C.melt) => {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0.5, 0.17);
  s.lineTo(0.5, -0.17);
  s.lineTo(0, 0);
  b.add(
    new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 }).rotateX(
      -PI / 2,
    ),
    'cheese',
    c,
    { p, r: [0, ry, 0], s: [k, k, k], ink: 0.7 },
  );
};
const wheel = (b, p, k = 1, c = C.red) => {
  b.cyl('cheese', c, 0.3 * k, 0.3 * k, 0.2 * k, p);
  b.cyl('cheese', C.melt, 0.2 * k, 0.2 * k, 0.03 * k, [p[0], p[1] + 0.105 * k, p[2]], { ink: 0 });
};
const lantern = (b, p, long = 0.3) => {
  b.limb('wood', C.wood2, [p[0], p[1] + long, p[2]], [p[0], p[1] + 0.12, p[2]], 0.015);
  b.cyl('metal', C.iron, 0.1, 0.05, 0.07, [p[0], p[1] + 0.13, p[2]]);
  b.ball('glow', '#fff0b8', 0.095, p, { s: [1, 1.15, 1] });
  b.cyl('metal', C.iron, 0.07, 0.08, 0.04, [p[0], p[1] - 0.12, p[2]]);
  b.halo(C.gold, 0.75, p);
};

export function buildRooms(make, look) {
  const still = new THREE.Group(),
    moving = new THREE.Group(),
    r = rng(4),
    acts = [];
  const side = (f) => {
      const g = new THREE.Group();
      g.rotation.y = (f * PI) / 2;
      moving.add(g);
      return g;
    },
    F = [0, 1, 2, 3].map(side),
    on = (b, f, draw) => within(b, faceTurn(f), draw);
  const guest = (f, x, y, z, ry, o) => {
      const m = makeMouse(make, { size: 0.82, ...o });
      m.group.position.set(x, y, z);
      m.group.rotation.y = ry;
      F[f].add(m.group);
      return m;
    },
    blink = (m, t, k) => {
      m.eyes.scale.y = (t + k) % 3.1 < 0.13 ? 0.12 : 1;
    };

  still.add(
    make((b) => {
      on(b, 0, () => {
        // the mine
        const y = -3.56,
          z = S - 0.72;
        for (const d of [-0.17, 0.17]) b.limb('metal', C.iron, [-2.55, y + 0.05, z + d], [3.2, y + 0.05, z + d], 0.03);
        for (let i = 0; i < 15; i++) b.box('wood', C.wood2, [0.12, 0.06, 0.62], [-2.45 + i * 0.4, y + 0.01, z], { ink: 0.6 });
        for (const [x, h] of [
          [-0.62, 1.42],
          [1.68, 1.42],
        ]) {
          for (const s of [-1, 1]) b.limb('wood', C.wood, [x, y - 0.05, S - 1.0 + s * 0.62], [x, y + h, S - 1.0 + s * 0.5], 0.075);
          b.limb('wood', C.wood3, [x, y + h, S - 1.75], [x, y + h, S - 0.3], 0.085);
        }
        lantern(b, [-0.62, y + 1.08, S - 0.55]);
        lantern(b, [1.68, y + 1.08, S - 0.55]);
        for (const [x, d, k, a] of [
          [2.75, 1.45, 0.85, 0.4],
          [3.05, 1.2, 0.7, 1.9],
          [2.35, 1.6, 0.7, 2.7],
          [-2.35, 1.45, 0.7, 0.9],
        ])
          wedge(b, [x, y + 0.02, S - d], k, a, C.skin);
        for (let i = 0; i < 9; i++)
          b.ball('cheese', i % 2 ? C.melt : C.skin, 0.05 + r() * 0.06, [-2.3 + r() * 1.0, y + 0.05, S - 1.2 - r() * 0.4], { ink: 0.5 });
      });
      on(b, 1, () => {
        {
          // the bedroom
          const x = -2.88,
            y = -2.68,
            z = S - 0.78;
          b.box('wood', C.wood, [1.36, 0.16, 0.74], [x, y + 0.16, z]);
          for (const s of [-1, 1])
            b.box('wood', C.wood2, [0.1, s < 0 ? 0.68 : 0.42, 0.78], [x + s * 0.68, y + (s < 0 ? 0.36 : 0.23), z], { round: 0.45 });
          b.box('cloth', C.cloth2, [1.24, 0.14, 0.66], [x, y + 0.3, z]);
          b.box('cloth', '#ffffff', [0.34, 0.14, 0.52], [x - 0.42, y + 0.41, z], { round: 0.5 });
          b.box('wood', C.wood3, [0.3, 0.3, 0.3], [x + 0.93, y + 0.15, z - 0.1]);
          lantern(b, [x + 0.93, y + 0.47, z - 0.1], 0.0);
          b.box('wood', C.wood2, [0.42, 0.34, 0.05], [x + 0.1, y + 1.22, S - 2.2]);
          b.box('cloth', C.cloth, [0.32, 0.24, 0.05], [x + 0.1, y + 1.22, S - 2.17], { ink: 0 });
        }
        {
          // the kitchen
          const x = -0.5,
            y = -4.02,
            z = S - 0.72;
          b.box('stone', C.stone, [0.6, 0.18, 0.5], [x - 0.3, y + 0.09, z]);
          b.fire(C.ember, 0.3, [x - 0.3, y + 0.16, z + 0.05], 0.8);
          for (const s of [-1, 1]) b.limb('metal', C.iron, [x - 0.3 + s * 0.3, y, z], [x - 0.3 + s * 0.24, y + 0.5, z], 0.03);
          b.lathe(
            'metal',
            C.iron,
            [
              [0.001, 0.0],
              [0.2, 0.02],
              [0.3, 0.16],
              [0.28, 0.32],
              [0.33, 0.36],
              [0.25, 0.35],
              [0.001, 0.3],
            ],
            { p: [x - 0.3, y + 0.42, z], seg: 24 },
          );
          b.cyl('glow', C.melt, 0.25, 0.25, 0.03, [x - 0.3, y + 0.74, z], { ink: 0 });
          b.box('wood', C.wood3, [0.95, 0.06, 0.24], [x + 0.2, y + 1.2, S - 2.05]);
          for (let i = 0; i < 3; i++)
            b.cyl('clay', [C.cloth, C.red, C.leaf][i], 0.09, 0.075, 0.2, [x - 0.08 + i * 0.27, y + 1.33, S - 2.02]);
        }
        {
          // the forge
          const x = 4.2,
            y = -3.47,
            z = S - 0.72;
          b.cyl('wood', C.wood, 0.24, 0.2, 0.3, [x + 0.1, y + 0.14, z]);
          b.box('metal', C.iron, [0.62, 0.16, 0.26], [x + 0.1, y + 0.38, z], { round: 0.35 });
          b.box('glow', C.ember, [0.3, 0.07, 0.13], [x + 0.14, y + 0.49, z]);
          b.halo(C.ember, 0.55, [x + 0.14, y + 0.5, z]);
          b.box('stone', C.stone, [0.72, 0.66, 0.5], [x + 0.62, y + 0.3, S - 1.75], { round: 0.2 });
          b.fire(C.ember, 0.42, [x + 0.62, y + 0.6, S - 1.68], 0.9);
          b.limb('wood', C.wood2, [x - 1.0, y + 1.42, S - 1.55], [x + 0.9, y + 1.52, S - 1.55], 0.03);
          for (const [d, k] of [
            [-0.68, 0.32],
            [-0.28, 0.42],
            [0.18, 0.3],
          ]) {
            b.limb('cloth', C.red, [x + d, y + 1.45, S - 1.55], [x + d, y + 1.3, S - 1.55], 0.014);
            b.lathe(
              'metal',
              C.bell,
              [
                [0.001, -0.5],
                [0.34, -0.5],
                [0.24, -0.3],
                [0.2, -0.12],
                [0.1, -0.02],
                [0.001, 0.01],
              ],
              { p: [x + d, y + 1.32, S - 1.55], s: [k * 1.25, k * 1.25, k * 1.25], seg: 18, steps: 14, shine: 0.1 },
            );
          }
        }
      });
      on(b, 2, () => {
        // the plan
        const x = 0.1,
          y = -3.52,
          z = S - 1.75;
        for (const s of [-1, 1]) b.limb('wood', C.wood, [x + s * 0.62, y, z + 0.2], [x + s * 0.42, y + 1.75, z], 0.045);
        b.box('wood', C.wood3, [1.5, 1.12, 0.07], [x, y + 1.08, z + 0.1], { round: 0.3 });
        b.box('cloth', C.cloth2, [1.36, 0.98, 0.07], [x, y + 1.08, z + 0.125], { ink: 0 });
        const q = z + 0.18,
          line = (pts, c = C.dark, w = 0.022) =>
            b.tube(
              'ink',
              c,
              pts.map(([u, v]) => [x + u, y + 1.08 + v, q]),
              w,
              w,
              { ink: 0, steps: 22 },
            );
        line([
          [-0.5, -0.22],
          [-0.46, 0.08],
          [-0.1, 0.2],
          [0.24, 0.14],
          [0.36, -0.22],
        ]);
        line([
          [-0.52, -0.24],
          [0.42, -0.24],
        ]);
        line([
          [-0.46, 0.0],
          [-0.44, 0.24],
          [-0.33, 0.13],
        ]);
        line([
          [-0.26, 0.17],
          [-0.17, 0.27],
          [-0.14, 0.18],
        ]);
        line([
          [0.36, -0.2],
          [0.54, -0.1],
          [0.5, 0.12],
        ]);
        line([
          [-0.4, 0.0],
          [-0.34, -0.03],
          [-0.29, 0.0],
        ]);
        line(
          [
            [0.52, 0.36],
            [0.2, 0.42],
            [-0.12, 0.34],
          ],
          C.red,
        );
        line(
          [
            [-0.06, 0.4],
            [-0.14, 0.34],
            [-0.05, 0.28],
          ],
          C.red,
        );
        b.ball('ink', C.bell, 0.075, [x - 0.27, y + 0.96, q], { s: [1, 1, 0.3], ink: 0.4 });
        lantern(b, [1.5, y + 1.42, S - 1.0], 0.4);
        wheel(b, [2.4, y + 0.1, S - 1.2], 1.1);
        wheel(b, [2.42, y + 0.32, S - 1.2], 1.0, C.cloth);
        wheel(b, [2.85, y + 0.1, S - 0.95], 0.9, C.leaf);
        for (const d of [-0.38, 0.3]) b.cyl('wood', C.wood, 0.17, 0.14, 0.2, [d, y + 0.1, S - 0.72]);
        const u = -3.4,
          v = -2.18;
        b.box('wood', C.wood3, [0.5, 0.42, 0.42], [u + 0.18, v + 0.2, S - 0.95]);
        b.box('wood', C.wood, [0.36, 0.32, 0.36], [u - 0.32, v + 0.15, S - 0.85]);
        wedge(b, [u, v + 0.42, S - 0.95], 0.7, 0.3);
      });
      on(b, 3, () => {
        {
          // the bath: half a nutshell
          const x = -1.9,
            y = -3.37,
            z = S - 0.95;
          b.lathe(
            'wood',
            C.wood,
            [
              [0.001, -0.02],
              [0.4, 0.02],
              [0.68, 0.28],
              [0.72, 0.52],
              [0.64, 0.53],
              [0.5, 0.36],
              [0.001, 0.34],
            ],
            { p: [x, y, z], s: [1.15, 1, 0.85], seg: 32 },
          );
          b.cyl('glow', '#d9f3ff', 0.6, 0.6, 0.04, [x, y + 0.44, z], { s: [1.15, 1, 0.85], shine: 0.35, ink: 0 });
          for (let i = 0; i < 15; i++) {
            const a = r() * 6.28,
              k = 0.3 + r() * 0.28;
            b.ball('foam', '#ffffff', 0.08 + r() * 0.09, [x + Math.cos(a) * k * 1.15, y + 0.49, z + Math.sin(a) * k * 0.85], {
              shine: 0.35,
              ink: 0.4,
            });
          }
          lantern(b, [x + 0.55, y + 1.45, S - 0.95], 0.4);
          b.limb('wood', C.wood2, [x - 1.05, y + 0.95, S - 1.35], [x - 0.35, y + 1.02, S - 1.6], 0.025);
          b.box('cloth', C.cloth, [0.4, 0.5, 0.05], [x - 0.7, y + 0.74, S - 1.45], { r: [0, 0.35, 0.05] });
        }
        {
          // the store
          const x = 2.3,
            y = -3.72,
            z = S - 1.0;
          for (const [u, v, w, k, c] of [
            [-0.45, 0.1, 0, 1.15, C.red],
            [-0.45, 0.33, 0, 1.0, C.leaf],
            [-0.43, 0.53, 0, 0.9, C.cloth],
            [0.28, 0.1, -0.3, 1.1, C.cloth],
            [0.28, 0.32, -0.3, 1.0, C.red],
          ])
            wheel(b, [x + u, y + v, z + w], k, c);
          wedge(b, [x + 0.35, y + 0.02, z + 0.45], 0.9, 2.6);
          lantern(b, [x + 0.05, y + 1.38, S - 0.8], 0.35);
        }
      });
      on(b, 0, () => {
        {
          // the lake
          const y = -7.02,
            z = S - 0.95;
          b.cyl('glow', C.melt, 1.0, 1.0, 0.1, [-2.35, y + 0.03, z], { s: [2.0, 1, 0.85], shine: 0.55, ink: 0 });
          for (const [x, w] of [
            [-3.6, 0.32],
            [-1.0, 0.26],
            [-2.1, 0.2],
          ])
            b.add(ring(w, 0.022), 'glow', '#fff6d2', {
              p: [x, y + 0.09, z + (w - 0.26) * 3],
              r: [PI / 2, 0, 0],
              ink: 0,
            });
          b.box('wood', C.wood3, [0.7, 0.07, 0.42], [-0.62, y + 0.24, z + 0.1]);
          for (const d of [-0.25, 0.25]) b.limb('wood', C.wood2, [-0.62 + d, y - 0.05, z + 0.25], [-0.62 + d, y + 0.24, z + 0.25], 0.04);
          lantern(b, [-0.42, y + 0.92, z + 0.1], 0.0);
          b.limb('wood', C.wood2, [-0.42, y + 0.24, z + 0.02], [-0.42, y + 1.06, z + 0.02], 0.03);
        }
        {
          // the one who knits
          const x = 2.75,
            y = -6.83,
            z = S - 0.85;
          b.cyl('cloth', C.cloth, 0.85, 0.85, 0.05, [x, y + 0.02, z - 0.1], { s: [1, 1, 0.75], ink: 0.5 });
          for (const [u, v, k, c] of [
            [0.72, 0.13, 0.15, C.red],
            [0.55, 0.11, 0.12, C.scarf2],
            [0.86, 0.1, 0.11, C.leaf],
          ])
            b.ball('cloth', c, k, [x + u, y + v, z + 0.35 - v]);
          b.box('wood', C.wood2, [0.5, 0.62, 0.34], [x - 0.72, y + 0.3, S - 1.75]);
          lantern(b, [x - 0.72, y + 0.8, S - 1.75], 0.0);
          b.limb('wood', C.wood2, [x - 0.9, y + 1.42, S - 1.5], [x + 0.95, y + 1.36, S - 1.5], 0.02);
          for (const [u, c] of [
            [-0.45, C.scarf2],
            [-0.05, C.red],
            [0.38, C.leaf],
          ])
            b.box('cloth', c, [0.24, 0.5, 0.04], [x + u, y + 1.14, S - 1.5]);
        }
      });
      on(b, 1, () => {
        {
          // the library
          const x = -2.45,
            y = -6.98,
            z = S - 0.75;
          b.box('wood', C.wood2, [1.3, 1.5, 0.34], [x + 0.1, y + 0.76, S - 1.95], { round: 0.12 });
          for (let j = 0; j < 3; j++) {
            b.box('wood', C.dark, [1.14, 0.36, 0.1], [x + 0.1, y + 0.34 + j * 0.45, S - 1.8], { ink: 0, round: 0.1 });
            for (let i = 0; i < 8; i++)
              if ((i + j * 3) % 7)
                b.box(
                  'cloth',
                  [C.red, C.cloth, C.leaf, C.cloth2, C.gold][(i * 3 + j) % 5],
                  [0.105, 0.25 + ((i * 5 + j) % 3) * 0.035, 0.14],
                  [x - 0.33 + i * 0.128, y + 0.31 + j * 0.45, S - 1.74],
                  { ink: 0.35, round: 0.15 },
                );
          }
          for (const [i, c] of [
            [0, C.red],
            [1, C.cloth],
            [2, C.leaf],
          ])
            b.box('cloth', c, [0.36, 0.08, 0.26], [x + 0.72, y + 0.05 + i * 0.085, z], { r: [0, i * 0.3, 0] });
          b.box('cloth', C.scarf2, [0.6, 0.24, 0.5], [x - 0.1, y + 0.13, z], { round: 0.5 });
        }
        {
          // the mushrooms
          const y = -7.03;
          for (let i = 0; i < 10; i++) {
            const x = 1.0 + i * 0.36,
              h = 0.3 + ((i * 7) % 5) * 0.17,
              z = S - 0.8 - (i % 3) * 0.33,
              c = ['#ff8f7a', '#ffd98a', '#8fd6e8'][i % 3];
            b.limb('stem', C.white, [x, y, z], [x + 0.04, y + h, z], 0.075, 0.055);
            b.ball('glow', c, 0.21, [x + 0.04, y + h, z], { s: [1.2, 0.62, 1.2], ink: 0.6, shine: 0.75 });
            b.halo(c, 0.55, [x, y + h, z]);
          }
        }
      });
      on(b, 2, () => {
        // the ball game
        const y = -7.03;
        for (const s of [-1, 1]) {
          const x = -0.95 + s * 1.95;
          for (const d of [-0.32, 0.32]) b.limb('wood', C.white, [x, y, S - 1.0 + d], [x, y + 0.7, S - 1.0 + d], 0.035);
          b.limb('wood', C.white, [x, y + 0.7, S - 1.32], [x, y + 0.7, S - 0.68], 0.035);
        }
        lantern(b, [-0.9, y + 1.35, S - 1.0], 0.35);
      });
      on(b, 3, () => {
        // the gramophone
        const x = 0.3,
          y = -6.98,
          z = S - 1.0;
        b.box('wood', C.wood, [0.5, 0.42, 0.44], [x, y + 0.21, z]);
        b.cyl('metal', C.dark, 0.2, 0.2, 0.04, [x, y + 0.45, z]);
        b.limb('metal', C.bell2, [x + 0.12, y + 0.45, z - 0.1], [x + 0.1, y + 0.72, z - 0.12], 0.03);
        b.lathe(
          'metal',
          C.bell,
          [
            [0.04, 0],
            [0.07, 0.18],
            [0.16, 0.34],
            [0.34, 0.46],
            [0.32, 0.48],
            [0.13, 0.36],
            [0.02, 0.2],
          ],
          { p: [x + 0.1, y + 0.68, z - 0.1], r: [0.75, 0, 0.45], seg: 24, shine: 0.1 },
        );
        b.cyl('cloth', C.red, 0.62, 0.62, 0.05, [x - 0.75, y + 0.02, z + 0.1], { ink: 0.5 });
        for (let i = 0; i < 7; i++) {
          const u = -1.25 + i * 0.36,
            v = 1.75 - Math.sin((i / 6) * PI) * -0.2;
          b.ball('glow', [C.gold, '#ff8f7a', '#8fd6e8'][i % 3], 0.05, [u, y + v - 0.12, S - 1.1], { ink: 0.4 });
          b.halo([C.gold, '#ff8f7a', '#8fd6e8'][i % 3], 0.24, [u, y + v - 0.12, S - 1.1]);
        }
      });
    }),
  );

  // ---- those who live there
  const cart = hang(new THREE.Group(), F[0], 0, -3.5, S - 0.72);
  cart.add(
    make((b) => {
      b.box('metal', C.iron, [0.72, 0.36, 0.5], [0, 0.34, 0], { taper: 1.18, round: 0.22 });
      b.box('wood', C.wood2, [0.78, 0.06, 0.42], [0, 0.13, 0]);
      wedge(b, [-0.25, 0.46, 0.05], 0.8, 0.5);
      wedge(b, [0.02, 0.5, -0.05], 0.75, 2.2, C.skin);
      b.ball('cheese', C.melt, 0.12, [0.2, 0.55, 0.1]);
    }),
  );
  const wheels = [-1, 1].map((s) =>
    hang(
      make((b) => {
        for (const z of [-0.2, 0.2]) {
          b.cyl('metal', C.dark, 0.1, 0.1, 0.05, [0, 0, z], { r: [PI / 2, 0, 0] });
          b.box('metal', C.stone, [0.13, 0.03, 0.02], [0, 0, z + 0.03], { ink: 0 });
        }
      }),
      cart,
      s * 0.22,
      0.09,
      0,
    ),
  );
  const pusher = guest(0, 0, -3.5, S - 0.72, PI / 2, { fur: 0, hold: 'work', scarf: C.scarf2 }),
    miner = guest(0, -2.0, -3.55, S - 1.05, -PI / 2 + 0.35, { fur: 3, scarf: C.scarf, hold: 'work' });
  const helmet = (b) => {
    b.dome('metal', C.bell, 0.21, [0, 0.2, 0], { s: [1.05, 0.85, 1.05] });
    b.ball('glow', '#fff6c8', 0.05, [0, 0.27, 0.2]);
  };
  miner.head.add(make(helmet));
  pusher.head.add(make(helmet));
  const pick = hang(
    make((b) => {
      b.limb('wood', C.wood3, [0, -0.08, 0], [0, 0.55, 0], 0.03);
      b.tube(
        'metal',
        C.iron,
        [
          [0, 0.42, 0.26],
          [0, 0.55, 0],
          [0, 0.42, -0.26],
        ],
        0.035,
        0.035,
      );
    }),
    miner.trunk,
    0,
    0.27,
    0.28,
  );
  acts.push((t, dt, out) => {
    const p = Math.sin(t * 0.42),
      x = 0.45 + p * 1.75,
      v = Math.cos(t * 0.42),
      dir = v > 0 ? 1 : -1;
    cart.position.x = x;
    wheels.forEach((w) => {
      w.rotation.z = -x / 0.1;
    });
    pusher.group.position.x = x - dir * 0.66;
    pusher.group.rotation.y = (dir * PI) / 2 + (dir > 0 ? -0.25 : 0.25);
    pusher.feet.forEach((q, i) => {
      const w = Math.sin(x * 11 + i * PI);
      q.position.set(i ? 0.1 : -0.1, Math.max(0, w) * 0.08, Math.cos(x * 11 + i * PI) * 0.08);
    });
    pusher.trunk.rotation.x = 0.28;
    blink(pusher, t, 1);
    const h = (t * 0.62) % 1,
      a = h < 0.55 ? -1.0 * smooth(0, 0.5, h) : -1.0 + 1.75 * smooth(0.55, 0.68, h) - 0.75 * smooth(0.72, 1, h);
    pick.rotation.x = a;
    miner.trunk.rotation.x = 0.06 + a * 0.16;
    if (h > 0.67 && acts.hit !== Math.floor(t * 0.62)) {
      acts.hit = Math.floor(t * 0.62);
      out('chip', F[0].localToWorld(new THREE.Vector3(-2.65, -3.15, S - 0.85)));
    }
  });

  const sleeper = hang(new THREE.Group(), F[1], -2.88, -2.68, S - 0.78);
  sleeper.add(
    make((b) => {
      b.box('cloth', C.cloth, [0.92, 0.3, 0.74], [0.18, 0.46, 0], { round: 0.5 });
      b.box('cloth', C.cloth2, [0.14, 0.32, 0.76], [-0.26, 0.46, 0], { round: 0.5 });
    }),
  );
  const dreamer = makeMouse(make, { fur: 2, scarf: null, size: 0.82, leg: null });
  dreamer.group.position.set(-3.28, -2.2, S - 0.76);
  dreamer.group.rotation.set(0, 0.15, PI / 2 - 0.1);
  dreamer.group.visible = true;
  F[1].add(dreamer.group);
  dreamer.trunk.position.y = -0.42;
  dreamer.eyes.scale.y = 0.12;
  const cook = guest(1, -0.1, -4.02, S - 0.62, -PI / 2 + 0.45, { fur: 2, hold: 'work', scarf: C.scarf });
  cook.head.add(
    make((b) => {
      b.cyl('cloth', '#ffffff', 0.12, 0.13, 0.12, [0, 0.35, 0]);
      b.ball('cloth', '#ffffff', 0.17, [0, 0.47, 0], { s: [1.1, 0.7, 1.1] });
    }),
  );
  const spoon = hang(
    make((b) => b.limb('wood', C.wood3, [0, 0, 0], [0, 0.55, 0], 0.028)),
    F[1],
    -0.8,
    -3.42,
    S - 0.72,
  );
  const smith = guest(1, 3.7, -3.47, S - 0.69, PI / 2 - 0.45, { fur: 3, hold: 'work', scarf: null }),
    hammer = hang(
      make((b) => {
        b.limb('wood', C.wood3, [0, -0.05, 0], [0, 0.42, 0], 0.03);
        b.box('metal', C.iron, [0.14, 0.14, 0.28], [0, 0.45, 0.02]);
      }),
      smith.trunk,
      0,
      0.28,
      0.28,
    );
  smith.trunk.add(
    make((b) =>
      b.lathe(
        'cloth',
        C.wood,
        [
          [0.16, 0.02],
          [0.225, 0.1],
          [0.19, 0.29],
          [0.17, 0.28],
        ],
        { seg: 18, steps: 0, s: [1.02, 1, 1.2] },
      ),
    ),
  );
  acts.push((t, dt, out) => {
    sleeper.scale.y = 1 + Math.sin(t * 1.7) * 0.05;
    dreamer.trunk.scale.setScalar(1 + Math.sin(t * 1.7) * 0.015);
    const a = t * 2.3;
    spoon.position.set(-0.8 + Math.cos(a) * 0.09, -3.4, S - 0.72 + Math.sin(a) * 0.09);
    spoon.rotation.set(Math.sin(a) * 0.25, 0, -0.55 - Math.cos(a) * 0.2);
    cook.trunk.rotation.z = Math.sin(a) * 0.06;
    blink(cook, t, 0.4);
    if (Math.random() < dt * 2.2) out('steam', F[1].localToWorld(new THREE.Vector3(-0.8, -3.2, S - 0.68)));
    const h = (t * 0.95) % 1,
      k = h < 0.5 ? -0.95 * smooth(0, 0.45, h) : -0.95 + 1.95 * smooth(0.5, 0.64, h) - 1.0 * smooth(0.72, 1, h);
    hammer.rotation.x = k;
    smith.trunk.rotation.x = 0.08 + k * 0.1;
    blink(smith, t, 2.2);
    if (h > 0.63 && acts.clang !== Math.floor(t * 0.95)) {
      acts.clang = Math.floor(t * 0.95);
      out('spark', F[1].localToWorld(new THREE.Vector3(4.3, -2.95, S - 0.66)));
    }
  });

  const guide = guest(2, 1.22, -3.52, S - 1.2, -0.5, { fur: 1, hold: 'work', scarf: C.scarf }),
    stick = hang(
      make((b) => b.limb('wood', C.wood3, [0, 0, 0], [-0.55, 0.42, -0.1], 0.02, 0.014)),
      guide.trunk,
      0,
      0.27,
      0.27,
    ),
    pupils = [
      [-0.38, 0],
      [0.3, 2],
    ].map(([x, fur], i) => guest(2, x, -3.3, S - 0.72, PI + [0.15, -0.1][i], { fur, scarf: [C.scarf2, C.scarf][i], size: 0.72 }));
  const bather = guest(3, -1.9, -3.12, S - 0.95, 0.1, { fur: 2, scarf: null, size: 0.95 }),
    duck = hang(
      make((b) => {
        b.ball('duck', C.gold, 0.12, [0, 0.05, 0], { s: [1.25, 0.8, 1] });
        b.ball('duck', C.gold, 0.08, [0.1, 0.17, 0]);
        b.ball('duck', C.ember, 0.035, [0.18, 0.16, 0], { s: [1.4, 0.6, 1] });
      }),
      F[3],
      -1.45,
      -2.92,
      S - 0.6,
    ),
    keeper = guest(3, 2.75, -3.72, S - 0.62, -0.4, { fur: 1, hold: 'work', scarf: C.scarf2 });
  acts.push((t, dt, out) => {
    stick.rotation.z = Math.sin(t * 1.1) * 0.22;
    guide.head.rotation.y = Math.sin(t * 0.7) * 0.5;
    blink(guide, t, 0);
    pupils.forEach((m, i) => {
      m.head.rotation.set(Math.max(0, Math.sin(t * 2.2 + i * 1.9)) * 0.2, Math.sin(t * 0.8 + i * 2) * 0.35, 0);
    });
    bather.group.position.y = -3.12 + Math.sin(t * 1.3) * 0.02;
    bather.head.rotation.z = Math.sin(t * 1.3) * 0.12;
    bather.eyes.scale.y = 0.14;
    duck.position.y = -2.92 + Math.sin(t * 1.7) * 0.02;
    duck.rotation.set(0, Math.sin(t * 0.5) * 0.9, Math.sin(t * 1.7) * 0.08);
    keeper.head.rotation.y = Math.sin(t * 0.9) * 0.6;
    blink(keeper, t, 1.3);
    if (Math.random() < dt * 1.3) out('foam', F[3].localToWorld(new THREE.Vector3(-1.9 + (Math.random() - 0.5), -2.75, S - 0.7)));
  });

  const boat = hang(new THREE.Group(), F[0], -2.9, -6.9, S - 0.85);
  boat.add(
    make((b) => {
      b.lathe(
        'wood',
        C.wood3,
        [
          [0.001, -0.06],
          [0.2, -0.03],
          [0.34, 0.14],
          [0.35, 0.2],
          [0.29, 0.2],
          [0.2, 0.06],
          [0.001, 0.03],
        ],
        { s: [1.7, 1, 0.95], steps: 0, seg: 28 },
      );
    }),
  );
  const rower = makeMouse(make, { fur: 2, scarf: C.scarf, hold: 'work', size: 0.8 });
  rower.group.position.set(-0.05, 0.02, 0);
  rower.group.rotation.y = PI / 2;
  boat.add(rower.group);
  const oar = hang(
    make((b) => {
      b.limb('wood', C.wood2, [0, 0.3, 0], [0, -0.42, 0], 0.025);
      b.box('wood', C.red, [0.05, 0.22, 0.13], [0, -0.48, 0]);
    }),
    boat,
    0.18,
    0.28,
    0.34,
  );
  const rocker = hang(new THREE.Group(), F[0], 2.7, -6.8, S - 0.8);
  rocker.rotation.y = 0.35;
  rocker.add(
    make((b) => {
      for (const s of [-1, 1]) {
        b.tube(
          'wood',
          C.wood2,
          [
            [s * 0.24, 0.1, 0.42],
            [s * 0.24, 0.02, 0.1],
            [s * 0.24, 0.02, -0.15],
            [s * 0.24, 0.12, -0.46],
          ],
          0.028,
        );
        b.limb('wood', C.wood, [s * 0.24, 0.03, -0.12], [s * 0.24, 0.95, -0.34], 0.03);
        b.limb('wood', C.wood, [s * 0.24, 0.03, 0.2], [s * 0.24, 0.32, 0.2], 0.03);
      }
      b.box('wood', C.wood3, [0.54, 0.06, 0.46], [0, 0.32, 0.0]);
      b.box('cloth', C.cloth2, [0.44, 0.5, 0.05], [0, 0.66, -0.27], { r: [-0.23, 0, 0] });
    }),
  );
  const granny = makeMouse(make, { fur: 1, scarf: null, hold: 'work', size: 0.82, leg: [0, 0.05, -0.16] });
  granny.group.position.set(0, 0.3, 0.0);
  granny.feet.forEach((q, i) => q.position.set(i ? 0.1 : -0.1, 0.02, 0.2));
  rocker.add(granny.group);
  const wool = hang(
    make((b) => {
      b.box('cloth', C.red, [0.2, 0.34, 0.03], [0, -0.16, 0.02]);
      for (const s of [-1, 1]) b.limb('metal', C.stone, [s * 0.16, 0.09, 0.03], [-s * 0.06, 0, 0.03], 0.012);
    }),
    granny.trunk,
    0,
    0.27,
    0.32,
  );
  granny.head.add(
    make((b) => {
      for (const s of [-1, 1]) b.add(ring(0.06, 0.012), 'metal', C.dark, { p: [s * 0.1, 0.165, 0.225], ink: 0 });
    }),
  );
  const reader = guest(1, -2.55, -6.75, S - 0.72, 0.15, { fur: 0, hold: 'work', scarf: C.scarf }),
    page = hang(
      make((b) => {
        for (const s of [-1, 1]) b.box('cloth', C.cloth2, [0.2, 0.24, 0.025], [s * 0.095, 0, 0], { r: [0, s * 0.35, 0] });
        b.box('cloth', C.red, [0.05, 0.26, 0.04], [0, 0, 0.03]);
      }),
      reader.trunk,
      0,
      0.26,
      0.32,
    );
  page.rotation.x = -0.5;
  const gardener = guest(1, 3.0, -7.03, S - 0.55, -PI / 2 + 0.6, { fur: 3, hold: 'work', scarf: C.scarf2 }),
    can = hang(
      make((b) => {
        b.cyl('metal', C.cloth, 0.11, 0.1, 0.17, [0, 0, 0]);
        b.limb('metal', C.cloth, [0, -0.02, 0.09], [0, 0.1, 0.26], 0.022, 0.035);
      }),
      gardener.trunk,
      0,
      0.27,
      0.32,
    );
  const kick = [-1, 1].map((s) =>
      guest(2, -0.95 + s * 1.15, -7.03, S - 0.95, (-s * PI) / 2, { fur: s < 0 ? 0 : 2, scarf: s < 0 ? C.scarf : C.scarf2 }),
    ),
    football = hang(
      make((b) => {
        b.ball('cheese', C.melt, 0.15, [0, 0, 0]);
        for (const [x, y, z] of [
          [0.1, 0.08, 0.08],
          [-0.09, 0.1, 0.05],
          [0, -0.05, 0.14],
        ])
          b.ball('cheese', C.inner, 0.04, [x, y, z], { ink: 0 });
      }),
      F[2],
      -0.95,
      -6.88,
      S - 0.95,
    );
  const dancers = [
    [-0.62, 2, C.scarf],
    [-0.98, 3, C.scarf2],
  ].map(([x, fur, scarf]) => guest(3, x, -6.95, S - 0.85, 0, { fur, scarf, hold: 'up' }));
  acts.push((t, dt, out) => {
    const x = -2.85 + Math.sin(t * 0.32) * 0.75,
      way = Math.cos(t * 0.32) > 0 ? 1 : -1;
    boat.position.set(x, -6.9 + Math.sin(t * 1.4) * 0.02, S - 0.85);
    boat.rotation.set(Math.sin(t * 1.1) * 0.04, way > 0 ? 0 : PI, Math.sin(t * 1.5) * 0.04);
    oar.rotation.set(0.25, 0, Math.sin(t * 1.9) * 0.5);
    rower.trunk.rotation.x = 0.12 + Math.sin(t * 1.9) * 0.1;
    blink(rower, t, 0.7);
    rocker.rotation.x = Math.sin(t * 1.5) * 0.09;
    wool.rotation.z = Math.sin(t * 6) * 0.07;
    granny.head.rotation.x = 0.18 + Math.sin(t * 1.5) * 0.05;
    blink(granny, t, 2.6);
    reader.head.rotation.set(0.2, Math.sin(t * 0.7) * 0.22, 0);
    blink(reader, t, 1.9);
    can.rotation.x = 0.35 + Math.sin(t * 0.9) * 0.3;
    blink(gardener, t, 0.2);
    gardener.trunk.rotation.x = 0.1;
    if (Math.sin(t * 0.9) > 0 && Math.random() < dt * 6) out('drop', F[1].localToWorld(new THREE.Vector3(2.55, -6.7, S - 0.72)));
    const q = (t * 0.62) % 2,
      u = q < 1 ? q : 2 - q;
    football.position.set(-0.95 + (u * 2 - 1) * 0.86, -6.88 + Math.sin(u * PI) * 0.42, S - 0.95);
    football.rotation.z = -u * 7;
    kick.forEach((m, i) => {
      const near = smooth(0.24, 0, Math.abs((i ? 1 : 0) - u));
      m.feet[1].position.set(0.1, near * 0.12, near * 0.22);
      m.feet[1].rotation.x = -near * 0.8;
      m.trunk.rotation.x = -near * 0.2;
      m.group.position.y = -7.03 + near * 0.05;
      blink(m, t, i * 1.4);
    });
    dancers.forEach((m, i) => {
      const h = Math.abs(Math.sin(t * 3.4 + i * 1.57));
      m.group.position.y = -6.95 + h * 0.13;
      m.group.rotation.y = Math.sin(t * 1.7 + i * PI) * 0.9;
      m.trunk.rotation.z = Math.sin(t * 3.4 + i) * 0.16;
      m.feet[0].position.y = h * 0.05;
    });
    if (Math.random() < dt * 1.1) out('steam', F[3].localToWorld(new THREE.Vector3(0.55, -5.9, S - 0.8)));
  });

  // eleven lamps, in rings of light: f, s, y, z, colour, reach, power
  const lamps = [
    [0, 0.5, -2.75, S - 0.5, C.gold, 3.4, 0.6],
    [1, -2.7, -2.0, S - 0.6, '#ffc67a', 1.9, 0.5],
    [1, -0.9, -3.4, S - 0.5, C.ember, 1.9, 0.5],
    [1, 4.0, -2.75, S - 0.6, C.ember, 2.2, 0.5],
    [2, 0.8, -2.4, S - 0.5, C.gold, 3.2, 0.6],
    [3, -1.0, -2.6, S - 0.4, '#ffdf9a', 4.2, 0.55],
    [0, -2.2, -6.2, S - 0.5, C.gold, 2.9, 0.6],
    [0, 2.6, -6.0, S - 0.5, '#ffc67a', 2.0, 0.55],
    [1, -2.7, -6.1, S - 0.5, '#ffd9a0', 2.0, 0.55],
    [1, 2.4, -6.4, S - 0.5, '#ffc9a8', 2.7, 0.5],
    [2, -0.9, -6.1, S - 0.5, C.gold, 2.9, 0.6],
  ];
  const p = new THREE.Vector3();
  lamps.forEach(([f, s, y, z, c, reach], i) => {
    const l = look.lamps[i];
    p.set(s, y, z).applyMatrix4(faceTurn(f));
    l.at.copy(p);
    l.color.set(c);
    l.reach = reach;
  });
  const home = lamps.map((_, i) => look.lamps[i].at.clone());
  // who can be visited. Side of the block; how far the eye stands off; dx, dy: what it looks at, seen from the mouse; size: how much it takes in
  const folk = {
    miner: { m: miner, f: 0, dx: 0.1, size: 3.5 },
    granny: { m: granny, f: 0, dy: 0.1, size: 3.2 },
    dreamer: { m: dreamer, f: 1, dx: 0.55, dy: -0.25, size: 3.0, asleep: true },
    cook: { m: cook, f: 1, dx: -0.3, dy: 0.05, size: 3.2 },
    smith: { m: smith, f: 1, dx: 0.2, size: 3.3 },
    reader: { m: reader, f: 1, size: 3.2 },
    teacher: { m: guide, f: 2, dx: -0.55, dy: 0.1, size: 3.9 },
    player: { m: kick[1], f: 2, dx: -0.8, dy: 0.1, size: 3.9 },
    bather: { m: bather, f: 3, dy: 0.15, size: 3.3 },
    dancer: { m: dancers[0], f: 3, dx: -0.1, dy: 0.1, size: 3.5 },
  };
  return {
    still,
    moving,
    folk,
    side: F,
    update(t, dt, out, bob, on) {
      for (const a of acts) a(t, dt, out);
      lamps.forEach((l, i) => {
        const u = look.lamps[i];
        u.at.copy(home[i]);
        u.at.y += bob;
        u.power = l[6] * on * (1 + Math.sin(t * 7 + i * 2) * 0.03);
      });
    },
  };
}
