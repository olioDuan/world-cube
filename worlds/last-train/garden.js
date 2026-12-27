// The green round the street: a lawn, a red gate, bamboo, a golden tree, leeks for the soup. All of it stands still.
import { PI, INK, at, within, rng, noise, leaves, bush, spike } from '../../engine/kit.js';
import { grass, daisies } from '../../engine/meadow.js';
import { banner } from './house.js';
import { S } from './layout.js';

export const EDGE = 5.36; // here the street ends
const road = (x, z) => (Math.abs(x) < EDGE && Math.abs(z) < EDGE) || (x < 0 && z > 2.08 && z < 3.76) || (z < 0 && x > 3.52 && x < EDGE);
const POND = [2.7, 6.42, 1.35, 0.66],
  pond = (x, z) => Math.hypot((x - POND[0]) / POND[2], (z - POND[1]) / POND[3]),
  BED = (x, z) => z < -5.75 && z > -7.0 && x > -4.3 && x < 0.9,
  WAY = (x, z) => Math.abs(x + 6.4) < 0.36 && z < 2.1 && z > -1.3;
export const lawn = (x, z) => !road(x, z),
  rise = (x, z) => (lawn(x, z) ? 0.1 + noise(x * 0.8 + 30, z * 0.8 + 30) * 0.12 : 0);
const thick = (x, z) => (!lawn(x, z) || pond(x, z) < 1.12 || BED(x, z) || WAY(x, z) ? 0 : 1);
const HYDRA = ['#5f6fc0', '#8292e0', '#a9b4f2', '#d6dcff'],
  LILAC = ['#8a5fb0', '#a97fd0', '#c9a6ea', '#e9d5fb'],
  RED = '#e4503f',
  DARK = '#3a2f45';

// on its own, because it throws no shadows: there are too many blades, and nobody would notice
export function drawGrass(b) {
  grass(b, { S: S - 0.02, inside: thick, y: rise, n: 7400, w: 0.068, c: ['#4a7f62', '#5da067', '#86c06d', '#b8dc82'], seed: 4 });
}
export function drawGarden(b) {
  daisies(b, { S, inside: thick, y: rise, n: 34, c: ['#ffffff', '#ffd9e6', '#cfd6ff'] });
  const r = rng(8),
    kerb = (x, z, along, i) =>
      b.box('stone', i % 2 ? '#e4dfe8' : '#d3cddc', along ? [0.38, 0.24, 0.18] : [0.18, 0.24, 0.38], [x, 0.06, z], {
        ink: 0.5,
        round: 0.3,
      });
  let i = 0;
  for (let q = -5.2; q < 5.3; q += 0.4) {
    i++;
    if (q < 2.0 || q > 3.85) kerb(-EDGE, q, false, i);
    kerb(EDGE + 0.05, q, false, i);
    kerb(q, EDGE + 0.02, true, i);
    if (q < 3.45) kerb(q, -EDGE, true, i);
  }
  for (let q = 5.55; q < S; q += 0.4) {
    i++;
    kerb(-q, 2.0, true, i);
    kerb(-q, 3.84, true, i);
    kerb(3.42, -q, false, i);
    kerb(EDGE + 0.05, -q, false, i);
  }
  b.box('paint', '#ffd98a', [0.8, 0.03, 0.1], [-6.5, 0.02, 2.92], { ink: 0 });
  for (const z of [-5.9, -7.0]) b.box('paint', '#ffd98a', [0.1, 0.03, 0.7], [4.45, 0.02, z], { ink: 0 });
  gate(b);
  ginkgo(b, 2.35, -6.35);
  bamboo(b, r);
  field(b, r);
  water(b);
  b.limb('wood', '#8f5c40', [-4.84, 0.1, 1.9], [-4.84, 2.8, 1.9], 0.035);
  for (const [z, c] of [
    [-0.1, RED],
    [0.62, '#f07a5f'],
    [1.34, RED],
  ])
    jizo(b, at(6.35, rise(6.35, z), z, PI / 4), c);
  for (const [x, z, k, c] of [
    [6.5, -1.6, 1.15, HYDRA],
    [6.1, -2.7, 0.95, LILAC],
    [6.6, 2.55, 1.1, LILAC],
    [6.1, 3.35, 0.9, HYDRA],
    [-6.7, 4.6, 1.1, HYDRA],
    [-6.3, 5.7, 1.2, LILAC],
    [-5.2, 6.5, 1.0, HYDRA],
    [5.1, 6.5, 0.9, HYDRA],
    [6.4, -5.9, 1.2, HYDRA],
    [6.2, -4.7, 0.9, LILAC],
    [-5.0, -6.5, 1.0, HYDRA],
  ])
    shrub(b, x, rise(x, z), z, k, c, Math.round(x * 7 + z * 3 + 60));
  for (const [x, z, k] of [
    [-3.6, 6.5, 1],
    [-2.9, 6.85, 0.8],
    [0.6, 6.7, 0.95],
    [6.9, 6.7, 0.9],
    [-7.0, 6.9, 0.9],
    [6.9, -6.9, 0.7],
  ])
    reed(b, x, rise(x, z), z, k, r);
  tanuki(b, at(1.55, 0.14, 1.15, 0.5, 0.95));
}
// the flag by the gates, see HANGING in house.js
export const FLAG = {
  at: [-4.55, 2.62, 1.62],
  turn: PI / 4,
  cloth: true,
  draw: (b) =>
    banner(b, 0.56, 1.95, '#f6ead2', '#a8382f', 'らーめん', { size: 0.44, gap: 0.42, top: 0.34, sway: 0.09, seed: 3.1, hem: '#c9503f' }),
};
const shrub = (b, x, y, z, k, c, seed) => {
  bush(b, x, y, z, k * 1.05, ['#355f55', '#467f5a', '#5f9f62', '#83bd6d'], seed);
  const r = rng(seed + 5);
  for (let i = 0; i < 7; i++) {
    const a = r() * 6.28,
      q = 0.15 + r() * 0.33 * k;
    leaves(b, [x + Math.cos(a) * q, y + 0.3 * k + r() * 0.24 * k, z + Math.sin(a) * q], 0.13 * k + 0.02, 26, 0.045, c, seed + i, {
      ink: 0.6,
    });
  }
};
const reed = (b, x, y, z, k, r) => {
  for (let i = 0; i < 11; i++) {
    const a = r() * 6.28,
      l = (0.9 + r() * 0.7) * k,
      d = 0.2 + r() * 0.35,
      p = [x + Math.cos(a) * d, y + l, z + Math.sin(a) * d];
    b.tube(
      'leaf',
      '#8fae6a',
      [[x + Math.cos(a) * 0.06, y - 0.05, z + Math.sin(a) * 0.06], [x + Math.cos(a) * d * 0.4, y + l * 0.6, z + Math.sin(a) * d * 0.4], p],
      0.014,
      0.008,
      {
        ink: 0,
        steps: 6,
      },
    );
    if (i % 2)
      b.limb('plume', '#fff1d8', p, [p[0] + Math.cos(a) * 0.16, p[1] + 0.3 * k, p[2] + Math.sin(a) * 0.16], 0.05 * k, 0.018, { ink: 0.35 });
  }
};
// four red gates in a row, a little house behind them, a fox on each side
function gate(b) {
  const x = -6.4;
  for (let i = 0; i < 9; i++)
    b.box('stone', ['#cbc6d8', '#bcb6cc', '#d8d3e0'][i % 3], [0.62, 0.14, 0.34], [x + (i % 2 ? 0.03 : -0.03), 0.1, 1.85 - i * 0.39], {
      ink: 0.45,
      round: 0.35,
    });
  for (let i = 0; i < 4; i++) {
    const z = 1.55 - i * 0.62,
      k = i ? 0.94 : 1.08,
      w = 0.62 * k,
      h = 1.95 * k;
    for (const s of [-1, 1]) {
      b.limb('gate', RED, [x + s * (w + 0.05), 0, z], [x + s * w, h, z], 0.085 * k, 0.075 * k, { ink: 0.8 });
      b.cyl('gate', DARK, 0.115 * k, 0.11 * k, 0.24, [x + s * (w + 0.05), 0.16, z], { ink: 0.6 });
    }
    b.box('gate', RED, [w * 2 + 0.36, 0.1, 0.1], [x, h - 0.36, z], { ink: 0.7 });
    b.tube(
      'gate',
      RED,
      [
        [x - w - 0.36, h + 0.11, z],
        [x - w * 0.5, h + 0.01, z],
        [x + w * 0.5, h + 0.01, z],
        [x + w + 0.36, h + 0.11, z],
      ],
      0.085,
      0.085,
      { ink: 0.8 },
    );
    b.tube(
      'gate',
      DARK,
      [
        [x - w - 0.42, h + 0.23, z],
        [x - w * 0.5, h + 0.12, z],
        [x + w * 0.5, h + 0.12, z],
        [x + w + 0.42, h + 0.23, z],
      ],
      0.06,
      0.06,
      { ink: 0.8 },
    );
    if (!i) b.box('sign', DARK, [0.2, 0.3, 0.06], [x, h - 0.17, z + 0.05], { ink: 0.6 });
    if (!i) b.box('sign', '#ffd45e', [0.13, 0.22, 0.07], [x, h - 0.17, z + 0.055], { ink: 0 });
  }
  within(b, at(x, 0.1, -1.95), () => {
    b.box('stone', '#c5bfd2', [1.35, 0.3, 1.1], [0, 0.14, 0], { round: 0.12 });
    b.box('wood', '#a06a48', [0.86, 0.8, 0.66], [0, 0.68, 0], { round: 0.06 });
    b.box('glow', '#ffe3a0', [0.5, 0.52, 0.05], [0, 0.66, 0.33], { ink: 0.5 });
    for (const s of [-0.12, 0, 0.12]) b.box('wood', '#6b4436', [0.03, 0.54, 0.05], [s, 0.66, 0.36], { ink: 0 });
    for (const s of [-1, 1]) {
      b.box('roof', '#4a6a96', [1.28, 0.1, 0.72], [0, 1.28, s * 0.27], { r: [s * 0.62, 0, 0], ink: 0.8, round: 0.2 });
      b.limb('string', '#fff6ea', [s * 0.46, 0.98, 0.42], [0, 0.9, 0.46], 0.035, 0.035, { ink: 0.5 });
    }
    b.limb('roof', '#3a5480', [-0.7, 1.5, 0], [0.7, 1.5, 0], 0.07);
    b.halo('#ffcf6a', 1.5, [0, 0.8, 0.6]);
  });
  for (const s of [-1, 1])
    within(b, at(x + s * 0.72, rise(x + s * 0.72, -1.05), -1.05, s * -0.3), () => {
      b.box('stone', '#bcb6cc', [0.34, 0.26, 0.34], [0, 0.1, 0], { ink: 0.6 });
      b.ball('fox', '#fdf8f0', 0.15, [0, 0.4, -0.02], { s: [0.85, 1.25, 1] });
      b.ball('fox', '#fdf8f0', 0.12, [0, 0.66, 0.06], { s: [1, 0.9, 1.1] });
      b.cyl('fox', '#fdf8f0', 0.05, 0.02, 0.12, [0, 0.63, 0.19], { r: [PI / 2, 0, 0], ink: 0.5 });
      for (const e of [-1, 1]) b.add(spike(0.05, 0.15), 'fox', '#fdf8f0', { p: [e * 0.07, 0.8, 0.04] });
      b.box('cloth', RED, [0.22, 0.12, 0.05], [0, 0.5, 0.13], { ink: 0.4 });
      b.tube(
        'fox',
        '#fdf8f0',
        [
          [0, 0.3, -0.12],
          [0, 0.5, -0.28],
          [0, 0.76, -0.2],
        ],
        0.06,
        0.09,
      );
    });
  within(b, at(-5.72, 0.1, 1.55), () => lantern(b));
}
const lantern = (b) => {
  b.cyl('stone', '#bcb6cc', 0.2, 0.17, 0.14, [0, 0.07, 0]);
  b.cyl('stone', '#cbc6d8', 0.075, 0.075, 0.6, [0, 0.42, 0]);
  b.box('stone', '#cbc6d8', [0.34, 0.08, 0.34], [0, 0.74, 0]);
  b.box('glow', '#ffe3a0', [0.22, 0.2, 0.22], [0, 0.88, 0], { ink: 0.6 });
  b.lathe(
    'stone',
    '#a9a3bd',
    [
      [0.001, 0.2],
      [0.06, 0.16],
      [0.3, 0.0],
      [0.001, 0.0],
    ],
    { p: [0, 0.98, 0], steps: 0, seg: 6 },
  );
  b.ball('stone', '#a9a3bd', 0.05, [0, 1.2, 0]);
  b.halo('#ffcf6a', 1.2, [0, 0.88, 0]);
};
function ginkgo(b, x, z) {
  within(b, at(x, 0, z, 0, 1.38), () => {
    const x = 0,
      z = 0;
    b.tube(
      'bark',
      '#8a6a5f',
      [
        [x, -0.05, z],
        [x + 0.05, 1.1, z],
        [x - 0.1, 2.2, z + 0.05],
        [x, 3.4, z],
      ],
      0.24,
      0.13,
    );
    for (const [a, h, l] of [
      [0.4, 1.7, 1.2],
      [2.3, 2.0, 1.1],
      [4.0, 1.85, 1.15],
      [5.4, 2.4, 0.9],
    ])
      b.tube(
        'bark',
        '#8a6a5f',
        [
          [x, h, z],
          [x + Math.cos(a) * l * 0.5, h + 0.45, z + Math.sin(a) * l * 0.5],
          [x + Math.cos(a) * l, h + 1.0, z + Math.sin(a) * l],
        ],
        0.1,
        0.05,
      );
    for (const a of [0.3, 1.7, 3.2, 4.6])
      b.tube(
        'bark',
        '#8a6a5f',
        [
          [x, 0.2, z],
          [x + Math.cos(a) * 0.3, 0.12, z + Math.sin(a) * 0.3],
          [x + Math.cos(a) * 0.55, 0.05, z + Math.sin(a) * 0.55],
        ],
        0.12,
        0.04,
      );
    [
      [0, 4.5, 0, 1.15, 300],
      [0.75, 3.7, 0.55, 0.85, 200],
      [-0.85, 3.6, 0.5, 0.88, 200],
      [-0.5, 3.75, -0.85, 0.85, 180],
      [0.75, 3.85, -0.7, 0.8, 170],
      [0.05, 3.3, 0.9, 0.72, 160],
      [0.15, 5.4, -0.1, 0.72, 160],
      [-0.75, 4.55, 0.1, 0.72, 140],
      [0.8, 4.6, 0.15, 0.7, 150],
      [-0.1, 4.3, 0.95, 0.62, 130],
      [-1.25, 3.95, -0.2, 0.5, 100],
      [1.3, 4.0, -0.05, 0.52, 100],
      [0.4, 5.0, 0.6, 0.5, 100],
    ].forEach(([dx, y, dz, q, n], i) =>
      leaves(b, [x + dx, y, z + dz], [q, q * 0.84, q], Math.round(n * 3), 0.07, ['#dc9632', '#e8a03a', '#ffc54a', '#ffe38a'], 31 + i, {
        ink: 0.6,
      }),
    );
  });
  const c = ['#c9822e', '#eba63a', '#ffc94f', '#ffe58a'],
    r = rng(77);
  for (let i = 0; i < 130; i++) {
    const a = r() * 6.28,
      d = 0.3 + r() ** 0.7 * 3.4,
      u = x + Math.cos(a) * d,
      v = z + Math.sin(a) * d;
    if (Math.abs(u) > S - 0.1 || Math.abs(v) > S - 0.1) continue;
    b.box('leaf', c[1 + (i % 3)], [0.13, 0.015, 0.1], [u, lawn(u, v) ? rise(u, v) + 0.2 + r() * 0.08 : 0.05, v], {
      r: [(r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7],
      ink: 0.15,
    });
  }
}
function bamboo(b, r) {
  for (let i = 0; i < 17; i++) {
    const x = -6.45 + (r() - 0.5) * 1.35,
      z = -5.1 + (r() - 0.5) * 3.3,
      h = 3.3 + r() * 2.3,
      lx = (r() - 0.5) * 0.7,
      lz = (r() - 0.5) * 0.7,
      c = ['#6fae6a', '#8cc279', '#5a9a66'][i % 3],
      p = (u) => [x + lx * u * u, h * u, z + lz * u * u];
    for (let j = 0; j < 7; j++) {
      b.limb('bamboo', c, p(j / 7), p((j + 0.95) / 7), 0.062 - j * 0.005, 0.06 - j * 0.005, { ink: 0.45 });
    }
    for (let j = 5; j < 10; j++) {
      const q = p(j / 9.4),
        a = r() * 6.28;
      leaves(
        b,
        [q[0] + Math.cos(a) * 0.22, q[1] + 0.05, q[2] + Math.sin(a) * 0.22],
        [0.36, 0.16, 0.36],
        20,
        0.15,
        ['#3f7a52', '#569a58', '#82bf68', '#b4dc82'],
        i * 11 + j,
        {
          ink: 0,
        },
      );
    }
  }
}
function field(b, r) {
  b.box('soil', '#7a5f66', [5.1, 0.16, 1.3], [-1.7, 0.1, -6.38], { round: 0.4, ink: 0.7 });
  for (let j = 0; j < 3; j++) {
    b.limb('soil', '#8f7076', [-4.0, 0.18, -6.8 + j * 0.42], [0.6, 0.18, -6.8 + j * 0.42], 0.12, 0.12, { ink: 0.5 });
    for (let i = 0; i < 12; i++) {
      const x = -3.9 + i * 0.38 + (r() - 0.5) * 0.08,
        z = -6.8 + j * 0.42;
      if (Math.abs(x + 0.9) < 0.35 && j === 1) continue;
      b.limb('leek', '#fbfff0', [x, 0.24, z], [x, 0.42, z], 0.032, 0.032, { ink: 0.35 });
      for (let k = 0; k < 3; k++) {
        const a = r() * 6.28;
        b.tube(
          'leek',
          k % 2 ? '#4f9f62' : '#6fbb6c',
          [
            [x, 0.4, z],
            [x + Math.cos(a) * 0.05, 0.62, z + Math.sin(a) * 0.05],
            [x + Math.cos(a) * 0.17, 0.78 + r() * 0.12, z + Math.sin(a) * 0.17],
          ],
          0.026,
          0.01,
          { ink: 0, steps: 5 },
        );
      }
    }
  }
  within(b, at(-0.9, 0.15, -6.38, PI + 0.2), () => {
    b.limb('wood', '#8f5c40', [0, 0, 0], [0, 1.5, 0], 0.045);
    b.limb('wood', '#8f5c40', [-0.62, 1.08, 0], [0.62, 1.08, 0], 0.035);
    b.box('cloth', '#5b8fd0', [0.62, 0.6, 0.24], [0, 0.88, 0], { round: 0.35, taper: 0.8 });
    for (const s of [-1, 1]) b.limb('cloth', '#5b8fd0', [s * 0.26, 1.08, 0], [s * 0.56, 1.06, 0], 0.1, 0.09);
    b.ball('cloth', '#fff3dc', 0.21, [0, 1.42, 0]);
    b.lathe(
      'straw',
      '#e8c987',
      [
        [0.001, 0.26],
        [0.1, 0.2],
        [0.42, 0],
        [0.001, 0.02],
      ],
      { p: [0, 1.52, 0], steps: 0, seg: 20 },
    );
    for (const s of [-1, 1]) b.ball('ink', INK, 0.026, [s * 0.075, 1.44, 0.2], { ink: 0 });
    b.tube(
      'ink',
      INK,
      [
        [-0.06, 1.35, 0.2],
        [0, 1.32, 0.21],
        [0.06, 1.35, 0.2],
      ],
      0.01,
      0.01,
      { ink: 0 },
    );
  });
}
function water(b) {
  const [x, z, w, d] = POND;
  b.cyl('pond', '#6a7fae', 1, 1, 0.1, [x, 0.1, z], { s: [w, 1, d], ink: 0 });
  b.cyl('glow', '#86c4e6', 0.95, 0.95, 0.05, [x, 0.15, z], { s: [w, 1, d], shine: 0.35, ink: 0 });
  const r = rng(5);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.283,
      q = 0.13 + r() * 0.08;
    b.rock('stone', ['#b9b2c8', '#a49dba', '#d2ccdc'][i % 3], q, [x + Math.cos(a) * w * 1.04, 0.17, z + Math.sin(a) * d * 1.06], {
      r: [r() * 3, r() * 3, 0],
      s: [1.2, 0.8, 1],
      ink: 0.6,
    });
  }
  for (const [u, v, a, c, c2] of [
    [-0.45, 0.08, 0.5, '#ffffff', RED],
    [0.35, -0.12, 2.6, '#ff9a3c', '#ffffff'],
    [0.75, 0.2, 4.2, '#ffffff', '#ff9a3c'],
  ])
    within(b, at(x + u, 0.19, z + v, a), () => {
      b.ball('fish', c, 0.1, [0, 0, 0], { s: [0.8, 0.4, 1.8], ink: 0.35 });
      b.ball('fish', c2, 0.07, [0.01, 0.022, 0.05], { s: [0.9, 0.4, 1.1], ink: 0 });
      b.ball('fish', c, 0.07, [0, 0, -0.22], { s: [1.1, 0.25, 0.9], ink: 0.3 });
    });
  for (const [u, v, q] of [
    [-0.95, -0.15, 0.17],
    [-0.75, 0.22, 0.12],
    [0.05, 0.33, 0.14],
    [1.0, -0.12, 0.13],
  ])
    b.cyl('leaf', '#6fae6a', q, q, 0.025, [x + u, 0.19, z + v], { ink: 0.35 });
  b.ball('petal', '#ffc2d8', 0.075, [x - 0.93, 0.25, z - 0.14], { s: [1, 0.8, 1], ink: 0.4 });
}
const jizo = (b, m, c) =>
  within(b, m, () => {
    b.box('stone', '#bcb6cc', [0.4, 0.14, 0.4], [0, 0.06, 0], { ink: 0.6 });
    b.cyl('stone', '#d3cddc', 0.17, 0.13, 0.42, [0, 0.33, 0]);
    b.ball('stone', '#dcd7e4', 0.16, [0, 0.66, 0]);
    b.lathe(
      'cloth',
      c,
      [
        [0.12, -0.06],
        [0.215, -0.1],
        [0.15, 0.04],
        [0.06, 0.1],
      ],
      { p: [0, 0.48, 0], ink: 0.5, steps: 0 },
    );
    b.ball('cloth', c, 0.165, [0, 0.72, -0.012], { s: [1.02, 0.74, 1.02], ink: 0.5 });
    for (const s of [-1, 1])
      b.tube(
        'ink',
        INK,
        [
          [s * 0.06 - 0.03, 0.655, 0.152],
          [s * 0.06, 0.64, 0.158],
          [s * 0.06 + 0.03, 0.655, 0.152],
        ],
        0.009,
        0.009,
        { ink: 0, steps: 5 },
      );
    b.ball('nose', '#f4a9a6', 0.03, [0.1, 0.61, 0.125], { ink: 0 });
    b.ball('nose', '#f4a9a6', 0.03, [-0.1, 0.61, 0.125], { ink: 0 });
  });
// the badger-dog that stands in front of every good place to eat
const tanuki = (b, m) =>
  within(b, m, () => {
    const F = '#9a6a4a',
      L = '#f3dfc0';
    b.ball('clay', F, 0.3, [0, 0.36, 0], { s: [1, 1.1, 0.95] });
    b.ball('clay', L, 0.25, [0, 0.35, 0.09], { s: [0.98, 1.05, 0.9], ink: 0.4 });
    for (const s of [-1, 1]) {
      b.ball('clay', F, 0.12, [s * 0.16, 0.07, 0.1], { s: [1, 0.6, 1.4] });
      b.limb('clay', F, [s * 0.26, 0.5, 0.02], [s * 0.33, 0.3, 0.12], 0.075, 0.07);
      b.ball('clay', F, 0.075, [s * 0.16, 0.98, -0.03]);
    }
    b.ball('clay', F, 0.22, [0, 0.8, 0.02], { s: [1.1, 0.95, 1] });
    b.ball('clay', L, 0.11, [0, 0.74, 0.17], { s: [1.1, 0.8, 0.9], ink: 0 });
    b.ball('ink', INK, 0.035, [0, 0.79, 0.27], { ink: 0 });
    for (const s of [-1, 1]) {
      b.ball('ink', '#4a3428', 0.07, [s * 0.1, 0.83, 0.17], { s: [1, 1, 0.6], ink: 0 });
      b.ball('glow', '#fff', 0.034, [s * 0.1, 0.84, 0.215], { ink: 0 });
      b.ball('ink', INK, 0.019, [s * 0.1, 0.84, 0.243], { ink: 0 });
    }
    b.lathe(
      'straw',
      '#e8c987',
      [
        [0.001, 0.2],
        [0.1, 0.16],
        [0.36, 0],
        [0.001, 0.02],
      ],
      { p: [0, 0.98, -0.04], steps: 0, seg: 20, r: [-0.2, 0, 0] },
    );
    b.lathe(
      'jar',
      '#f7f4ff',
      [
        [0.001, 0],
        [0.1, 0.01],
        [0.12, 0.12],
        [0.05, 0.24],
        [0.06, 0.29],
        [0.001, 0.29],
      ],
      { p: [0.38, 0.16, 0.16], seg: 14, steps: 12 },
    );
  });
