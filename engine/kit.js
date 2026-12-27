// Small things to build a block with: ground in layers, stone round the mouth of a cave, tiles, planks, windows, lamps, plants, creatures.
import * as THREE from 'three/webgpu';
import { at, within, faceTurn, hang, veer } from './place.js';
import { ring, spike, splinter } from './forms.js';
import { box, cone, egg, mesh, smax, smin, sphere, without } from './sdf.js';
import { rng, lerp, smooth, clamp, noise, fbm } from './math.js';
export {
  THREE,
  at,
  within,
  faceTurn,
  hang,
  veer,
  ring,
  spike,
  box,
  cone,
  egg,
  mesh,
  smax,
  smin,
  sphere,
  rng,
  lerp,
  smooth,
  clamp,
  noise,
  fbm,
};

export const PI = Math.PI,
  INK = '#2a2136';
const V = THREE.Vector3,
  c = new THREE.Color(),
  named = {},
  col = (name) => (named[name] ??= new THREE.Color(name)),
  one = (l, r) => l[Math.floor(r() * l.length)];
// a stone lies any way it likes
const tumbled = (r) => Array.from({ length: 3 }, () => 3 * r());
// side f of the block: s along it, y up, z out of it
export const face = (f, s, y, z) =>
  [
    [s, y, z],
    [z, y, -s],
    [-s, y, -z],
    [-z, y, s],
  ][f];
export const on = (b, f, draw) => within(b, faceTurn(f), draw);
export const blend = (a, b, t) => c.copy(col(a)).lerp(col(b), clamp(t));
export const tint = (b, k) => c.lerp(col(b), clamp(k)); // goes on from the last colour
// a room in side f: blobs [s, y, r], floor y
export const union =
  (k, ...parts) =>
  (p) => {
    let d = parts[0](p);
    for (let i = 1; i < parts.length; i++) d = smin(d, parts[i](p), k);
    return d;
  };
export const room = (S, f, y, ...blobs) => {
  const parts = blobs.map(([s, v, q]) => {
      const p = face(f, s, v, S - 0.5);
      return f % 2 ? egg(...p, 1.75, q, q) : egg(...p, q, q, 1.75);
    }),
    u = union(0.35, ...parts);
  return (p) => smax(u(p), y - p[1], 0.18);
};
export const soft = (b, shape, lo, hi, color, o = {}) =>
  b.add(mesh(shape, lo, hi, o.d ?? 0.09), o.mat || 'soft', typeof color === 'string' ? color : '#fff', {
    ...o,
    paint: typeof color === 'function' ? color : null,
  });

// ---- ground
export function strata({ H = 7.4, layers, top = () => 0, holes = [], half, r = 0.45, d = 0.11, rough = 0.3, seed = 0, inner = '#5a3f4a' }) {
  const b = box(0, -H / 2, 0, half, H / 2, half, r),
    q = [0, 0, 0],
    ends = [0, ...layers.map((l) => l[2] ?? 1.01)],
    where = (x, y, z) => {
      const t = clamp(-y / H + (noise(x * 0.55 + z * 0.62 + 40 + seed, 3.3) - 0.5) * 0.11 * smooth(0, 0.1, -y / H)),
        i = Math.max(0, ends.findIndex((e) => t < e) - 1);
      return [i, (t - ends[i]) / (ends[i + 1] - ends[i])];
    };
  const solid = (p) => {
    q[0] = p[0];
    q[1] = p[1] - top(p[0], p[2]) * clamp((p[1] + 2) / 2);
    q[2] = p[2];
    const e = b(q);
    if (e > 1.2 || e < -1.6) return e;
    const [i, u] = where(...p),
      side = smooth(-0.35, -0.8, p[1]);
    return (
      e -
      side *
        ((0.05 + i * 0.02) * Math.max(0, 4 * u * (1 - u)) ** 0.35 + // every layer bulges a little
          (fbm(p[0] * 0.95 + p[2] * 1.05 + 50, p[1] * 1.5 + 50) - 0.5) * rough) +
      smooth(0.93, 1, -p[1] / H) * 0.15
    );
  };
  const carve = (l) => (p) => {
      let e = solid(p);
      for (const h of l) e = smax(e, -h(p), 0.1);
      return e;
    },
    g = mesh(carve(holes), [-half - 0.6, -H - 0.4, -half - 0.6], [half + 0.6, 3.4, half + 0.6], d, (c, w) =>
      carve(holes.filter((h) => h(c) < w + 0.4)),
    ),
    flat = box(0, -H / 2, 0, half, H / 2, half, r);
  const paint = (x, y, z) => {
    const [i, u] = where(x, y, z),
      n = noise(x * 2.1 + z * 1.7 + 9, y * 4.5 + 40),
      c = blend(layers[i][0], layers[i][1], n * 1.25 - 0.1);
    if (u < 0.1 && i) tint(layers[i - 1][1], 0.35);
    if (n > 0.8) tint('#ffffff', 0.07);
    return tint(inner, smooth(0.4, 1.1, -flat([x, Math.min(y, -0.75), z])) * (y < -0.9 ? 0.9 : 0)) || c;
  };
  // the eye never goes below the block, so its underside can stay open, up to a rim
  const rim = half - 0.9;
  return { geo: without(g, (x, y, z) => y < -H + 0.7 && Math.abs(x) < rim && Math.abs(z) < rim), paint };
}
export function mouth(
  b,
  f,
  fn,
  [s0, y0],
  floor,
  { n = 34, c = ['#b9a7ad', '#a3909f', '#cdbdbb'], k = [0.13, 0.25], seed = 1, half, draw = null } = {},
) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283,
      u = Math.cos(a),
      v = Math.sin(a);
    let t = 0.1;
    while (t < 5 && fn(face(f, s0 + u * t, y0 + v * t, half + 0.02)) < 0) t += 0.04;
    const y = y0 + v * t;
    if (y < floor + 0.08) continue;
    const q = lerp(...k, r()),
      p = [s0 + u * (t + q * 0.25), y + v * q * 0.25, half + 0.07];
    on(b, f, () => (draw ? draw(p, q, i, r) : b.rock('stone', one(c, r), q, p, { r: tumbled(r), s: [1.15, 0.92, 0.85] })));
  }
}
export function boulders(
  b,
  f,
  { n = 16, c = ['#a996a0', '#8c7c92'], k = [0.08, 0.3], avoid = () => false, y = [-1.1, -6.6], seed = 1, half },
) {
  const r = rng(seed * 11 + f);
  on(b, f, () => {
    for (let i = 0; i < n; i++) {
      const s = (r() * 2 - 1) * (half - 0.5),
        v = lerp(...y, r()),
        q = lerp(...k, r() ** 1.8);
      if (!avoid(s, v, q)) b.rock('stone', one(c, r), q, [s, v, half + 0.02], { r: tumbled(r), s: [1.25, 0.85, 0.6], ink: 0.8 });
    }
  });
}
export function roots(b, f, list, c = '#8a5f47', half) {
  on(b, f, () => {
    for (const [s, y, l, w = 0.07] of list) {
      const j = (k) => (noise(s * 3 + k * 1.7 + 10, k * 2.3 + f + 10) - 0.5) * 0.7;
      b.tube(
        'wood',
        c,
        [
          [s, y, half - 0.05],
          [s + j(1), y - l * 0.35, half + 0.1],
          [s + j(2), y - l * 0.7, half + 0.06],
          [s + j(3), y - l, half + 0.03],
        ],
        w,
        w * 0.3,
        { ink: 0.7, steps: 8 },
      );
      if (l > 0.8)
        b.tube(
          'wood',
          c,
          [
            [s + j(1), y - l * 0.35, half + 0.09],
            [s + j(1) + 0.25, y - l * 0.6, half + 0.08],
            [s + j(1) + 0.3, y - l * 0.85, half + 0.03],
          ],
          w * 0.6,
          w * 0.2,
          { ink: 0.5, steps: 6 },
        );
    }
  });
}
export function shards(b, { H = 7.4, c = ['#4c4870', '#625d88', '#7d77a4'], n = 30, seed = 1, half, long = [0.3, 1.5] }) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = (r() * 2 - 1) * (half - 0.5),
      z = (r() * 2 - 1) * (half - 0.5),
      rim = Math.max(Math.abs(x), Math.abs(z)) / half,
      l = lerp(...long, r() ** 1.5) * (1.15 - rim * 0.45),
      bent = (y) => (noise(y * 3 + i, i * 2.1) - 0.5) * 0.16;
    b.add(splinter(0.2 + l * 0.24, l, bent), 'stone', one(c, r), {
      p: [x, -H + 0.12 - l / 2, z],
      r: [PI + (r() - 0.5) * 0.25, r() * 6, (r() - 0.5) * 0.25],
      ink: 0.8,
    });
  }
}

// ---- plants
export function leaves(b, [x, y, z], q, n, size, c, seed = 1, o = {}) {
  const [a, h, d] = Array.isArray(q) ? q : [q, q, q],
    r = rng(seed),
    P = [],
    N = [],
    K = [],
    I = [],
    C = c.map(col),
    u = new V(),
    v = new V(),
    w = new V(),
    m = new V();
  b.add(Math.max(a, h, d) > 0.4 ? new THREE.SphereGeometry(1, 14, 10) : new THREE.SphereGeometry(1, 9, 6), 'leaf', c[0], {
    p: [x, y, z],
    s: [a * 0.86, h * 0.86, d * 0.86],
    ink: o.ink ?? 0.9,
  });
  for (let t = 0; t < n; t++) {
    const e = Math.acos(1 - 1.75 * r()),
      g = r() * 6.283;
    m.set(Math.sin(e) * Math.cos(g), Math.cos(e), Math.sin(e) * Math.sin(g));
    const k = 0.82 + r() * 0.2,
      px = x + m.x * a * k,
      py = y + m.y * h * k,
      pz = z + m.z * d * k;
    w.set(m.x + (r() - 0.5) * 1.1, m.y + (r() - 0.5) * 0.9, m.z + (r() - 0.5) * 1.1).normalize();
    u.set(r() - 0.5, r() - 0.5, r() - 0.5)
      .cross(w)
      .normalize();
    v.crossVectors(w, u);
    const l = size * (0.7 + r() * 0.6),
      i = P.length / 3,
      tone = clamp(0.45 + m.y * 0.4 + (k - 0.95) * 1.4 + (r() - 0.5) * 0.5),
      cc = tone < 0.5 ? C[1].clone().lerp(C[2], tone * 2) : C[2].clone().lerp(C[3] || C[2], tone * 2 - 1);
    for (const [s, q2] of [
      [-1, 0],
      [0, 0.55],
      [1, 0],
      [0, -0.55],
    ]) {
      P.push(px + u.x * s * l + v.x * q2 * l, py + u.y * s * l + v.y * q2 * l, pz + u.z * s * l + v.z * q2 * l);
      N.push(m.x, m.y + 0.25, m.z);
      K.push(cc);
    }
    I.push(i, i + 1, i + 2, i, i + 2, i + 3, i, i + 2, i + 1, i, i + 3, i + 2);
  }
  let i = 0;
  b.add({ pos: P, nor: N, idx: I }, 'fine', '#fff', { ink: 0, paint: () => K[i++] });
}
export const GREEN = ['#3f7040', '#558f44', '#79b04e', '#a8cc62'],
  PINK = ['#b65f7f', '#dc7f9d', '#f0a3b8', '#fbcdd6'];
export const bush = (b, x, y, z, k, c = GREEN, seed = 1) => {
  leaves(b, [x, y + 0.2 * k, z], [0.42 * k, 0.34 * k, 0.4 * k], Math.round(90 * k + 20), 0.085, c, seed);
  leaves(b, [x + 0.32 * k, y + 0.13 * k, z + 0.12 * k], [0.28 * k, 0.24 * k, 0.28 * k], Math.round(50 * k + 10), 0.08, c, seed + 1);
};

// ---- made by hand
// from edge to edge w wide, or as wide as edges(z) says: [left, right]. There the last tile of a row is cut
export function tiles(b, w, l, c, { row = 0.2, tw = 0.2, seed = 1, t = 0.045, edges = null } = {}) {
  const r = rng(seed),
    n = Math.round(l / row);
  for (let i = 0; i < n; i++) {
    const [from, to] = edges ? edges((i + 0.5) * row) : [-w / 2, w / 2],
      k = Math.round((to - from) / tw),
      each = (to - from) / k;
    for (let j = 0; j <= k; j++) {
      const mid = from + (j - (i % 2 ? 0.5 : 0)) * each;
      if (mid < from - 0.02 || mid > to + 0.02) continue;
      const a = edges ? Math.max(from, mid - each / 2) : mid - each / 2,
        z = edges ? Math.min(to, mid + each / 2) : mid + each / 2;
      b.box('tile', one(c, r), [(z - a) * 0.95, t, row * 1.45], [(a + z) / 2, (r() - 0.5) * 0.012 + 0.02, (i + 0.5) * row], {
        r: [0.13, (r() - 0.5) * 0.08, 0],
        ink: 0.42,
        round: 0.3,
      });
    }
  }
}
export function gable(b, w, d, h, { c = RED, over = 0.22, beam = '#7a4f3c', seed = 1, row, tw } = {}) {
  const l = Math.hypot(d / 2 + over, h * (1 + over / (d / 2))),
    a = Math.atan2(h, d / 2),
    W = w + over * 2;
  for (const s of [0, 1])
    within(b, at(0, h, 0, s * PI, 1, 0, 0), () =>
      within(b, at(0, 0, 0, 0, 1, a, 0), () => {
        b.box('wood', beam, [W, 0.05, l], [0, -0.03, l / 2], { ink: 0.6 });
        tiles(b, W, l, c, { seed: seed + s, row, tw });
        for (const e of [-1, 1]) b.box('wood', beam, [0.07, 0.12, l + 0.04], [e * (W / 2 + 0.01), 0, l / 2], { ink: 0.7 });
      }),
    );
  b.limb('wood', beam, [-W / 2 - 0.03, h + 0.05, 0], [W / 2 + 0.03, h + 0.05, 0], 0.06);
}
export function windowy(b, p, w, h, { ry = 0, glow = '#ffe3a0', frame = '#7a4f3c', shut = null, box: pot = null, bars = [1, 1] } = {}) {
  within(b, at(...p, ry), () => {
    b.box('glow', glow, [w, h, 0.05], [0, 0, 0], { ink: 0, shine: 0.9 });
    for (const s of [-1, 1]) {
      b.box('wood', frame, [0.055, h + 0.1, 0.09], [(s * w) / 2, 0, 0.02], { ink: 0.6 });
      b.box('wood', frame, [w + 0.12, 0.055, 0.09], [0, (s * h) / 2, 0.02], { ink: 0.6 });
    }
    for (let i = 1; i <= bars[0]; i++) b.box('wood', frame, [0.028, h, 0.06], [-w / 2 + (w * i) / (bars[0] + 1), 0, 0.03], { ink: 0 });
    for (let i = 1; i <= bars[1]; i++) b.box('wood', frame, [w, 0.028, 0.06], [0, -h / 2 + (h * i) / (bars[1] + 1), 0.03], { ink: 0 });
    if (shut)
      for (const s of [-1, 1]) {
        b.box('wood', shut, [w * 0.42, h + 0.08, 0.05], [s * (w * 0.73 + 0.02), 0, 0.03], { ink: 0.7, round: 0.2 });
        for (let i = 0; i < 4; i++)
          b.box('wood', INK, [w * 0.3, 0.014, 0.01], [s * (w * 0.73 + 0.02), -h * 0.32 + i * h * 0.21, 0.06], { ink: 0 });
      }
    if (pot) {
      b.box('wood', '#96664a', [w + 0.14, 0.11, 0.14], [0, -h / 2 - 0.09, 0.11], { ink: 0.7 });
      const r = rng(Math.round(w * 90 + p[0] * 7));
      for (let i = 0; i < 8; i++) {
        const x = (r() - 0.5) * w * 1.05;
        b.ball('leaf', '#6fa550', 0.05, [x, -h / 2 + 0.0, 0.12], { ink: 0.3 });
        b.ball('petal', one(pot, r), 0.042, [x + 0.02, -h / 2 + 0.05 + r() * 0.03, 0.14], { ink: 0.3 });
      }
    }
  });
}
export function planks(b, w, h, c, { p = [0, 0, 0], n = 6, up = true, t = 0.05, seed = 1, ink = 0.5 } = {}) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n - 0.5;
    b.box(
      'wood',
      one(c, r),
      up ? [(w / n) * 0.95, h * (0.98 + r() * 0.03), t] : [w * (0.98 + r() * 0.03), (h / n) * 0.93, t],
      up ? [p[0] + k * w, p[1], p[2]] : [p[0], p[1] + k * h, p[2]],
      { ink, round: 0.2 },
    );
  }
}
export const WOOD = ['#a06a48', '#8f5c40', '#b07a54'];
export const crate = (b, m, k = 1) =>
  within(b, m, () => {
    b.box('wood', '#8f5c40', [0.36 * k, 0.32 * k, 0.32 * k], [0, 0.16 * k, 0], { ink: 0.6 });
    for (const y of [0.04, 0.16, 0.28]) {
      b.box('wood', '#c99966', [0.39 * k, 0.07 * k, 0.35 * k], [0, y * k, 0], { ink: 0.45 });
    }
  });
// a piece of cloth that hangs down from the line y = 0, w wide and h long. fold(x, y) says how far it bulges. It has two sides, so it comes as two forms
export function cloth(w, h, fold, nx = 12, ny = 12) {
  const front = new THREE.PlaneGeometry(w, h, nx, ny),
    p = front.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), p.getY(i) - h / 2, fold(p.getX(i), p.getY(i) - h / 2));
  front.computeVertexNormals();
  const back = front.clone(),
    n = back.attributes.normal;
  back.setIndex(Array.from(front.index.array).reverse());
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return [front, back];
}
export const lamp = (b, p, c = '#fff0b8', k = 1, halo = 0.7) => {
  b.ball('glow', c, 0.085 * k, p, { s: [1, 1.2, 1], ink: 0.6 });
  for (const s of [-1, 1]) b.cyl('metal', '#54566e', 0.055 * k, 0.055 * k, 0.03 * k, [p[0], p[1] + s * 0.1 * k, p[2]], { ink: 0.5 });
  if (halo) b.halo('#ffcf6a', halo * k, p);
};
export const paper = (b, p, k = 1, c = '#f0634a') => {
  b.lathe(
    'glow',
    c,
    [
      [0.001, -0.17],
      [0.09, -0.17],
      [0.15, -0.08],
      [0.16, 0],
      [0.15, 0.08],
      [0.09, 0.17],
      [0.001, 0.17],
    ],
    { p, s: [k, k, k], seg: 16, steps: 14, shine: 0.72, ink: 0.7 },
  );
  for (const y of [-0.08, 0, 0.08])
    b.add(ring(0.155 * k, 0.007), 'ink', '#a8382f', { p: [p[0], p[1] + y * k, p[2]], r: [PI / 2, 0, 0], ink: 0 });
  for (const s of [-1, 1]) b.cyl('wood', '#4a3a42', 0.08 * k, 0.08 * k, 0.035 * k, [p[0], p[1] + s * 0.185 * k, p[2]], { ink: 0.4 });
  b.halo('#ff9a5c', 0.8 * k, p);
};
export const RED = ['#c94f3f', '#d9604a', '#b8443a', '#e2745a'];

// ---- creatures
export const eyes = (b, x, y, z, gap = 0.1, r = 0.045, shut = false) => {
  for (const s of [-1, 1])
    if (shut)
      b.tube(
        'ink',
        INK,
        [
          [x + s * gap - r * 1.5, y + r * 0.4, z],
          [x + s * gap, y - r * 0.6, z + 0.01],
          [x + s * gap + r * 1.5, y + r * 0.4, z],
        ],
        r * 0.36,
        r * 0.36,
        { ink: 0 },
      );
    else {
      b.ball('dark', INK, r, [x + s * gap, y, z], { s: [0.85, 1.25, 0.6], ink: 0 });
      b.ball('glow', '#fff', r * 0.35, [x + s * gap + r * 0.3, y + r * 0.5, z + r * 0.55], { ink: 0 });
    }
};
export const bird = (b, m, c2 = '#ffffff', beak = '#ffa94a') =>
  within(b, m, () => {
    b.ball('bird', c2, 0.16, [0, 0.16, 0], { s: [0.9, 0.9, 1.35] });
    b.ball('bird', c2, 0.12, [0, 0.33, 0.13]);
    b.add(spike(0.035, 0.1), 'bird', beak, { p: [0, 0.32, 0.27], r: [PI / 2, 0, 0] });
    for (const s of [-1, 1]) b.ball('bird', c2, 0.12, [s * 0.13, 0.18, -0.03], { s: [0.4, 0.7, 1.3] });
    eyes(b, 0, 0.36, 0.225, 0.055, 0.022);
  });
