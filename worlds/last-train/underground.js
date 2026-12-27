// Under the street: the end of a platform beside the train, a cellar with rice wine, and what has been lying in the earth for longer. All of it stands still.
import { PI, INK, within, at, on, ring } from '../../engine/kit.js';
import { letter, bend } from '../../engine/letters.js';
import { S, CY, CZ, R } from './layout.js';

const BRICK = ['#d98a74', '#c4755f', '#e39a84'];
// where the tunnel is wider than the train: the end of a platform, with its boards, its clock and somebody who has missed the one before
export function drawStation(b) {
  const y = CY - 0.62,
    z = CZ - 1.12;
  b.box('stone', '#d8d0dc', [3.0, 0.72, 1.15], [5.85, CY - 1.0, z], { round: 0.06 });
  b.box('stone', '#f4eef6', [3.0, 0.07, 1.2], [5.85, y, z + 0.02], { ink: 0.6 });
  b.box('paint', '#ffcf3f', [3.0, 0.03, 0.16], [5.85, y + 0.045, z + 0.44], { ink: 0.3 });
  for (let i = 0; i < 20; i++) b.ball('paint', '#e8b020', 0.02, [4.42 + i * 0.15, y + 0.06, z + 0.44], { ink: 0 });
  within(b, at(5.75, CY + 0.42, z - 0.42), () => {
    b.box('sign', '#3a3f5c', [1.9, 0.86, 0.08], [0, 0, 0], { round: 0.15 });
    b.box('glow', '#fbfdff', [1.8, 0.76, 0.09], [0, 0, 0.004], { ink: 0, shine: 0.7 });
    b.box('glow', '#3f9d8c', [1.8, 0.15, 0.095], [0, -0.16, 0.006], { ink: 0, shine: 0.4 });
    b.box('glow', '#e8432f', [0.16, 0.16, 0.1], [0, -0.16, 0.008], { ink: 0, shine: 0.4 });
    [...'月見台'].forEach((c, i) =>
      b.add(letter(c, 0.01), 'ink', '#2a2f45', { p: [(i - 1) * 0.42, 0.14, 0.05], s: [0.34, 0.34, 1], ink: 0 }),
    );
    for (const s of [-1, 1]) {
      b.box('ink', '#2a2f45', [0.34, 0.035, 0.01], [s * 0.6, -0.3, 0.05], { ink: 0 });
      b.limb('metal', '#8f92b0', [s * 0.8, -0.42, 0], [s * 0.8, -1.02, 0], 0.035);
    }
  });
  within(b, at(5.0, CY + 1.28, CZ + 0.15, 0.12), () => {
    b.box('metal', '#2b2d42', [1.7, 0.5, 0.2], [0, 0, 0], { round: 0.15 });
    for (const s of [-0.6, 0.6]) b.limb('metal', '#5a5d80', [s, 0.24, 0], [s, 0.62, 0], 0.03);
    [...'終電'].forEach((c, i) => b.add(letter(c, 0.01), 'glow', '#ff9a3c', { p: [-0.6 + i * 0.33, 0, 0.105], s: [0.3, 0.3, 1], ink: 0 }));
    let x = 0.16;
    for (const c of '0:24') {
      const w = c === ':' ? 0.09 : 0.2;
      b.add(letter(c, 0.01), 'glow', '#8fe08a', { p: [x + w / 2 - 0.05, 0, 0.105], s: [0.27, 0.27, 1], ink: 0 });
      x += w;
    }
    b.halo('#ffb05c', 0.9, [0, 0, 0.3]);
  });
  b.cyl('metal', '#3a3f5c', 0.2, 0.2, 0.09, [6.95, CY + 0.82, z - 0.3], { r: [PI / 2, 0, 0] });
  b.cyl('glow', '#fffdf2', 0.165, 0.165, 0.1, [6.95, CY + 0.82, z - 0.295], { r: [PI / 2, 0, 0], ink: 0, shine: 0.7 });
  b.limb('ink', INK, [6.95, CY + 0.82, z - 0.235], [6.95, CY + 0.93, z - 0.235], 0.011, 0.011, { ink: 0 });
  b.limb('ink', INK, [6.95, CY + 0.82, z - 0.235], [7.03, CY + 0.86, z - 0.235], 0.011, 0.011, { ink: 0 });
  within(b, at(6.3, y + 0.04, z - 0.02), () => {
    b.box('wood', '#b07a54', [1.1, 0.07, 0.34], [0, 0.3, 0], { ink: 0.6 });
    for (const s of [-0.42, 0.42]) b.box('metal', '#5a5d80', [0.07, 0.28, 0.28], [s, 0.14, 0], { ink: 0.5 });
    within(b, at(-0.15, 0.34, 0.02), () => {
      b.ball('fur', '#8f6a55', 0.2, [0, 0.2, 0], { s: [1, 1.2, 0.95] });
      b.box('cloth', '#3f5a86', [0.4, 0.34, 0.34], [0, 0.18, 0], { round: 0.45, ink: 0.6 });
      b.box('cloth', '#e4604f', [0.06, 0.2, 0.03], [0, 0.22, 0.17], { ink: 0.3 });
      b.ball('fur', '#a67f66', 0.19, [0.05, 0.53, 0.05], { ink: 0.8 });
      for (const s of [-1, 1]) {
        b.ball('fur', '#a67f66', 0.07, [0.05 + s * 0.15, 0.67, 0.02]);
        b.tube(
          'ink',
          INK,
          [
            [0.05 + s * 0.07 - 0.03, 0.54, 0.235],
            [0.05 + s * 0.07, 0.522, 0.24],
            [0.05 + s * 0.07 + 0.03, 0.54, 0.235],
          ],
          0.009,
          0.009,
          { ink: 0, steps: 5 },
        );
        b.limb('cloth', '#2f4568', [s * 0.09, 0.08, 0.1], [s * 0.1, 0.06, 0.34], 0.06, 0.055);
      }
      b.ball('nose', '#4a3428', 0.03, [0.05, 0.49, 0.24], { ink: 0 });
    });
    b.box('bag', '#7a4f3c', [0.3, 0.24, 0.12], [0.34, 0.46, 0], { round: 0.2, ink: 0.7 });
  });
  for (const x of [-6.7, -5.5]) {
    b.box('glow', '#fff6d2', [0.16, 0.34, 0.08], [x, CY + 0.75, CZ - R * 0.86], { ink: 0.5 });
    b.halo('#ffe2a6', 1.0, [x, CY + 0.7, CZ - 1.3]);
  }
  b.box('metal', '#e8432f', [0.42, 0.6, 0.16], [-6.1, CY - 0.35, CZ - 1.55], { round: 0.15 });
  b.box('metal', '#f4eef6', [0.26, 0.12, 0.17], [-6.1, CY - 0.2, CZ - 1.545], { ink: 0 });
  b.box('sign', '#fbfdff', [1.0, 0.7, 0.05], [-6.5, CY - 0.02, CZ - 1.72], { ink: 0.5 });
  b.tube(
    'paint',
    '#3f9d8c',
    [
      [-6.9, CY - 0.1, CZ - 1.68],
      [-6.6, CY + 0.1, CZ - 1.68],
      [-6.3, CY - 0.05, CZ - 1.68],
      [-6.1, CY + 0.12, CZ - 1.68],
    ],
    0.02,
    0.02,
    { ink: 0 },
  );
  for (const [u, v] of [
    [0.2, 1.2],
    [-0.35, 1.05],
  ])
    b.limb('pipe', '#c98f6a', [-7.3, CY + v, CZ - R * 0.75 + u * 0.3], [7.3, CY + v, CZ - R * 0.75 + u * 0.3], 0.045, 0.045, { ink: 0.4 });
}
// down here since long before the street: a pot, a snail as big as a wheel, an old wall; and barrels of rice wine that somebody keeps for himself
export function drawRelics(b) {
  const rice = (s, y, z, q = 1) => {
    b.cyl('straw', '#f3e6c4', 0.36 * q, 0.34 * q, 0.62 * q, [s, y, z]);
    for (const v of [-0.22, 0.22]) b.add(ring(0.36 * q, 0.025), 'straw', '#c99a5a', { p: [s, y + v * q, z], r: [PI / 2, 0, 0], ink: 0.4 });
    b.add(
      bend(letter('酒', 0.003), ([x, v, d]) => {
        const a = (x * 0.42 * q) / (0.36 * q);
        return [s + Math.sin(a) * (0.37 * q + d), y + v * 0.42 * q, z + Math.cos(a) * (0.37 * q + d)];
      }),
      'ink',
      '#c23a30',
      { ink: 0 },
    );
  };
  on(b, 1, () => {
    const y = -3.42,
      z = S - 0.8;
    for (const [s, k] of [
      [4.25, 0],
      [5.0, 0],
      [5.75, 0],
      [4.62, 1],
      [5.38, 1],
    ])
      rice(s, y + 0.32 + k * 0.62, z - 0.12);
    b.limb('string', INK, [5.0, y + 2.3, z + 0.1], [5.0, y + 1.95, z + 0.1], 0.012, 0.012, { ink: 0 });
    b.ball('glow', '#fff0b8', 0.09, [5.0, y + 1.86, z + 0.1], { ink: 0.6 });
    b.halo('#ffcf6a', 1.5, [5.0, y + 1.7, z + 0.2]);
    const [a, v] = [4.6, -5.9];
    for (let i = 0; i < 44; i++) {
      const t = i / 43,
        g = t * 13.5,
        q = 0.72 * Math.exp(-0.145 * g);
      b.ball('shell', i % 2 ? '#e8cfae' : '#d2b18f', 0.035 + 0.26 * q, [a + Math.cos(g) * q, v + Math.sin(g) * q, S + 0.14], {
        s: [1, 1, 0.7],
        ink: 0.55,
      });
    }
    b.lathe(
      'clay',
      '#c97a55',
      [
        [0.001, 0],
        [0.13, 0],
        [0.32, 0.26],
        [0.34, 0.42],
        [0.2, 0.62],
        [0.24, 0.72],
        [0.18, 0.72],
        [0.001, 0.5],
      ],
      { p: [-2.3, -5.3, S - 0.02], r: [0.25, 0, 0.5], seg: 22, steps: 18 },
    );
    for (const k of [0.3, 0.42])
      b.add(ring(0.335, 0.018), 'clay', '#f0c49a', {
        p: [-2.3 - k * 0.47, -5.3 + k * 0.86, S + 0.08],
        r: [PI / 2 + 0.25, 0.5, 0],
        ink: 0.3,
      });
  });
  on(b, 3, () => {
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 6 - (j % 2); i++)
        b.box('brick', BRICK[(i + j) % 3], [0.44, 0.22, 0.14], [-6.6 + i * 0.47 + (j % 2) * 0.23, -6.4 + j * 0.25, S + 0.03], {
          ink: 0.5,
          round: 0.2,
        });
  });
}
