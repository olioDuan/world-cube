// What stands on the ground floor of the noodle shop: a storey with a gallery, a drying deck, a lantern room under the top roof. And the cloth and paper that hang from it.
import { THREE, PI, INK, at, within, tiles, gable, windowy, bush, GREEN, ring, cloth } from '../../engine/kit.js';
import { letter, bend } from '../../engine/letters.js';
import { C } from './style.js';
const T = C.beam,
  UP = '#efdcc4',
  RIB = '#2f4768',
  PINK = ['#b65f7f', '#dc7f9d', '#f0a3b8', '#fbcdd6'];

// A roof that goes all round something and grows wider on its way down. x0..z1: the wall it leans on. deep: how far down each side comes, front, right, back, left
function skirts(b, y, [x0, x1], [z0, z1], deep, slope, seed) {
  const flat = Math.cos(slope),
    mid = [(x0 + x1) / 2, (z0 + z1) / 2],
    foot = [
      [mid[0], z1],
      [x1, mid[1]],
      [mid[0], z0],
      [x0, mid[1]],
    ];
  deep.forEach((l, i) => {
    const half = (i % 2 ? z1 - z0 : x1 - x0) / 2,
      left = (u) => -half - Math.min(u, deep[(i + 3) % 4]) * flat,
      right = (u) => half + Math.min(u, deep[(i + 1) % 4]) * flat,
      board = new THREE.Shape();
    for (const [n, u] of [0, ...[deep[(i + 3) % 4], l].filter((q) => q <= l)].entries()) board[n ? 'lineTo' : 'moveTo'](left(u), u);
    for (const u of [l, ...[deep[(i + 1) % 4]].filter((q) => q < l), 0]) board.lineTo(right(u), u);
    within(b, at(foot[i][0], y, foot[i][1], (i * PI) / 2), () =>
      within(b, at(0, 0, 0, 0, 1, slope, 0), () => {
        b.add(new THREE.ExtrudeGeometry(board, { depth: 0.06, bevelEnabled: false }), 'wood', T, {
          p: [0, -0.005, 0],
          r: [PI / 2, 0, 0],
          ink: 0.6,
        });
        tiles(b, 0, l, C.roof, { row: 0.235, tw: 0.27, seed: seed + i, edges: (u) => [left(u), right(u)] });
        b.box('wood', RIB, [right(l) - left(l), 0.09, 0.08], [(left(l) + right(l)) / 2, 0.01, l - 0.02], { ink: 0.6 });
      }),
    );
    // the ridge between this side and the next
    const r = Math.min(l, deep[(i + 1) % 4]) * flat,
      [sx, sz] = [i < 2 ? 1 : -1, i % 3 ? -1 : 1],
      [cx, cz] = [sx > 0 ? x1 : x0, sz > 0 ? z1 : z0];
    ridge(b, [cx, y + 0.07, cz], [cx + sx * r, y - r * Math.tan(slope) + 0.09, cz + sz * r]);
  });
}
const ridge = (b, p, q, k = 1) => {
  const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.06, (p[2] + q[2]) / 2],
    e = [q[0] + (q[0] - p[0]) * 0.09, q[1] + 0.16 * k, q[2] + (q[2] - p[2]) * 0.09];
  b.tube('tile', RIB, [p, m, q, e], 0.085 * k, 0.06 * k, { ink: 0.7 });
  b.ball('tile', '#6a8cb8', 0.075 * k, e, { ink: 0.6 });
};
const rail = (b, x0, x1, y, z, along = true, h = 0.46) => {
  const P = (s, v) => (along ? [s, v, z] : [z, v, s]),
    n = Math.round((x1 - x0) / 0.3);
  for (const v of [h, h * 0.55])
    b.limb('wood', v === h ? '#a4503f' : T, P(x0, y + v), P(x1, y + v), v === h ? 0.038 : 0.022, undefined, { ink: 0.6 });
  for (let i = 0; i <= n; i++)
    b.limb('wood', T, P(x0 + ((x1 - x0) * i) / n, y), P(x0 + ((x1 - x0) * i) / n, y + h), i % 3 ? 0.016 : 0.032, undefined, { ink: 0.4 });
};
const chochin = (b, p, r, h, c, word, size) =>
  within(b, at(...p), () => {
    // paper, with somebody's light in it
    const prof = [
      [0.001, -h / 2],
      [r * 0.55, -h / 2],
      [r * 0.86, -h * 0.4],
      [r, -h * 0.2],
      [r * 1.02, 0],
      [r, h * 0.2],
      [r * 0.86, h * 0.4],
      [r * 0.55, h / 2],
      [0.001, h / 2],
    ];
    b.lathe('glow', c, prof, { seg: r > 0.3 ? 32 : 16, steps: r > 0.3 ? 26 : 12, shine: 0.62, ink: 0.8 });
    const n = Math.round(h / 0.095);
    for (let i = 1; i < n; i++) {
      const y = -h / 2 + (h * i) / n,
        u = Math.abs(y / (h / 2)),
        q = r * (1.02 - 0.42 * u ** 4);
      b.add(ring(q + 0.004, 0.0085), 'ink', '#a8382f', { p: [0, y, 0], r: [PI / 2, 0, 0], ink: 0 });
    }
    for (const s of [-1, 1]) {
      b.cyl('wood', '#3a2c35', r * 0.6, r * 0.6, 0.1, [0, s * (h / 2 + 0.03), 0], { ink: 0.6 });
      b.cyl('wood', '#d9a545', r * 0.61, r * 0.61, 0.025, [0, s * (h / 2 + 0.03), 0], { ink: 0 });
    }
    b.limb('string', INK, [0, h / 2, 0], [0, h / 2 + 0.3, 0], 0.02, undefined, { ink: 0 });
    b.limb('cloth', '#d9a545', [0, -h / 2 - 0.05, 0], [0, -h / 2 - 0.34, 0], 0.03, 0.05, { ink: 0.4 });
    if (word)
      for (const a of [PI / 4, PI / 4 + PI])
        b.add(
          bend(letter(word, 0.004), ([x, y, z]) => {
            const v = y * size,
              u = (x * size) / r,
              u2 = Math.abs(v / (h / 2)),
              q = r * (1.02 - 0.42 * u2 ** 4) + 0.014 + z;
            return [Math.sin(u + a) * q, v, Math.cos(u + a) * q];
          }),
          'glow',
          '#4a1210',
          { ink: 0, shine: 1 },
        );
    b.halo(c, r * 3.4, [0, 0, 0]);
  });
// cloth on a pole, a little wind in it; word from top to bottom
export function banner(b, w, h, c, ink, word, { size = 0.6, gap = 0.62, top = 0.5, sway = 0.07, seed = 0, hem = null } = {}) {
  const z = (x, y) =>
    Math.sin(x * 5.2 + y * 1.1 + seed) * sway * (0.35 - (y / h) * 0.9) + Math.sin(y * 2.3 + seed * 2) * sway * 0.6 * -(y / h);
  for (const q of cloth(w, h, z, 16, 40))
    b.add(q, 'cloth', c, { ink: 0.35, paint: hem ? (x, y) => new THREE.Color(y < -h + 0.16 || y > -0.12 ? hem : c) : null });
  [...word].forEach((ch, i) => {
    for (const s of [1, -1])
      b.add(
        bend(letter(ch, 0.002, ch === 'ー'), ([x, y, d]) => {
          const X = x * size * s,
            Y = y * size - top - i * gap;
          return [X, Y, z(X, Y) + s * (0.012 + d)];
        }),
        'cloth',
        ink,
        { ink: 0 },
      );
  });
  b.limb('wood', '#c99966', [-w / 2 - 0.12, 0.03, 0], [w / 2 + 0.12, 0.03, 0], 0.035, undefined, { ink: 0.6 });
  for (let i = 0; i < 4; i++)
    b.add(ring(0.045, 0.012), 'cloth', c, { p: [-w / 2 + 0.08 + (i * (w - 0.16)) / 3, 0.02, 0], r: [0, PI / 2, 0], ink: 0.3 });
}

export function drawHouse(b) {
  // the roof over the counter
  skirts(b, 2.95, [-2.35, 2.35], [-1.78, 1.35], [1.4, 1.35, 0.95, 0.9], 0.5, 1);
  b.box('wood', T, [5.0, 0.14, 3.6], [0, 2.93, -0.25], { ink: 0.6 });
  // first floor, and the gallery along two sides of it
  b.box('wall', UP, [4.7, 1.75, 3.1], [0, 3.85, -0.3], { round: 0.02 });
  for (const x of [-2.36, -1.18, 0, 1.18, 2.36])
    for (const z of [1.26, -1.86]) b.box('wood', T, [0.12, 1.75, 0.12], [x, 3.85, z], { ink: 0.6 });
  for (const s of [-1, 1]) for (const z of [-0.8, 0.25]) b.box('wood', T, [0.12, 1.75, 0.12], [s * 2.36, 3.85, z], { ink: 0.6 });
  for (const z of [1.27, -1.87]) for (const y of [3.3, 4.52]) b.box('wood', T, [4.8, 0.1, 0.1], [0, y, z], { ink: 0.5 });
  for (const s of [-1, 1]) for (const y of [3.3, 4.52]) b.box('wood', T, [0.1, 0.1, 3.2], [s * 2.37, y, -0.3], { ink: 0.5 });
  for (const x of [-1.77, -0.59, 0.59, 1.77])
    windowy(b, [x, 3.9, 1.28], 0.96, 1.05, { bars: [3, 3], glow: x === 0.59 ? '#ffd27a' : '#ffe9b8' });
  for (const z of [-1.32, -0.28, 0.75])
    windowy(b, [2.38, 3.9, z], 0.84, 1.05, { ry: PI / 2, bars: [3, 3], glow: z === -0.28 ? '#ffd27a' : '#ffe9b8' });
  for (const z of [-1.3, 0.7]) windowy(b, [-2.38, 3.9, z], 0.84, 0.9, { ry: -PI / 2, shut: '#4f8f86' });
  windowy(b, [-1.4, 3.9, -1.88], 1.0, 0.95, { ry: PI, bars: [1, 1] });
  windowy(b, [0.9, 3.9, -1.88], 0.9, 0.9, { ry: PI, glow: '#6a6a9a', bars: [1, 1] });
  b.ball('ink', '#c98a4a', 0.2, [0.5, 3.62, 1.31], { s: [1, 1.1, 0.05], ink: 0 });
  b.ball('ink', '#c98a4a', 0.14, [0.5, 3.88, 1.31], { s: [1, 1, 0.05], ink: 0 });
  for (const s of [-1, 1]) b.ball('ink', '#c98a4a', 0.05, [0.5 + s * 0.11, 3.99, 1.31], { s: [1, 1, 0.1], ink: 0 }); // somebody sits behind the paper
  b.box('wood', '#a06a48', [5.3, 0.08, 0.6], [0.12, 3.12, 1.6], { ink: 0.7 });
  b.box('wood', '#a06a48', [0.6, 0.08, 3.6], [2.68, 3.12, -0.1], { ink: 0.7 });
  rail(b, -2.5, 2.94, 3.15, 1.87);
  rail(b, -1.85, 1.87, 3.15, 2.95, false);
  for (const [x, z] of [
    [-2.5, 1.87],
    [0.2, 1.87],
    [2.95, 1.87],
    [2.95, -1.85],
  ]) {
    b.limb('wood', T, [x, 3.15, z], [x, 4.62, z], 0.05);
    b.ball('gold', C.gold, 0.055, [x, 3.67, z], { ink: 0.5 });
  }
  for (const [x, z, c] of [
    [-1.5, 1.72, GREEN],
    [2.1, 1.72, PINK],
  ]) {
    b.cyl('pot', '#d2714f', 0.13, 0.1, 0.18, [x, 3.26, z]);
    bush(b, x, 3.33, z, 0.4, c, 14 + Math.round(x));
  }
  // its roof, with a curved gable over the front
  skirts(b, 4.98, [-2.05, 2.05], [-1.6, 1.0], [1.42, 1.35, 0.95, 0.95], 0.42, 11);
  b.box('tile', '#4a6a96', [4.3, 0.12, 2.8], [0, 4.97, -0.3], { ink: 0.6 });
  {
    const top = (u) => 0.72 * Math.exp(-((u / 0.62) ** 2)) + 0.1 * Math.abs(u) ** 2.2,
      w = 1.32,
      N = 26,
      s = new THREE.Shape();
    s.moveTo(-w, -0.1);
    for (let i = 0; i <= N; i++) {
      const u = -w + (2 * w * i) / N;
      s.lineTo(u, top(u));
    }
    s.lineTo(w, -0.1);
    within(b, at(-0.75, 4.72, 1.3), () => {
      b.add(new THREE.ExtrudeGeometry(s, { depth: 0.82, bevelEnabled: false }), 'wall', '#fff3dc', { p: [0, 0, 0], ink: 0.5 });
      for (let i = 0; i < N; i++) {
        const u = -w - 0.08 + ((2 * w + 0.16) * (i + 0.5)) / N,
          v = top(u),
          a = Math.atan2(top(u + 0.03) - top(u - 0.03), 0.06);
        for (let j = 0; j < 5; j++)
          b.box('tile', C.roof[(i * 3 + j) % 4], [0.135, 0.07, 0.24], [u, v + 0.05, 0.02 + j * 0.215], { r: [0, 0, a], ink: 0.35 });
        b.box('wood', '#8a3f35', [0.135, 0.1, 0.07], [u, v - 0.03, 0.96], { r: [0, 0, a], ink: 0.3 });
      }
      b.tube(
        'tile',
        RIB,
        [
          [0, 0.8, 1.02],
          [0, 0.82, 0.4],
          [0, 0.8, -0.2],
        ],
        0.075,
        0.075,
        { ink: 0.7 },
      );
      b.ball('gold', C.gold, 0.13, [0, 0.8, 1.06], { s: [1, 1, 0.6], ink: 0.6 });
      b.box('wood', '#4a3038', [0.62, 0.42, 0.08], [0, 0.2, 0.86], { ink: 0.7, round: 0.2 });
      b.add(letter('麺', 0.02), 'gold', '#ffd98a', { p: [0, 0.2, 0.9], s: [0.4, 0.4, 1], ink: 0, shine: 0.4 });
      for (const e of [-1, 1])
        b.tube(
          'gold',
          '#e8b04a',
          [
            [e * 0.42, 0.12, 0.85],
            [e * 0.6, 0.2, 0.87],
            [e * 0.75, 0.08, 0.86],
            [e * 0.95, 0.02, 0.85],
          ],
          0.03,
          0.012,
          { ink: 0.3 },
        );
    });
  }
  // the drying deck: washing, a ladder, a chair for looking at the moon
  within(b, at(-1.35, 5.1, -0.55), () => {
    for (const [x, z] of [
      [-0.68, -0.75],
      [0.62, -0.75],
      [-0.68, 0.75],
      [0.62, 0.75],
    ])
      b.limb('wood', T, [x, -0.3, z], [x, z < 0 ? 1.5 : 0.62, z], 0.04);
    for (let i = 0; i < 7; i++)
      b.box('wood', ['#b98a5f', '#a97a52', '#c99966'][i % 3], [0.19, 0.05, 1.66], [-0.63 + i * 0.205, 0.12, 0], { ink: 0.4 });
    rail(b, -0.7, 0.64, 0.14, 0.78, true, 0.4);
    rail(b, -0.75, 0.75, 0.14, -0.72, false, 0.4);
    b.limb('string', INK, [-0.7, 1.42, -0.75], [0.64, 1.42, -0.75], 0.012, undefined, { ink: 0 });
    [
      ['#ffffff', 0.36, 0.62],
      ['#e4604f', 0.3, 0.5],
      ['#8fb4f0', 0.34, 0.66],
    ].forEach(([c, w, h], i) =>
      b.box('cloth', c, [w, h, 0.03], [-0.44 + i * 0.43, 1.4 - h / 2, -0.75], { r: [0.06, 0, (i - 1) * 0.04], ink: 0.55 }),
    );
    b.cyl('stool', '#e4604f', 0.15, 0.15, 0.06, [-0.3, 0.34, 0.3]);
    b.limb('metal', '#8f92b0', [-0.3, 0.14, 0.3], [-0.3, 0.32, 0.3], 0.03);
    b.ball('tea', '#7fc4a8', 0.06, [0.22, 0.22, 0.42], { ink: 0.5 });
  });
  // the lantern room
  within(b, at(0.95, 5.0, -0.45), () => {
    b.box('wall', UP, [2.3, 1.5, 2.0], [0, 0.75, 0], { round: 0.02 });
    for (const x of [-1.13, 0, 1.13]) for (const s of [-1, 1]) b.box('wood', T, [0.11, 1.5, 0.11], [x, 0.75, s * 0.98], { ink: 0.6 });
    for (const s of [-1, 1]) {
      b.box('wood', T, [2.4, 0.09, 0.09], [0, 0.36, s * 1.0], { ink: 0.5 });
      b.box('wood', T, [0.09, 0.09, 2.05], [s * 1.15, 0.36, 0], { ink: 0.5 });
    }
    for (const x of [-0.565, 0.565]) windowy(b, [x, 0.9, 1.0], 0.9, 0.9, { bars: [2, 2], glow: '#ffdf94' });
    windowy(b, [1.17, 0.9, 0], 1.5, 0.9, { ry: PI / 2, bars: [4, 2], glow: '#ffdf94' });
    windowy(b, [-1.17, 0.9, 0], 1.5, 0.9, { ry: -PI / 2, bars: [4, 2], glow: '#ffdf94' });
    windowy(b, [0, 0.9, -1.0], 1.3, 0.8, { ry: PI, bars: [3, 1], glow: '#ffdf94' });
    rail(b, -1.32, 1.32, 0.12, 1.24, true, 0.32);
    rail(b, -1.1, 1.24, 0.12, 1.38, false, 0.32);
    b.halo('#ffc76a', 3.0, [0.5, 0.9, 0.6]);
    within(b, at(0, 1.5, 0), () => {
      gable(b, 2.3, 2.0, 1.15, { c: C.roof, over: 0.5, beam: T, seed: 24, row: 0.235, tw: 0.27 });
      for (const s of [-1, 1]) {
        const sh = new THREE.Shape();
        sh.moveTo(-1.0, 0);
        sh.lineTo(1.0, 0);
        sh.lineTo(0, 1.1);
        b.add(new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false }), 'wall', UP, {
          p: [s * 1.12 - 0.03, 0, 0],
          r: [0, PI / 2, 0],
          ink: 0.4,
        });
        b.add(ring(0.2, 0.035), 'wood', T, { p: [s * 1.17, 0.42, 0], r: [0, PI / 2, 0], ink: 0.4 });
        b.ball('glow', '#ffe3a0', 0.18, [s * 1.15, 0.42, 0], { s: [0.2, 1, 1], ink: 0 });
        b.tube(
          'gold',
          '#f0b84a',
          [
            [s * 1.35, 1.2, 0],
            [s * 1.52, 1.34, 0],
            [s * 1.5, 1.56, 0],
            [s * 1.36, 1.72, 0],
          ],
          0.1,
          0.03,
          { ink: 0.6 },
        );
        b.ball('gold', '#f0b84a', 0.085, [s * 1.33, 1.76, 0], { s: [1.3, 0.8, 0.4], ink: 0.5 });
      }
      b.limb('tile', RIB, [-1.6, 1.23, 0], [1.6, 1.23, 0], 0.085, undefined, { ink: 0.7 });
    });
  });
  // what hangs from it: indigo cloth on the corner post, one big lantern over the door
  b.limb('wood', '#c99966', [2.3, 4.5, -0.75], [3.95, 4.5, -0.75], 0.045, undefined, { ink: 0.6 });
  b.limb('wood', T, [2.62, 2.52, 1.7], [3.02, 2.52, 2.72], 0.05);
}

// What hangs on the house and moves in the wind: { at: the place it hangs from, turn, draw }. draw() starts at that place and goes down
export const HANGING = [
  {
    at: [3.62, 4.36, -0.75],
    turn: PI / 4,
    cloth: true,
    draw: (b) =>
      banner(b, 0.92, 2.9, '#2f4a78', '#fbf4e6', 'らーめん', { size: 0.78, gap: 0.66, top: 0.47, sway: 0.075, seed: 1.2, hem: '#263c64' }),
  },
  {
    at: [2.98, 2.52, 2.66],
    draw(b) {
      chochin(b, [0, -0.92, 0], 0.5, 1.24, '#ee5a42', '麺', 0.78);
      b.halo('#ff8a5c', 2.4, [0, -1.02, 0.24]);
    },
  },
  ...Array.from({ length: 8 }, (_, i) => ({
    at: i < 5 ? [-1.95 + i * 0.98, 4.75, 1.9] : [2.98, 4.75, 0.95 - (i - 5) * 0.98],
    draw: (b) => chochin(b, [0, -0.45, 0], 0.13, 0.3, (i < 5 ? i % 2 : i % 2 === 0) ? '#ffb35c' : '#f0634a'),
  })),
];
