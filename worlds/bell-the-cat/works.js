// The mice have been cutting this cheese for years. Now the cat sleeps on the floor of the quarry, and they have built a crane to hang a bell on her.
import { THREE, PI, at, within, rng, lerp, noise, smooth, box, cone, sphere, smax, smin, mesh, ring } from '../../engine/kit.js';
import { ground, toCat } from './layout.js';
import { C } from './style.js';

export const G = (x, z) => ground(...toCat(x, z));
const Y0 = 0.1,
  W = ['#b07a4c', '#9c6840', '#c08a5a', '#8a5a38'],
  LIGHT = '#d9ab78',
  ROPE = '#e6d2a8';
// what is left standing: x from, to, z from, to, height
const LEFT = [
  [-8, -3.6, -8, -3.6, 2.95],
  [-8, -5.35, -8, -5.15, 3.85],
  [-8, -5.75, -3.7, -0.5, 2.2],
  [-8, -5.75, -0.6, 1.7, 1.55],
  [-8, -4.45, 1.6, 6.3, 0.95],
  [-8, -5.6, 6.2, 7.25, 0.45],
  [-3.7, -1.1, -8, -5.95, 2.5],
  [-1.2, 1.5, -8, -6.45, 1.7],
  [1.4, 3.7, -8, -6.75, 0.9],
];
export const CRANE = [-6.1, 1.02, 3.95],
  NECK = [0.45, 0.92],
  AIM = Math.atan2(-(NECK[1] - CRANE[2]), NECK[0] - CRANE[0]),
  REACH = Math.hypot(NECK[0] - CRANE[0], NECK[1] - CRANE[2]),
  TIP = 6.25,
  CAVE = -4.62;
export const PIT = [
  [7.2, -0.2, -7.0, 1.6, 1.15, 1.6, 0.12],
  [7.95, -1.45, -7.75, 1.15, 1.35, 1.15, 0.12],
]; // two steps down at the corner, in the block itself
const LIT = [
  [-4.62, 2.42, -3.6, 0],
  [-3.6, 2.1, -4.75, 1],
  [-5.35, 3.45, -6.5, 1],
  [-5.75, 1.35, -1.35, 1],
  [-2.3, 1.75, -5.95, 0],
]; // windows: x, y, z, 0 looks along +z, 1 along +x

export function drawQuarry(b, fine = 1) {
  const r = rng(31),
    parts = LEFT.map(([x0, x1, z0, z1, h]) =>
      box((x0 + x1) / 2, h / 2 - 0.4 + Y0, (z0 + z1) / 2, (x1 - x0) / 2, h / 2 + 0.4, (z1 - z0) / 2, 0.13),
    );
  const stairs = (x, z, h0, h1) => {
    const n = Math.ceil((h0 - h1) / 0.2);
    for (let i = 1; i < n; i++) {
      const h = lerp(h0, h1, i / n);
      parts.push(box(x, h / 2 + Y0 - 0.2, z + (i - 0.5) * 0.19, 0.36, h / 2 + 0.2, 0.12, 0.03));
    }
  };
  stairs(-6.9, -3.68, 2.95, 2.2);
  stairs(-7.0, -0.52, 2.2, 1.55);
  stairs(-7.1, 1.68, 1.55, 0.95);
  stairs(-6.7, 6.3, 0.95, 0.45);
  stairs(-6.4, 7.2, 0.45, 0.0);
  stairs(-6.6, -5.17, 3.85, 2.95);
  const holes = [
    cone([CAVE, 0.72, -3.0], [CAVE, 0.72, -6.0], 0.66, 0.6),
    box(CAVE, 0.42, -4.4, 0.66, 0.4, 1.4, 0.06),
    ...LIT.map(([x, y, z, f]) =>
      f ? cone([x + 0.2, y, z], [x - 0.6, y, z], 0.34, 0.31) : cone([x, y, z + 0.2], [x, y, z - 0.6], 0.34, 0.31),
    ),
  ];
  for (let i = 0, n = 0; i < 900 && n < 64; i++) {
    const [x0, x1, z0, z1, h] = LEFT[Math.floor(r() * LEFT.length)],
      q = 0.09 + r() * r() * 0.36,
      f = Math.floor(r() * 5),
      u = r(),
      v = r(),
      p =
        f === 0
          ? [lerp(x0, x1, u), Y0 + h * v, z1 + q * 0.25]
          : f === 1
            ? [x1 + q * 0.25, Y0 + h * v, lerp(z0, z1, u)]
            : f === 2
              ? [lerp(x0, x1, u), Y0 + h + q * 0.3, lerp(z0, z1, v)]
              : f === 3
                ? [lerp(x0, x1, u), Y0 + h * v, z0 - q * 0.25]
                : [x0 - q * 0.25, Y0 + h * v, lerp(z0, z1, u)];
    if (
      LIT.some(([a, c, d]) => Math.hypot(p[0] - a, p[1] - c, p[2] - d) < q + 0.55) ||
      (Math.abs(p[0] - CAVE) < q + 1.0 && p[1] < 1.9 && p[2] > -5) ||
      (f === 2 && Math.hypot(p[0] - CRANE[0], p[2] - CRANE[2]) < 2.4)
    )
      continue;
    n++;
    holes.push(sphere(...p, q));
  }
  for (const [u, y, q] of [
    [-7.0, 2.2, 0.34],
    [-6.0, 1.1, 0.5],
    [-4.6, 2.0, 0.42],
    [-3.2, 1.2, 0.3],
    [-1.9, 1.7, 0.36],
    [-0.4, 0.9, 0.34],
    [-5.2, 3.1, 0.16],
    [-2.6, 0.6, 0.16],
    [0.7, 1.1, 0.15],
  ])
    holes.push(sphere(u, y, -8 - q * 0.2, q));
  for (const [w, y, q] of [
    [-7.1, 1.2, 0.46],
    [-5.9, 2.5, 0.38],
    [-4.4, 1.3, 0.34],
    [-2.9, 1.2, 0.46],
    [-1.6, 0.8, 0.26],
    [0.5, 0.9, 0.34],
    [-6.6, 3.2, 0.18],
    [-3.7, 2.3, 0.15],
    [3.4, 0.5, 0.24],
  ])
    holes.push(sphere(-8 - q * 0.2, y, w, q));
  const solid = (l) => (p) => {
      let d = 9;
      for (const k of l) d = smin(d, k(p), 0.07);
      return (
        d +
        (noise(p[0] * 0.9 + p[2] * 0.7 + 50, p[1] * 1.1 + 50) - 0.5) * 0.09 +
        (noise(p[0] * 2.7 + p[2] * 2.1 + 70, p[1] * 3 + 70) - 0.5) * 0.035
      );
    },
    carve = (f, l) => (p) => {
      let d = f(p);
      for (const h of l) d = smax(d, -h(p), 0.09);
      return d;
    },
    some = (l, c, q) => l.filter((h) => h(c) < q + 0.35);
  const g = mesh(carve(solid(parts), holes), [-8.25, -0.5, -8.25], [4.0, 5.0, 8.6], 0.125 * fine, (c, q) =>
    carve(solid(some(parts, c, q)), some(holes, c, q)),
  );
  const K = Object.fromEntries(
      [
        ['top', '#ffe08c'],
        ['cut', '#ffd05c'],
        ['cut2', '#f6b63e'],
        ['deep', '#c97a3c'],
        ['rind', '#e59a3a'],
      ].map(([k, v]) => [k, new THREE.Color(v)]),
    ),
    c = new THREE.Color();
  b.add(g, 'cheese', '#fff', {
    ink: 0.9,
    paint: (x, y, z) => {
      let top = 0;
      for (const [x0, x1, z0, z1, h] of LEFT) if (x > x0 - 0.1 && x < x1 + 0.1 && z > z0 - 0.1 && z < z1 + 0.1) top = Math.max(top, h + Y0);
      let hole = 9;
      for (const h of holes) hole = Math.min(hole, h([x, y, z]));
      const line = Math.abs((((y + noise(x * 0.6 + 9, z * 0.6 + 9) * 0.12) / 0.31) % 1) - 0.5) < 0.09 ? 0.45 : 0;
      return c
        .copy(K.cut)
        .lerp(K.cut2, smooth(0.35, 0.8, noise(x * 0.8 + z * 0.7 + 30, y * 1.4 + 30)) * 0.8 + line * smooth(top - 0.1, top - 0.25, y))
        .lerp(K.top, smooth(top - 0.16, top - 0.03, y))
        .lerp(K.rind, Math.max(smooth(-7.8, -7.98, x), smooth(-7.8, -7.98, z)) * 0.8)
        .lerp(K.deep, smooth(0.05, -0.06, hole) * 0.0 + (hole < 0.07 && Math.hypot(x, z) > 0 ? 0.42 : 0));
    },
  });
}
const cube = (b, x, y, z, q, ry, k = 0, s = [1, 1, 1]) => {
  b.box('cheese', ['#ffd05c', '#ffdb7d', '#f9bf48'][k % 3], [q * s[0], q * s[1], q * s[2]], [x, y + (q * s[1]) / 2, z], {
    r: [0, ry, 0],
    round: 0.1,
    ink: 0.7,
  });
  const r = rng(Math.round(x * 50 + z * 9 + 200));
  for (let i = 0; i < 3; i++) {
    const u = (r() - 0.5) * 0.55 * q,
      v = (r() * 0.6 + 0.2) * q * s[1],
      f = i % 2 ? [u, v, (q * s[2]) / 2] : [(q * s[0]) / 2, v, u];
    within(b, at(x, y, z, ry), () =>
      b.ball('cheese', '#e08f38', (0.05 + r() * 0.05) * (q / 0.6), f, { s: i % 2 ? [1, 1, 0.2] : [0.2, 1, 1], ink: 0.3 }),
    );
  }
};
const beam = (b, p, q, w, i = 0, o = {}) => {
  const A = new THREE.Vector3(...p),
    B = new THREE.Vector3(...q),
    d = B.clone().sub(A),
    l = d.length();
  b.box('wood', W[i % 4], [w, l, w], A.clone().add(B).multiplyScalar(0.5), {
    q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
    round: 0.12,
    ink: 0.6,
    ...o,
  });
};
const rope = (b, pts, w = 0.032) => b.tube('rope', ROPE, pts, w, w, { ink: 0.45, steps: 14 }),
  tie = (b, x, y, z, q = 0.13, r = [PI / 2, 0, 0]) => {
    for (const k of [-0.045, 0, 0.045]) b.add(ring(q, 0.026), 'rope', ROPE, { p: [x, y + k, z], r, ink: 0.3 });
  };
const lantern = (b, x, y, z) => {
  b.cyl('metal', '#4f4a5c', 0.12, 0.12, 0.05, [x, y - 0.17, z], { ink: 0.6 });
  b.cyl('glow', '#ffe6a0', 0.09, 0.09, 0.26, [x, y, z], { ink: 0.6 });
  b.lathe(
    'metal',
    '#4f4a5c',
    [
      [0.001, 0],
      [0.15, 0],
      [0.06, 0.1],
      [0.001, 0.12],
    ],
    { p: [x, y + 0.14, z], steps: 0, seg: 14 },
  );
  b.halo('#ffcf6a', 1.2, [x, y, z]);
};

// a crane as they were built for cathedrals: whoever walks in the wheel winds the rope
export const WHEEL = [-1.2, 1.62]; // its middle, seen from the foot of the crane
export function drawWheel(b) {
  const R = 1.24,
    D = 0.5;
  for (const z of [-D, D]) {
    b.add(ring(R, 0.075), 'wood', W[2], { p: [0, 0, z], ink: 0.7 });
    b.add(ring(R * 0.62, 0.035), 'wood', W[1], { p: [0, 0, z], ink: 0.5 });
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 4 + 0.2;
      beam(b, [Math.cos(a) * R, Math.sin(a) * R, z], [-Math.cos(a) * R, -Math.sin(a) * R, z], 0.085, i);
    }
  }
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * 2 * PI;
    b.box('wood', [LIGHT, '#c99966', '#e2b988'][i % 3], [0.2, 0.05, D * 2 + 0.1], [Math.cos(a) * (R + 0.05), Math.sin(a) * (R + 0.05), 0], {
      r: [0, 0, a + PI / 2],
      ink: 0.45,
    });
  }
}
export function drawCrane(b) {
  within(b, at(...CRANE, AIM), () => {
    const H = 5.85,
      [wx, wy] = WHEEL;
    for (const z of [-0.78, 0.78]) {
      beam(b, [-2.75, 0.1, z], [1.1, 0.1, z], 0.2, 1);
      beam(b, [-2.35, 0.15, z], [wx, wy + 0.08, z], 0.15, 0);
      beam(b, [-0.1, 0.15, z], [wx, wy + 0.08, z], 0.15, 2);
    }
    for (const x of [-2.5, 0.45, 0.95]) beam(b, [x, 0.12, -0.95], [x, 0.12, 0.95], 0.18, 3);
    beam(b, [0.45, 0.1, 0], [0.45, H, 0], 0.27, 0);
    for (const z of [-0.74, 0.74]) beam(b, [0.45, 0.2, z], [0.45, 2.1, z * 0.12], 0.12, 1);
    beam(b, [-0.25, 0.2, 0], [0.4, 2.0, 0], 0.13, 2);
    b.cyl('wood', W[3], 0.13, 0.13, 2.2, [wx, wy, 0], { r: [PI / 2, 0, 0] });
    b.cyl('rope', ROPE, 0.2, 0.2, 0.26, [wx, wy, 0.95], { r: [PI / 2, 0, 0] });
    for (let i = 0; i < 4; i++) b.add(ring(0.2, 0.026), 'rope', '#cdb688', { p: [wx, wy, 0.86 + i * 0.06], ink: 0.2 });
    // the arm: two beams that meet, struts between them, and a brace underneath
    const J = (u, z = 0) => [lerp(0.45, REACH, u), lerp(2.75, TIP, u), z * (1 - u * 0.75)];
    for (const z of [-0.34, 0.34]) beam(b, J(-0.05, z), J(1.02, z), 0.15, z > 0 ? 0 : 2);
    for (let i = 0; i < 11; i++) {
      const u = 0.06 + i * 0.088;
      beam(b, J(u, -0.36), J(u, 0.36), 0.08, i);
    }
    for (let i = 0; i < 5; i++) beam(b, J(0.06 + i * 0.176, i % 2 ? 0.34 : -0.34), J(0.236 + i * 0.176, i % 2 ? -0.34 : 0.34), 0.055, 3);
    beam(b, [0.5, 1.15, 0], J(0.44), 0.15, 1);
    for (const u of [0.02, 0.44]) tie(b, ...J(u), 0.24, [0.4, 0, -0.45]);
    const top = [0.45, H + 0.05, 0];
    b.cyl('metal', '#8a7f8c', 0.2, 0.2, 0.12, [0.45, H + 0.02, 0.18], { r: [PI / 2, 0, 0] });
    b.cyl('metal', '#8a7f8c', 0.19, 0.19, 0.12, J(1), { r: [PI / 2, 0, 0] });
    for (const u of [0.5, 0.98]) rope(b, [top, [lerp(top[0], J(u)[0], 0.5), lerp(top[1], J(u)[1], 0.5) - 0.05, 0], J(u)]);
    rope(b, [
      [wx + 0.15, wy + 0.15, 0.95],
      [-0.3, 3.5, 0.6],
      [0.45, H + 0.2, 0.18],
      [lerp(0.45, REACH, 0.5), lerp(H, TIP, 0.5) + 0.3, 0.1],
      [REACH, TIP + 0.2, 0],
    ]);
    rope(b, [top, [-1.0, 3.4, 0], [-2.7, 1.35, 0]]);
    tie(b, 0.45, H - 0.4, 0, 0.2);
    // cheese holds the other end down
    beam(b, [-2.65, 0.3, 0], [-2.65, 1.4, 0], 0.14, 1);
    beam(b, [0.4, 1.35, 0.0], [-3.3, 1.35, 0.0], 0.13, 2);
    for (const z of [-0.4, 0.4])
      rope(b, [
        [-3.2, 1.3, 0],
        [-3.2, 0.6, z * 0.6],
        [-3.2, -0.15, z],
      ]);
    b.box('wood', W[1], [0.95, 0.09, 1.0], [-3.2, -0.2, 0], { ink: 0.7 });
    cube(b, -3.38, -0.15, 0.2, 0.46, 0.1, 0);
    cube(b, -3.0, -0.15, -0.2, 0.44, -0.2, 1);
    cube(b, -3.2, 0.3, 0.02, 0.42, 0.5, 2);
    lantern(b, 0.45, 2.45, 0.42);
    beam(b, [0.45, 2.68, 0], [0.45, 2.68, 0.5], 0.05, 1);
  });
}
// hangs inside, from the top
export function drawClapper(b) {
  b.limb('metal', C.wood2, [0, 0, 0], [0, -1.1, 0], 0.06);
  b.ball('metal', C.wood2, 0.18, [0, -1.17, 0]);
}
export function drawBell(b) {
  // what all this is about. Its loop hangs from the hook
  b.limb('metal', '#8a7f8c', [0, 0.5, 0], [0, 0.32, 0], 0.05);
  b.tube(
    'metal',
    '#8a7f8c',
    Array.from({ length: 9 }, (_, i) => 2.2 + i * 0.575).map((q) => [0.13 * Math.cos(q), 0.2 + 0.13 * Math.sin(q), 0]),
    0.045,
  );
  b.add(ring(0.17, 0.05), 'metal', C.bell2, { p: [0, -0.06, 0] });
  b.lathe(
    'metal',
    '#d9792c',
    [
      [0.001, -1.24],
      [0.66, -1.28],
      [0.82, -1.26],
      [0.8, -1.12],
      [0.62, -0.9],
      [0.52, -0.62],
      [0.45, -0.38],
      [0.28, -0.2],
      [0.001, -0.15],
    ],
    { seg: 44, steps: 34, shine: 0.1 },
  );
  for (const [y, q] of [
    [-1.24, 0.81],
    [-1.03, 0.725],
    [-0.48, 0.49],
  ])
    b.add(ring(q, 0.042), 'metal', '#ffcf5a', { p: [0, y, 0], r: [PI / 2, 0, 0], ink: 0.3 });
  b.ball('glow', '#fff6d8', 0.1, [0.4, -0.72, 0.42], { s: [0.5, 1.7, 0.5], r: [0.2, 0.8, 0.25], ink: 0, shine: 0.9 });
  b.tube(
    'strap',
    C.red,
    [
      [-0.1, -0.02, 0],
      [-0.6, -0.15, 0.1],
      [-0.95, -0.75, 0.25],
      [-0.8, -1.35, 0.3],
    ],
    0.055,
    0.055,
    { ink: 0.6 },
  );
  b.tube(
    'strap',
    C.red,
    [
      [0.1, -0.02, 0],
      [0.6, -0.1, -0.05],
      [1.0, -0.6, 0],
      [0.95, -1.2, 0.1],
    ],
    0.055,
    0.055,
    { ink: 0.6 },
  );
  b.box('metal', C.gold, [0.2, 0.24, 0.06], [-0.79, -1.42, 0.3], { ink: 0.6, round: 0.3 });
}

export function drawWorks(b) {
  const r = rng(17);
  // the way in, propped with timber, and the rails that come out of it
  const z0 = -3.55;
  for (const s of [-1, 1]) {
    beam(b, [CAVE + s * 0.74, 0.05, z0], [CAVE + s * 0.68, 1.5, z0], 0.17, s + 1);
    tie(b, CAVE + s * 0.69, 1.32, z0, 0.14);
  }
  beam(b, [CAVE - 1.02, 1.56, z0], [CAVE + 1.02, 1.6, z0], 0.19, 3);
  lantern(b, CAVE + 0.48, 1.22, z0 + 0.16);
  b.halo('#ffb85c', 1.8, [CAVE, 0.7, -4.6]);
  for (const s of [-0.27, 0.27])
    b.tube(
      'rail',
      '#8d8798',
      [
        [CAVE + s, 0.2, -5.6],
        [CAVE + s, 0.2, -3],
        [CAVE + s, 0.21, -1],
        [CAVE + s, 0.2, 1.1],
      ],
      0.035,
      0.035,
      { ink: 0.5, steps: 24 },
    );
  for (let i = 0; i < 16; i++)
    b.box('wood', W[i % 4], [0.86 + (r() - 0.5) * 0.12, 0.07, 0.15], [CAVE, 0.14, -5.3 + i * 0.43], {
      r: [0, (r() - 0.5) * 0.12, 0],
      ink: 0.5,
    });
  beam(b, [CAVE - 0.42, 0.4, 1.18], [CAVE + 0.42, 0.4, 1.18], 0.16, 1);
  for (const s of [-0.3, 0.3]) beam(b, [CAVE + s, 0.05, 1.18], [CAVE + s, 0.45, 1.18], 0.12, 3);
  within(b, at(CAVE, 0.2, -0.55), () => {
    b.box('wood', W[0], [0.78, 0.42, 1.0], [0, 0.42, 0], { taper: 1.14, ink: 0.7, round: 0.08 });
    for (const z of [-0.34, 0.34]) b.box('metal', '#6f6a7c', [0.9, 0.47, 0.07], [0, 0.42, z], { taper: 1.12, ink: 0.4 });
    for (const x of [-0.27, 0.27])
      for (const z of [-0.3, 0.3]) b.cyl('metal', '#5b5668', 0.15, 0.15, 0.07, [x, 0.14, z], { r: [0, 0, PI / 2] });
    cube(b, -0.12, 0.55, 0.2, 0.42, 0.3, 0);
    cube(b, 0.14, 0.55, -0.22, 0.4, -0.2, 1);
    cube(b, 0, 0.92, 0.02, 0.36, 0.7, 2);
  });
  for (const [x, y, z, f] of LIT) {
    b.ball('glow', '#ffdf9a', 0.24, f ? [x - 0.45, y, z] : [x, y, z - 0.45], { ink: 0 });
    b.halo('#ffc76a', 0.9, f ? [x - 0.1, y, z] : [x, y, z - 0.1]);
  }
  // ladders, never quite straight
  for (const [x, z, h, ry, lean] of [
    [-3.3, -4.45, 3.2, PI / 2, 0.16],
    [-0.1, -6.15, 1.95, 0, 0.2],
    [-5.35, -2.75, 2.6, PI / 2, 0.17],
  ])
    within(b, at(x, 0.08, z, ry, 1, -lean, 0), () => {
      for (const s of [-0.21, 0.21]) beam(b, [s, 0, 0], [s * 0.88, h, 0], 0.07, s > 0 ? 0 : 2);
      for (let i = 1; i < h / 0.3; i++) beam(b, [-0.25, i * 0.3, 0.02], [0.25, i * 0.3 + (r() - 0.5) * 0.04, 0.02], 0.05, i);
    });
  // the corner where they are cutting now
  for (const [x, y, z, q, a, k] of [
    [4.5, 0.12, -6.3, 0.66, 0.05, 0],
    [5.2, 0.12, -6.2, 0.64, -0.08, 1],
    [4.55, 0.12, -7.05, 0.66, 0.1, 2],
    [5.22, 0.12, -6.95, 0.64, 0.02, 0],
    [4.85, 0.78, -6.55, 0.62, 0.3, 1],
    [6.2, -1.32, -7.4, 0.62, 0.2, 0],
    [6.15, -1.32, -6.65, 0.6, -0.1, 2],
    [2.2, 1.0, -7.4, 0.6, 0.2, 1],
    [2.85, 1.0, -7.45, 0.58, -0.1, 0],
    [-0.5, 1.8, -7.3, 0.62, 0.15, 2],
    [7.55, -2.75, -7.3, 0.6, 0.3, 1],
  ])
    cube(b, x, y, z, q, a, k);
  {
    const x = 6.85,
      z = -4.05,
      y = G(x, z) - 0.03;
    cube(b, x, y, z, 1.0, 0.06, 1, [1.25, 1.05, 1.0]);
    b.box('cheese', '#d98a35', [0.03, 0.52, 1.03], [x + 0.12, y + 0.8, z], { r: [0, 0.06, 0], ink: 0 });
    b.limb('metal', '#d9d6e0', [x + 0.12, y + 0.56, z - 0.92], [x + 0.12, y + 0.56, z + 0.92], 0.014, undefined, { ink: 0.3 });
    for (const s of [-1, 1]) b.limb('wood', LIGHT, [x - 0.02, y + 0.56, z + s * 0.95], [x + 0.28, y + 0.56, z + s * 0.95], 0.045);
  }
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.28,
      d = 0.7 + r() * 0.9,
      [cx, cz] = [
        [6.6, -4.3],
        [4.9, -5.6],
        [CAVE + 0.4, 0.4],
        [-3.0, -4.4],
      ][i % 4],
      x = cx + Math.cos(a) * d,
      z = cz + Math.sin(a) * d * 0.7;
    if (Math.abs(x) > 7.7 || (x > 5.5 && z < -5.3) || x < -4.3) continue;
    const q = 0.05 + r() * 0.07;
    b.box('cheese', ['#ffd05c', '#ffe08c'][i % 2], [q, q, q], [x, G(x, z) + q * 0.4, z], { r: [r(), r() * 3, r()], ink: 0.4, round: 0.2 });
  }
  // timber and rope for the next bright idea
  within(b, at(-1.7, G(-1.7, 6.7), 6.75, 0.35), () => {
    for (const [y, z, k] of [
      [0.12, -0.33, 0],
      [0.12, 0, 1],
      [0.12, 0.33, 2],
      [0.36, -0.17, 3],
      [0.36, 0.17, 0],
      [0.6, 0, 1],
    ])
      beam(b, [-1.15 + k * 0.06, y, z], [1.15 - k * 0.05, y, z], 0.23, k);
    for (const x of [-0.7, 0.75])
      rope(
        b,
        [
          [x, 0.02, 0.5],
          [x, 0.45, 0.33],
          [x, 0.76, 0],
          [x, 0.45, -0.33],
          [x, 0.02, -0.5],
        ],
        0.035,
      );
  });
  within(b, at(0.75, G(0.75, 7.0), 7.0), () => {
    for (let i = 0; i < 4; i++)
      b.add(ring(0.42 - i * 0.012, 0.062), 'rope', i % 2 ? ROPE : '#d8c190', {
        p: [0.02 * i, 0.06 + i * 0.105, 0.015 * i],
        r: [PI / 2, 0, 0],
        ink: 0.5,
      });
    rope(
      b,
      [
        [0.42, 0.36, 0],
        [0.75, 0.2, 0.1],
        [0.95, 0.05, -0.1],
        [1.35, 0.05, 0.05],
      ],
      0.055,
    );
  });
  cube(b, 7.05, G(7.05, 3.1), 3.1, 0.62, 0.3, 2);
  cube(b, 7.2, G(7.2, 4.0), 4.0, 0.5, -0.3, 0);
  // the plan
  within(b, at(5.75, G(5.75, 5.75) + 0.03, 5.75, PI / 4), () => {
    const g = new THREE.PlaneGeometry(2.5, 1.65, 24, 14).rotateX(-PI / 2),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setY(i, 0.03 + 0.3 * smooth(0.95, 1.25, p.getX(i)) ** 2 + 0.025 * Math.sin(p.getX(i) * 4 + p.getZ(i) * 3));
    g.computeVertexNormals();
    b.add(g, 'paper', '#f6ead0', { ink: 0.5 });
    const y = 0.085,
      L = (pts, w = 0.02, c = '#5a3f35') =>
        b.tube(
          'ink',
          c,
          pts.map(([u, v]) => [u, y, v]),
          w,
          w,
          { ink: 0, steps: 22 },
        ),
      arc = (cx, cz, rx, rz, a0, a1) =>
        Array.from({ length: 9 }, (_, i) => {
          const a = lerp(a0, a1, i / 8);
          return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz];
        });
    L(arc(0.42, 0.42, 0.52, 0.36, PI, 2 * PI));
    L([
      [-0.1, 0.45],
      [0.95, 0.45],
    ]);
    L(arc(0.0, 0.26, 0.23, 0.2, 0, 2 * PI));
    L([
      [-0.19, 0.14],
      [-0.17, -0.06],
      [-0.05, 0.07],
    ]);
    L([
      [0.06, 0.07],
      [0.17, -0.06],
      [0.2, 0.14],
    ]);
    L([
      [0.93, 0.44],
      [1.08, 0.34],
      [1.05, 0.12],
    ]);
    L(
      [
        [-0.95, 0.5],
        [-0.95, -0.55],
      ],
      0.026,
    );
    L(
      [
        [-0.95, -0.1],
        [0.12, -0.6],
      ],
      0.026,
    );
    L(arc(-1.0, 0.28, 0.16, 0.16, 0, 2 * PI));
    L(
      [
        [0.12, -0.6],
        [0.12, -0.36],
      ],
      0.012,
    );
    L(
      [
        [0.0, -0.18],
        [0.05, -0.34],
        [0.19, -0.34],
        [0.24, -0.18],
        [0.0, -0.18],
      ],
      0.022,
      C.red,
    );
    L(
      [
        [0.45, -0.52],
        [0.95, -0.52],
      ],
      0.012,
    );
    L(
      [
        [0.45, -0.42],
        [0.85, -0.42],
      ],
      0.012,
    );
    L(
      [
        [0.45, -0.32],
        [0.92, -0.32],
      ],
      0.012,
    );
    for (const [u, v] of [
      [-1.17, -0.74],
      [-1.17, 0.74],
      [0.85, -0.74],
      [0.85, 0.74],
    ])
      b.ball('metal', '#6f6a7c', 0.05, [u, 0.09, v], { ink: 0.4 });
    b.limb('pencil', C.red, [-0.55, 0.13, 0.62], [0.35, 0.13, 0.7], 0.055);
    b.cyl('pencil', '#f0d7ae', 0.055, 0.01, 0.16, [0.46, 0.13, 0.71], { r: [0, 0.09, -PI / 2], ink: 0.4 });
  });
}
