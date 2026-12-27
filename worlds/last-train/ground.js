// The block itself: street, earth and what is hidden in it. All of it stands still.
import {
  PI,
  INK,
  at,
  within,
  on,
  box,
  lerp,
  smooth,
  noise,
  blend,
  tint,
  room,
  strata,
  mouth,
  boulders,
  roots,
  shards,
  WOOD,
  crate,
  lamp,
  ring,
} from '../../engine/kit.js';
import { S, H, CY, CZ, R, STAIRS } from './layout.js';
import { lawn, rise } from './garden.js';
import { drawStation, drawRelics } from './underground.js';

const tube = (p) => Math.max(Math.hypot(p[1] - CY, p[2] - CZ) - R, CY - 1.35 - p[1]),
  nook = room(S, 1, -5.6, [1.75, -4.55, 1.3]),
  cellar = room(S, 2, -4.75, [-2.3, -3.6, 1.35], [-0.35, -3.75, 1.2]),
  store = room(S, 1, -3.42, [5.0, -2.55, 1.2]),
  drain = (p) => Math.max(Math.hypot(p[0] + 3.0, p[1] + 5.75) - 0.95, -S + 0.0 - p[2] - 0.4, p[2] + S - 1.7),
  well = box(
    (STAIRS.x0 + STAIRS.x1) / 2,
    -STAIRS.deep / 2 + 0.2,
    STAIRS.z,
    (STAIRS.x1 - STAIRS.x0) / 2,
    STAIRS.deep / 2 + 0.2,
    STAIRS.w,
    0.05,
  );
export const PODS = [
  [-3.35, -2.4],
  [-1.35, -2.4],
  [-3.35, -4.3],
  [-1.35, -4.3],
]; // side 3: middle of each sleeping berth
const pods = PODS.map(([s, y]) => box(-(S - 0.6), y, s, 1.0, 0.62, 0.8, 0.22)),
  STONE = ['#c9b3a8', '#ab9290', '#ddcabd'],
  BRICK = ['#d98a74', '#c4755f', '#e39a84'];

export function drawEarth(b, fine) {
  const g = strata({
    H,
    half: S,
    r: 0.4,
    top: rise,
    d: 0.172 * fine,
    rough: 0.22,
    layers: [
      ['#6d5262', '#5a4456', 0.1],
      ['#b08a7c', '#987469', 0.3],
      ['#a48ba6', '#8d7592', 0.66],
      ['#73679c', '#62578a'],
    ],
    holes: [tube, nook, store, cellar, drain, well, ...pods],
  });
  b.add(g.geo, 'earth', '#fff', {
    paint: (x, y, z) => {
      g.paint(x, y, z);
      const p = [x, y, z];
      if (well(p) < 0.05) return blend('#a79dbd', '#4f4872', smooth(-0.05, -1.0, y));
      if (y > -0.35)
        return lawn(x, z)
          ? blend('#4b8060', '#649b62', noise(x * 1.6 + 9, z * 1.6 + 9))
          : blend('#767a9c', '#686c8e', noise(x * 2 + 9, z * 2 + 9));
      if (tube(p) < 0.05)
        return y < CY - 1.25
          ? blend('#6a6684', '#5a5674', noise(x * 2 + 9, z * 3 + 9))
          : blend('#efe6d6', '#e0d4c0', noise(x * 3 + 9, y * 3 + 9));
      if (pods.some((h) => h(p) < 0.05)) return blend('#f1dcc0', '#dcc2a4', noise(y * 4 + 9, z * 4 + 9));
      return tint('#fff', 0);
    },
  });
}
export function drawBuried(b) {
  for (let f = 0; f < 4; f++) {
    boulders(b, f, {
      half: S,
      n: 34,
      c: ['#c2a89c', '#a994a8', '#8e7fa2'],
      avoid: (s, v, q) =>
        (f === 0 && Math.abs(v - CY) < R + q + 0.15) ||
        (f === 1 &&
          (Math.hypot(s + CZ, v - CY) < R + q + 0.1 ||
            Math.hypot(s - 1.75, v + 4.55) < 1.7 + q ||
            Math.hypot(s - 5, v + 2.5) < 1.5 + q ||
            Math.hypot(s - 4.6, v + 5.9) < 1.2 + q ||
            Math.hypot(s + 2.4, v + 5) < 0.8 + q)) ||
        (f === 2 && ((Math.abs(s + 1.3) < 2.7 + q && Math.abs(v + 3.7) < 1.6 + q) || Math.hypot(s - 3, v + 5.75) < 1.35 + q)) ||
        (f === 3 && (Math.hypot(s - CZ, v - CY) < R + q + 0.1 || (s < -0.2 && v > -5.3))),
      y: [-1.2, -7.2],
      seed: 7,
    });
    roots(
      b,
      f,
      f === 3
        ? [
            [1.2, -0.85, 1.1],
            [0.4, -0.85, 0.7],
            [-5.9, -0.7, 1.7],
            [-4.9, -0.7, 1.0],
            [-6.7, -0.7, 0.9],
          ]
        : [
            [-2.2, -0.85, 0.9],
            [3.7, -0.85, 1.0],
            [0.9, -0.85, 0.6],
            [5.6, -0.7, 1.6],
            [6.5, -0.7, 1.0],
            [-5.8, -0.7, 0.9],
          ],
      '#8a6a5a',
      S,
    );
  }
  shards(b, { H, half: S, c: ['#5d5390', '#7468a6', '#9184c0'], n: 56, seed: 5, long: [0.4, 2.0] });
  mouth(b, 1, nook, [1.75, -4.5], -5.6, { half: S, n: 28, c: STONE, seed: 6 });
  mouth(b, 1, store, [5.0, -2.5], -3.42, { half: S, n: 26, c: STONE, seed: 9 });
  drawRelics(b);
  mouth(b, 2, cellar, [-1.4, -3.65], -4.75, { half: S, n: 38, c: STONE, seed: 8 });
}

// ---- the tunnel, seen from the side and from both ends
export function drawTunnel(b) {
  on(b, 0, () => {
    for (let i = 0; i < 33; i++)
      for (let j = 0; j < 5; j++) {
        const a = 0.15 + j * 0.3;
        b.box(
          'tile',
          j === 1 ? '#e4604f' : ['#fbf5ea', '#f1e8d8'][(i + j) % 2],
          [0.42, 0.5, 0.03],
          [-7.12 + i * 0.445, CY + Math.sin(a) * (R - 0.04), CZ - Math.cos(a) * (R - 0.04)],
          { r: [-a, 0, 0], ink: 0.18, round: 0.2 },
        );
      }
    for (let i = 0; i < 8; i++) b.box('glow', '#fff6d2', [0.8, 0.05, 0.14], [-6.3 + i * 1.8, CY + R - 0.12, CZ - 0.1], { ink: 0.4 });
    for (const z of [CZ - 0.42, CZ + 0.62]) b.box('rail', '#a9a6c4', [14.7, 0.09, 0.09], [0, CY - 1.22, z], { ink: 0.5 });
    for (let i = 0; i < 33; i++) b.box('wood', '#6b5a6a', [0.18, 0.08, 1.6], [-7.12 + i * 0.445, CY - 1.31, CZ + 0.1], { ink: 0.4 });
    for (let i = 0; i < 37; i++) {
      b.box('brick', BRICK[i % 3], [0.37, 0.2, 0.16], [-7.15 + i * 0.4, CY + 1.68, S + 0.09], { ink: 0.6, round: 0.2 });
      b.box('stone', ['#a994a8', '#c2b0bd', '#9684a0'][i % 3], [0.37, 0.18, 0.2], [-7.15 + i * 0.4, CY - 1.45, S + 0.06], {
        ink: 0.6,
        round: 0.25,
      });
    }
    for (const [x, c, d] of [
      [-6.0, '#a9d8e6', '#3f6fa8'],
      [-3.4, '#ffd98a', '#e4604f'],
      [-0.6, '#f7b3c4', '#6b4a7a'],
      [2.3, '#bfe3b4', '#3f9d8c'],
      [5.2, '#ffd98a', '#6b4a7a'],
    ]) {
      b.box('poster', '#fff6ea', [0.72, 0.92, 0.04], [x, CY + 0.3, CZ - R + 0.13], { ink: 0.6 });
      b.box('poster', c, [0.62, 0.82, 0.05], [x, CY + 0.3, CZ - R + 0.135], { ink: 0 });
      b.ball('poster', d, 0.19, [x, CY + 0.4, CZ - R + 0.16], { s: [1, 1, 0.15], ink: 0 });
      b.box('poster', d, [0.42, 0.05, 0.02], [x, CY + 0.05, CZ - R + 0.17], { ink: 0 });
    }
  });
  drawStation(b);
  for (const [side, x] of [
    [1, S + 0.1],
    [3, -S - 0.1],
  ])
    for (let i = 0; i < 26; i++) {
      const a = -0.55 + (i / 25) * 3.0,
        y = CY + Math.sin(a) * (R + 0.14),
        z = CZ - Math.cos(a) * (R + 0.14);
      if (z > S + 0.05 || y < CY - 1.35) continue;
      b.box('brick', BRICK[(i + side) % 3], [0.16, 0.24, 0.27], [x, y, z], { r: [-a, 0, 0], ink: 0.6, round: 0.2 });
    }
}

// ---- inside the earth
export function drawRooms(b) {
  on(b, 1, () => {
    // where the radio plays
    const y = -5.55;
    b.box('wood', '#a06a48', [0.95, 0.07, 0.5], [2.25, y + 0.5, S - 1.1], { ink: 0.6 });
    for (const x of [1.85, 2.65]) b.limb('wood', '#8f5c40', [x, y, S - 1.1], [x, y + 0.5, S - 1.1], 0.04);
    b.box('radio', '#e4604f', [0.42, 0.27, 0.18], [2.15, y + 0.68, S - 1.1], { round: 0.25 });
    b.cyl('metal', '#fff0cf', 0.08, 0.08, 0.03, [2.05, y + 0.68, S - 1.0], { r: [PI / 2, 0, 0], ink: 0.4 });
    b.limb('metal', '#c9c8da', [2.32, y + 0.8, S - 1.1], [2.5, y + 1.2, S - 1.1], 0.01, 0.01, { ink: 0.3 });
    b.cyl('cup', '#ffffff', 0.06, 0.05, 0.11, [2.52, y + 0.6, S - 1.05], { ink: 0.5 });
    lamp(b, [1.75, y + 1.75, S - 0.8], '#fff0b8', 1.4, 1.2);
    b.limb('string', INK, [1.75, y + 1.9, S - 0.8], [1.75, y + 2.3, S - 0.8], 0.012, 0.012, { ink: 0 });
    b.box('poster', '#ffd98a', [0.5, 0.62, 0.03], [1.2, y + 1.3, S - 2.0], { ink: 0.5 });
    crate(b, at(0.95, y, S - 1.0, 0.3), 1.1);
    b.cyl('rug', '#5b8fd0', 0.6, 0.6, 0.03, [1.5, y + 0.02, S - 0.75], { s: [1, 1, 0.65], ink: 0.5 });
    for (const [pts, c, w] of [
      [
        [
          [-1.6, -0.9],
          [-1.6, -2.2],
          [-0.4, -2.2],
          [-0.4, -3.4],
        ],
        '#a9a6c4',
        0.13,
      ],
      [
        [
          [-0.9, -0.9],
          [-0.9, -1.6],
          [3.9, -1.6],
          [3.9, -3.2],
          [4.7, -3.2],
        ],
        '#c98f6a',
        0.09,
      ],
    ])
      for (let i = 0; i + 1 < pts.length; i++) {
        b.limb('pipe', c, [...pts[i], S + 0.16], [...pts[i + 1], S + 0.16], w, w, { ink: 0.8 });
        b.ball('pipe', c, w * 1.35, [...pts[i + 1], S + 0.16], { ink: 0.7 });
      }
    b.add(ring(0.19, 0.035), 'valve', '#e4604f', { p: [-1.05, -2.2, S + 0.36] });
    for (let i = 0; i < 3; i++)
      b.limb(
        'valve',
        '#e4604f',
        [-1.05 + Math.cos(i * 1.047) * 0.18, -2.2 + Math.sin(i * 1.047) * 0.18, S + 0.36],
        [-1.05 - Math.cos(i * 1.047) * 0.18, -2.2 - Math.sin(i * 1.047) * 0.18, S + 0.36],
        0.02,
        0.02,
        { ink: 0.4 },
      );
    for (const [x, y2, a] of [
      [3.9, -6.6, 0.3],
      [4.25, -6.45, 1.2],
    ]) {
      b.limb('bone', '#f4ead2', [x, y2, S + 0.04], [x + Math.cos(a) * 0.5, y2 + Math.sin(a) * 0.5, S + 0.06], 0.05, 0.05);
      for (const e of [0, 0.5])
        for (const s of [-1, 1])
          b.ball(
            'bone',
            '#f4ead2',
            0.07,
            [x + Math.cos(a) * e - Math.sin(a) * s * 0.05, y2 + Math.sin(a) * e + Math.cos(a) * s * 0.05, S + 0.05],
            { ink: 0.6 },
          );
    }
  });
  on(b, 2, () => {
    // the cellar: noodles hung up to dry, jars, a table with flour
    const y = -4.7;
    for (const [x0, x1, v] of [
      [-3.3, -1.8, 1.72],
      [-1.2, 0.35, 1.5],
    ]) {
      for (const x of [x0, x1]) b.limb('wood', '#8f5c40', [x, y, S - 1.35], [x, y + v, S - 1.35], 0.04);
      b.limb('wood', '#a06a48', [x0 - 0.1, y + v, S - 1.35], [x1 + 0.1, y + v, S - 1.35], 0.035);
      for (let i = 0; i < 9; i++) {
        const x = lerp(x0 + 0.12, x1 - 0.12, i / 8);
        b.limb(
          'noodle',
          i % 2 ? '#ffe9b8' : '#f5d793',
          [x, y + v - 0.02, S - 1.33],
          [x, y + v - 0.78 - (i % 3) * 0.07, S - 1.31],
          0.055,
          0.045,
          { ink: 0.5 },
        );
      }
    }
    b.box('wood', '#c98f5a', [1.35, 0.1, 0.62], [-0.55, y + 0.56, S - 0.72], { ink: 0.7 });
    for (const x of [-1.1, 0.0]) b.limb('wood', '#8f5c40', [x, y, S - 0.72], [x, y + 0.55, S - 0.72], 0.05);
    b.ball('dough', '#fff3dc', 0.2, [-0.75, y + 0.68, S - 0.68], { s: [1.25, 0.6, 1] });
    b.limb('wood', '#a06a48', [-0.35, y + 0.66, S - 0.85], [0.0, y + 0.66, S - 0.6], 0.05, 0.05);
    for (const [x, c, k] of [
      [-3.15, '#b98a72', 1],
      [-2.62, '#8f9ab8', 1.15],
      [-2.1, '#c98f6a', 0.9],
    ]) {
      b.lathe(
        'jar',
        c,
        [
          [0.001, 0],
          [0.17, 0],
          [0.24, 0.2],
          [0.2, 0.42],
          [0.13, 0.48],
          [0.15, 0.54],
          [0.001, 0.55],
        ],
        { p: [x, y, S - 0.7], s: [k, k, k], seg: 18, steps: 14 },
      );
      b.box('paper', '#fff6ea', [0.16 * k, 0.17 * k, 0.02], [x, y + 0.24 * k, S - 0.7 + 0.23 * k], { ink: 0.3 });
    }
    for (let i = 0; i < 6; i++)
      b.ball('onion', i % 2 ? '#e8b48a' : '#f3d0ae', 0.085, [0.55 + (i % 2) * 0.09, y + 1.55 - i * 0.13, S - 0.9], { ink: 0.6 });
    b.limb('string', INK, [0.6, y + 2.0, S - 0.9], [0.6, y + 1.5, S - 0.9], 0.01, 0.01, { ink: 0 });
    lamp(b, [-1.5, y + 1.95, S - 0.75], '#fff0b8', 1.4, 1.3);
    for (const x of [-3.75]) crate(b, at(x + 0.3, y, S - 1.55, 0.2), 1.2);
    // the drain, and the water that leaves it
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * 6.283;
      b.box('brick', BRICK[i % 3], [0.26, 0.24, 0.2], [3.0 + Math.cos(a) * 1.05, -5.75 + Math.sin(a) * 1.05, S + 0.06], {
        r: [0, 0, a],
        ink: 0.6,
        round: 0.2,
      });
    }
    b.cyl('glow', '#7fd0e6', 0.86, 0.86, 1.5, [3.0, -6.42, S - 0.85], { r: [PI / 2, 0, 0], s: [1, 1, 0.32], shine: 0.35, ink: 0 });
    for (let i = 0; i < 6; i++) {
      const x = 2.55 + i * 0.18;
      b.tube(
        'glow',
        ['#8fdcec', '#d5f5fc', '#6cc6de'][i % 3],
        [
          [x, -6.22, S - 0.1],
          [x, -6.27, S + 0.2],
          [x, -6.7, S + 0.36],
          [x, -7.5 - (i % 3) * 0.3, S + 0.38],
        ],
        0.12,
        0.05,
        { ink: 0.45, shine: 0.45 },
      );
    }
    for (let i = 0; i < 4; i++)
      b.limb(
        'metal',
        '#6a6e92',
        [2.55 + i * 0.3, -5.0 + Math.abs(i - 1.5) * -0.12, S + 0.02],
        [2.55 + i * 0.3, -5.45, S + 0.02],
        0.028,
        0.028,
        { ink: 0.5 },
      );
    b.tube(
      'pipe',
      '#a9a6c4',
      [
        [1.6, -0.9, S + 0.15],
        [1.6, -2.6, S + 0.16],
        [2.4, -3.1, S + 0.16],
        [3.0, -3.6, S + 0.16],
        [3.0, -4.7, S + 0.14],
      ],
      0.13,
      0.13,
    );
  });
  on(b, 3, () => {
    // berths for those who missed the train
    PODS.forEach(([s, y], i) => {
      for (const [w, h, x, v] of [
        [1.78, 0.1, 0, 0.66],
        [1.78, 0.1, 0, -0.66],
        [0.1, 1.42, 0.84, 0],
        [0.1, 1.42, -0.84, 0],
      ])
        b.box('wood', '#f3e4cd', [w, h, 0.16], [s + x, y + v, S + 0.04], { ink: 0.7 });
      b.box('cloth', '#ffffff', [1.42, 0.16, 0.95], [s, y - 0.5, S - 0.6], { round: 0.45, ink: 0.6 });
      b.box('glow', '#ffe3a0', [0.3, 0.2, 0.05], [s + 0.45, y + 0.3, S - 1.48], { ink: 0.5 });
      b.halo('#ffc76a', 0.8, [s + 0.45, y + 0.28, S - 1.2]);
      if (i !== 1) {
        for (const e of [-1, 1])
          for (let j = 0; j < 3; j++)
            b.limb(
              'cloth',
              ['#6f8fe0', '#7f9dea'][j % 2],
              [s + e * (0.74 - j * 0.09), y + 0.56, S - 0.08],
              [s + e * (0.74 - j * 0.09), y - 0.5, S - 0.06],
              0.05,
              0.06,
              { ink: 0.5 },
            );
      }
      b.box('sign', '#3f9d8c', [0.24, 0.16, 0.04], [s - 0.62, y + 0.86, S + 0.09], { ink: 0.5 });
    });
    {
      const [s, y] = PODS[1];
      b.box('bag', '#c98f5a', [0.42, 0.32, 0.2], [s + 0.32, y - 0.27, S - 0.35], { round: 0.35, ink: 0.7 });
      b.tube(
        'bag',
        '#8f5c40',
        [
          [s + 0.24, y - 0.1, S - 0.35],
          [s + 0.32, y - 0.02, S - 0.35],
          [s + 0.4, y - 0.1, S - 0.35],
        ],
        0.022,
        0.022,
        { ink: 0.4 },
      );
      b.box('cloth', '#ff9fb0', [0.5, 0.1, 0.4], [s - 0.3, y - 0.37, S - 0.5], { round: 0.5, ink: 0.6 });
    }
    for (const x of [-2.5, -2.2]) b.limb('metal', '#c9c2b4', [x, -5.15, S + 0.2], [x, -1.6, S + 0.2], 0.028, 0.028, { ink: 0.6 });
    for (let i = 0; i < 11; i++)
      b.limb('metal', '#c9c2b4', [-2.5, -5.0 + i * 0.32, S + 0.2], [-2.2, -5.0 + i * 0.32, S + 0.2], 0.022, 0.022, { ink: 0.5 });
    for (let i = 0; i < 9; i++) b.box('wood', WOOD[i % 3], [0.42, 0.07, 0.42], [-4.15 + i * 0.45, -5.12, S + 0.12], { ink: 0.5 });
    for (const [x, c] of [
      [-3.7, '#dc4a40'],
      [-1.1, '#5b8fd0'],
    ])
      for (const e of [-0.06, 0.06]) b.box('sandal', c, [0.08, 0.04, 0.2], [x + e, -5.06, S + 0.18], { ink: 0.4 });
  });
}

// ---- the street
export function drawStreet(b) {
  const PAVE = ['#cbc6d8', '#bcb6cc', '#d8d3e0'],
    stone = (x, z, i) => b.box('stone', PAVE[i % 3], [0.345, 0.16, 0.345], [x, 0.06 + (i % 4) * 0.006, z], { ink: 0.3, round: 0.3 }),
    kerb = (x, z, i, along) =>
      b.box('stone', i % 2 ? '#e4dfe8' : '#d3cddc', along ? [0.38, 0.22, 0.2] : [0.2, 0.22, 0.38], [x, 0.05, z], { ink: 0.5, round: 0.3 });
  for (let i = 0; i < 23; i++)
    for (let j = 0; j < 19; j++) {
      const x = -5.08 + i * 0.37,
        z = -5.05 + j * 0.37;
      if (x < 0.85 && x > -4.05 && z < -0.55 && z > -3.9) continue;
      stone(x, z, i * 7 + j * 5);
    }
  for (let i = 0; i < 22; i++) kerb(-5.1 + i * 0.385, 2.0, i, true);
  for (let i = 0; i < 19; i++) kerb(3.42, -5.05 + i * 0.39, i, false);
  // the corner with the way down
  const { x0, x1, z: cz, w } = STAIRS;
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 4; j++) {
      const x = -5.08 + i * 0.37,
        z = 4.05 + j * 0.37;
      if (x > x0 - 0.12 && x < x1 + 0.1 && Math.abs(z - cz) < w + 0.13) continue;
      stone(x, z, i * 5 + j * 3);
    }
  for (let i = 0; i < 9; i++) kerb(-5.1 + i * 0.385, 3.82, i, true);
  for (let i = 0; i < 4; i++) kerb(-1.72, 3.98 + i * 0.39, i, false);
  for (let i = 0; i < 8; i++) {
    const u = i / 7;
    const x = lerp(x1 - 0.12, x0 + 0.15, u),
      y = lerp(0.02, -1.0, u);
    b.box('stone', '#e6dde2', [0.3, 0.2, w * 2 - 0.02], [x, y - 0.04, cz], { ink: 0.6, round: 0.15 });
    b.box('paint', '#ffcf55', [0.05, 0.02, w * 2 - 0.1], [x - 0.11, y + 0.065, cz], { ink: 0 });
  }
  b.box('glow', '#ffe6a6', [0.05, 0.86, w * 1.5], [x0 + 0.03, -0.5, cz], { ink: 0.6, round: 0.3 });
  b.halo('#ffd98a', 1.0, [x0 + 0.3, -0.4, cz]);
  for (const s of [-1, 1]) {
    b.box('stone', '#e4dfe8', [x1 - x0 + 0.2, 0.2, 0.12], [(x0 + x1) / 2 - 0.05, 0.14, cz + s * (w + 0.05)], { ink: 0.6, round: 0.3 });
    for (let i = 0; i < 6; i++) {
      const x = lerp(x0, x1 - 0.05, i / 5);
      b.limb('metal', '#3f9d8c', [x, 0.2, cz + s * (w + 0.05)], [x, 0.72, cz + s * (w + 0.05)], 0.028, 0.028, { ink: 0.6 });
    }
    b.limb('metal', '#3f9d8c', [x0, 0.74, cz + s * (w + 0.05)], [x1 - 0.05, 0.74, cz + s * (w + 0.05)], 0.036, 0.036, { ink: 0.6 });
  }
  b.limb('metal', '#3f9d8c', [x0 - 0.02, 0.74, cz - w - 0.05], [x0 - 0.02, 0.74, cz + w + 0.05], 0.036, 0.036, { ink: 0.6 });
  b.box('stone', '#e4dfe8', [0.12, 0.2, w * 2 + 0.2], [x0 - 0.06, 0.14, cz], { ink: 0.6, round: 0.3 });
  {
    const x = x1 + 0.12,
      z = cz - w - 0.12;
    b.limb('metal', '#5a5d80', [x, 0.1, z], [x, 1.75, z], 0.045, 0.04);
    within(b, at(x, 2.0, z, PI / 4), () => {
      b.cyl('sign', '#3f9d8c', 0.34, 0.34, 0.1, [0, 0, 0], { r: [PI / 2, 0, 0] });
      b.cyl('glow', '#fff6e2', 0.26, 0.26, 0.12, [0, 0, 0], { r: [PI / 2, 0, 0], ink: 0, shine: 0.9 });
      for (const e of [-1, 1]) {
        b.box('sign', '#3f9d8c', [0.3, 0.24, 0.05], [0, 0.03, e * 0.06], { ink: 0, round: 0.4 });
        for (const s of [-0.07, 0.07]) {
          b.box('glow', '#fff6e2', [0.095, 0.095, 0.02], [s, 0.065, e * 0.085], { ink: 0 });
          b.ball('glow', '#ffd45e', 0.022, [s * 1.2, -0.045, e * 0.085], { ink: 0 });
          b.limb('sign', '#3f9d8c', [s, -0.1, e * 0.065], [s * 1.7, -0.17, e * 0.065], 0.016, 0.016, { ink: 0 });
        }
      }
    });
    b.halo('#d9fff4', 1.0, [x, 2.0, z]);
  }
  for (let i = 0; i < 5; i++) b.box('paint', '#f4f2fa', [0.36, 0.03, 1.35], [-2.95 + i * 0.62, 0.02, 2.95], { ink: 0, round: 0.1 });
  for (let i = 0; i < 5; i++) b.box('paint', '#ffd98a', [0.1, 0.03, 0.8], [4.45, 0.02, -4.6 + i * 1.35], { ink: 0 });
  for (let i = 0; i < 3; i++) b.box('paint', '#ffd98a', [0.8, 0.03, 0.1], [0.6 + i * 1.35, 0.02, 4.6], { ink: 0 });
  b.cyl('metal', '#565a7c', 0.34, 0.34, 0.03, [2.3, 0.02, 3.5], { ink: 0.6 });
  for (let i = 0; i < 4; i++) b.box('metal', '#6a6e92', [0.42, 0.01, 0.04], [2.3, 0.04, 3.38 + i * 0.08], { ink: 0 });
  // lamp post on the corner, pole with wires
  {
    const [x, z] = [5.75, -3.3];
    b.limb('metal', '#5a5d80', [x, 0, z], [x, 2.75, z], 0.07, 0.05);
    b.cyl('metal', '#5a5d80', 0.14, 0.09, 0.25, [x, 0.15, z]);
    b.tube(
      'metal',
      '#5a5d80',
      [
        [x, 2.7, z],
        [x + 0.12, 3.05, z + 0.12],
        [x + 0.45, 3.1, z + 0.45],
        [x + 0.62, 2.95, z + 0.62],
      ],
      0.045,
      0.035,
    );
    b.lathe(
      'metal',
      '#5a5d80',
      [
        [0.001, 0.02],
        [0.24, 0],
        [0.06, 0.16],
        [0.001, 0.16],
      ],
      { p: [x + 0.64, 2.8, z + 0.64], steps: 0, seg: 18 },
    );
    b.ball('glow', '#fff0b8', 0.14, [x + 0.64, 2.78, z + 0.64], { ink: 0.5 });
    b.halo('#ffd45e', 1.7, [x + 0.64, 2.7, z + 0.64]);
  }
  {
    const [x, z, h] = [-4.95, 2.45, 5.1];
    b.limb('wood', '#7d6a72', [x, 0, z], [x, h, z], 0.1, 0.075);
    for (const y of [h - 0.35, h - 0.75]) {
      b.box('wood', '#6b5a62', [1.1, 0.08, 0.09], [x, y, z], { r: [0, PI / 4, 0], ink: 0.6 });
      for (const s of [-1, 1]) b.cyl('cap', '#e4e1ea', 0.04, 0.05, 0.1, [x + s * 0.33, y + 0.09, z - s * 0.33], { ink: 0.4 });
    }
    for (const [s, d] of [
      [-0.33, 0.35],
      [0.33, 0.35],
      [-0.33, 0.75],
      [0.33, 0.75],
    ]) {
      const p = [-3.95 + s * 0.12, 4.78 - d * 0.45, -1.1 - s * 0.7],
        q = [x + s, h - d + 0.14, z - s];
      b.tube('wire', INK, [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.35, (p[2] + q[2]) / 2], q], 0.011, 0.011, { ink: 0, steps: 16 });
    }
    b.box('sign', '#f4f2fa', [0.3, 0.42, 0.04], [x + 0.09, 1.7, z + 0.09], { r: [0, PI / 4, 0], ink: 0.5 });
    b.ball('paint', '#4a4666', 0.07, [x + 0.11, 1.74, z + 0.12], { ink: 0 });
  }
  within(b, at(4.45, 0.02, -2.4, 0.05, 0.95), () => {
    for (const z of [-0.62, 0.62]) {
      b.add(ring(0.2, 0.08), 'tyre', '#474a6a', { p: [0, 0.27, z], r: [0, PI / 2, 0], ink: 0.6 });
      b.ball('metal', '#d3d0de', 0.1, [0, 0.27, z], { s: [0.9, 1, 1], ink: 0.3 });
    }
    b.box('body', '#f5b94e', [0.36, 0.3, 0.75], [0, 0.55, -0.35], { round: 0.5 });
    b.box('body', '#f5b94e', [0.32, 0.1, 0.7], [0, 0.32, 0.12], { round: 0.4 });
    b.box('body', '#f5b94e', [0.4, 0.75, 0.12], [0, 0.62, 0.5], { r: [-0.22, 0, 0], round: 0.5 });
    b.box('seat', '#6b4436', [0.3, 0.1, 0.62], [0, 0.75, -0.28], { round: 0.5 });
    b.limb('metal', '#8f92b0', [0, 0.95, 0.44], [0, 1.1, 0.4], 0.035);
    b.limb('metal', '#6b4436', [-0.28, 1.12, 0.36], [0.28, 1.12, 0.36], 0.032);
    b.ball('glow', '#fff6c8', 0.09, [0, 0.95, 0.56], { ink: 0.6 });
    b.box('box', '#e4604f', [0.46, 0.44, 0.44], [0, 1.0, -0.6], { round: 0.2 });
    b.box('box', '#fff6ea', [0.47, 0.1, 0.45], [0, 1.02, -0.6], { ink: 0 });
  });
}
