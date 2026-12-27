// Grass, blade by blade, and what grows in it.
import * as THREE from 'three/webgpu';
import { rng, lerp, noise, clamp } from './math.js';
const col = new Map(),
  C = (h) => {
    if (!col.has(h)) col.set(h, new THREE.Color(h));
    return col.get(h);
  };
// inside(x, z): 0..1, how thick it stands; y(x, z): the ground; c: from the foot to the tip, light last
export function grass(b, { S, inside, y, n = 9000, h = [0.16, 0.4], w = 0.06, c, seed = 3, edge = 1500 }) {
  const r = rng(seed),
    P = [],
    N = [],
    K = [],
    I = [],
    cs = c.map(C);
  const blade = (x, y0, z, dx, dz, up, l, wd, t) => {
    const a = r() * 3.14,
      ux = Math.cos(a) * wd,
      uz = Math.sin(a) * wd,
      i = P.length / 3,
      mx = x + dx * 0.35,
      mz = z + dz * 0.35,
      k = clamp(t) * (cs.length - 2),
      j = Math.min(cs.length - 2, Math.floor(k)),
      tip = cs[j].clone().lerp(cs[j + 1], k - j),
      foot = cs[0].clone().lerp(tip, 0.35);
    P.push(
      x - ux,
      y0,
      z - uz,
      x + ux,
      y0,
      z + uz,
      mx - ux * 0.75,
      y0 + up * 0.6,
      mz - uz * 0.75,
      mx + ux * 0.75,
      y0 + up * 0.6,
      mz + uz * 0.75,
      x + dx,
      y0 + up,
      z + dz,
    );
    for (let q = 0; q < 5; q++) {
      N.push(dx * 0.6, 1, dz * 0.6 + 0.15);
      K.push(q < 2 ? foot : q < 4 ? foot.clone().lerp(tip, 0.7) : tip);
    }
    for (const [p, q, s] of [
      [0, 1, 2],
      [1, 3, 2],
      [2, 3, 4],
    ])
      I.push(i + p, i + q, i + s, i + p, i + s, i + q);
  };
  for (let i = 0; i < n * 4 && P.length < n * 15; i++) {
    const x = (r() * 2 - 1) * S,
      z = (r() * 2 - 1) * S;
    if (r() > inside(x, z)) continue;
    const m = noise(x * 0.9 + 20, z * 0.9 + 20),
      l = lerp(...h, r() * 0.6 + m * 0.4);
    blade(x, y(x, z) - 0.03, z, (r() - 0.5) * 0.22, (r() - 0.5) * 0.22, l, l, w * (0.6 + r() * 0.6), m * 0.6 + r() * 0.45);
  }
  for (let i = 0; i < edge; i++) {
    const s = (r() * 2 - 1) * S,
      f = Math.floor(r() * 4),
      [ox, oz] = [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ][f],
      [x, z] = [
        [s, S],
        [S, s],
        [s, -S],
        [-S, s],
      ][f];
    if (inside(x * 0.97, z * 0.97) < 0.5) continue;
    const o = 0.1 + r() * 0.16;
    blade(
      x - ox * 0.06,
      y(x, z) - 0.02 - r() * 0.08,
      z - oz * 0.06,
      ox * o,
      oz * o,
      -(0.1 + r() ** 2 * 0.55),
      0,
      w * (0.7 + r() * 0.6),
      r() * 0.7,
    );
  } // over the edge
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const nn = new Float32Array(N);
  for (let i = 0; i < nn.length; i += 3) {
    const l = Math.hypot(nn[i], nn[i + 1], nn[i + 2]);
    nn[i] /= l;
    nn[i + 1] /= l;
    nn[i + 2] /= l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
  g.setIndex(I);
  let i = 0;
  b.add(g, 'fine', '#fff', { ink: 0, paint: () => K[i++] });
}
export function daisies(b, { S, inside, y, n = 60, c = ['#ffffff'], heart = '#ffd45e', seed = 9, k = 1 }) {
  const r = rng(seed);
  for (let i = 0, m = 0; i < n * 30 && m < n; i++) {
    const x = (r() * 2 - 1) * (S - 0.25),
      z = (r() * 2 - 1) * (S - 0.25);
    if (inside(x, z) < 0.8) continue;
    m++;
    const h = y(x, z) + 0.26 + r() * 0.16,
      q = (0.045 + r() * 0.025) * k,
      cc = c[Math.floor(r() * c.length)];
    for (let j = 0; j < 5; j++) {
      const a = j * 1.257 + r() * 0.3;
      b.ball('petal', cc, q * 0.72, [x + Math.cos(a) * q * 1.05, h, z + Math.sin(a) * q * 1.05], { s: [1, 0.5, 1], ink: 0.25 });
    }
    b.ball('petal', heart, q * 0.6, [x, h + q * 0.25, z], { ink: 0 });
  }
}
