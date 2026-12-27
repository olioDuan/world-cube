// The block: a cube of cheese with holes to live in, and a layer on top that has gone soft under the cat and runs down the sides.
import * as THREE from 'three/webgpu';
import { box, cone, egg, mesh, smax, smin, sphere, without } from '../../engine/sdf.js';
import { S, H, ROOMS, HOLE_A, HOLE_B, HOLE_C, MOUTH, ground, toBlock, toCat, rng, smooth, noise, fbm } from './layout.js';
import { C } from './style.js';
import { PIT } from './works.js';

const face = (f, s, y, z) =>
  [
    [s, y, z],
    [z, y, -s],
    [-s, y, -z],
    [-z, y, s],
  ][f];

export function drawCheese(b, fine = 1) {
  const r = rng(12),
    holes = [],
    rooms = ROOMS.map((o) => ({
      ...o,
      lo: Math.min(...o.blobs.map((b) => b[0] - b[2])),
      hi: Math.max(...o.blobs.map((b) => b[0] + b[2])),
      top: Math.max(...o.blobs.map((b) => b[1] + b[2])),
    }));
  for (const o of rooms) {
    const parts = o.blobs.map(([s, y, q]) => {
      const c = face(o.f, s, y, S - 0.55);
      return o.f % 2 ? egg(...c, 1.75, q, q) : egg(...c, q, q, 1.75);
    });
    holes.push((p) => {
      let d = parts[0](p);
      for (let i = 1; i < parts.length; i++) d = smin(d, parts[i](p), 0.35);
      return smax(d, o.y - p[1], 0.18);
    });
  }
  for (const [x, z] of [HOLE_A, HOLE_B, HOLE_C]) {
    const [u, w] = toBlock(x, z);
    holes.push(cone([u, 0.6, w], [u, -1.9, w], MOUTH, MOUTH * 0.8));
  }
  // bites out of corners and edges, so that the outline tells what it is made of
  for (const [x, y, z, q] of [
    [S, -1.55, S, 0.78],
    [S + 0.1, -H - 0.1, 0.2, 0.7],
    [0.75, -H - 0.1, S + 0.1, 0.75],
    [-S, -4.6, S, 0.8],
    [S, -5.0, -S, 0.95],
    [S, -5.0, S, 0.6],
    [-S, -1.6, -S, 0.8],
    [4.4, -H, -S, 0.7],
    [-S - 0.1, -H - 0.1, -3.4, 0.9],
    [-4.6, -H - 0.1, S + 0.1, 0.8],
    [S + 0.1, -H, 5.2, 0.7],
  ])
    holes.push(sphere(x, y, z, q));
  for (const p of PIT) holes.push(box(...p));
  const runs = [
    [0, 4.55, -4.6],
    [0, -5.0, -2.6],
    [1, -4.8, -2.7],
    [2, -1.6, -3.9],
    [3, 0.3, -2.7],
  ]; // the long ones have their place first: side, s, where they end
  // small ones all over the sides
  const taken = rooms.flatMap((o) => o.blobs.map(([s, y, q]) => ({ f: o.f, s, y, q, room: true })));
  for (let f = 0; f < 4; f++)
    for (let i = 0, k = 0; i < 1100 && k < 40; i++) {
      const q = k < 10 ? 0.36 + r() * 0.2 : 0.09 + r() * r() * 0.26,
        s = (r() * 2 - 1) * (S - 0.6),
        y = -0.95 - r() * (H - 1.35);
      if (taken.some((t) => t.f === f && Math.hypot(t.s - s, t.y - y) < t.q + q + 0.16) || (Math.abs(s) > S - 1.3 && y < 0)) continue;
      if ((f === 1 && Math.abs(s - 1.6) < 0.7) || runs.some(([g, t, e]) => g === f && Math.abs(t - s) < q + 0.42 && y > e - q - 0.4))
        continue; // the tail hangs there
      taken.push({ f, s, y, q });
      k++;
      holes.push(sphere(...face(f, s, y, S + q * 0.2), q));
    }
  // and a few on top, off the path of the mice
  for (const [x, z, q] of [
    [-1.2, 6.2, 0.4],
    [0.3, 6.9, 0.2],
    [-4.6, 3.0, 0.16],
    [6.6, -0.6, 0.34],
    [7.2, 0.3, 0.18],
    [-6.9, -0.7, 0.3],
    [-4.9, -3.0, 0.36],
    [3.2, -4.9, 0.3],
    [-2.2, -5.6, 0.42],
    [1.6, 5.6, 0.26],
    [5.9, 1.2, 0.14],
  ]) {
    const [u, w] = toBlock(x, z);
    holes.push(sphere(u, 0.16, w, q));
  }

  const carve = (solid, list) => (p) => {
      let d = solid(p);
      for (const h of list) d = smax(d, -h(p), 0.13);
      return d;
    },
    some = (list, c, q) => list.filter((h) => h(c) < q + 0.4);
  const block = box(0, -H / 2 - 0.1, 0, S, H / 2 - 0.1, S, 0.5),
    wall = (p) => block(p) + (fbm(p[0] * 0.6 + p[2] * 0.5 + 60, p[1] * 0.8 + 60) - 0.5) * 0.12;
  const body = mesh(carve(wall, holes), [-S - 0.3, -H - 0.3, -S - 0.3], [S + 0.3, 0.2, S + 0.3], 0.16 * fine, (c, q) =>
    carve(wall, some(holes, c, q)),
  );

  // what runs down: rods along the sides, longer and shorter, that end above the rooms
  const drips = runs.map(([f, s, e]) => cone(face(f, s, -0.35, S - 0.02), face(f, s, e, S - 0.02), 0.2, 0.31));
  for (let f = 0; f < 4; f++)
    for (let s = -S + 0.55; s < S - 0.4; s += 0.55 + r() * 0.5) {
      const q = 0.17 + r() * 0.13,
        room = rooms.find((o) => o.f === f && s > o.lo - 0.4 && s < o.hi + 0.4),
        pits = taken
          .slice(taken.findIndex((t) => !t.room))
          .filter((t) => t.f === f && Math.abs(t.s - s) < t.q + q + 0.12)
          .map((t) => t.y + t.q + q + 0.12),
        end = Math.max(room ? room.top + 0.35 : -4.2, Math.abs(s) > S - 1.05 ? -0.8 : -9, ...pits),
        long = r() < 0.4 ? 1.1 + r() * 2.0 : 0.25 + r() * 0.6;
      if ((f === 1 && Math.abs(s - 1.6) < 0.5) || end > -0.55 || runs.some(([g, t]) => g === f && Math.abs(t - s) < 0.55)) continue;
      drips.push(cone(face(f, s, -0.35, S - 0.02), face(f, s, Math.max(-0.5 - long, end), S - 0.02), q * 0.8, q * 1.12));
    }
  const slab = box(0, -0.18, 0, S + 0.12, 0.28, S + 0.12, 0.27),
    top = (p) => {
      const c = toCat(p[0], p[2]),
        h = ground(c[0], c[1]) - 0.1;
      q3[0] = p[0];
      q3[1] = p[1] - h;
      q3[2] = p[2];
      return slab(q3);
    },
    q3 = [0, 0, 0];
  const run = (list) => (p) => {
    let d = top(p);
    for (const k of list) d = smin(d, k(p), 0.4);
    return d;
  };
  const melt = mesh(carve(run(drips), holes), [-S - 0.7, -H, -S - 0.7], [S + 0.7, 0.8, S + 0.7], 0.155 * fine, (c, q) =>
    carve(run(some(drips, c, q)), some(holes, c, q)),
  );

  // one lies on the other, and where they touch neither can be seen; nor can the bottom
  const inside = (x, z) => Math.max(Math.abs(x), Math.abs(z)) < S - 0.9;
  without(body, (x, y, z) => inside(x, z) && (y > -0.34 || y < -H + 0.7));
  without(melt, (x, y, z) => inside(x, z) && y < -0.36);

  const K = Object.fromEntries(['skin', 'skin2', 'inner', 'deep', 'melt', 'melt2'].map((k) => [k, new THREE.Color(C[k])])),
    c = new THREE.Color();
  b.add(body, 'cheese', '#fff', {
    ink: 0.95,
    paint: (x, y, z) => {
      const d = -block([x, y, z]);
      return c
        .copy(K.skin)
        .lerp(K.skin2, smooth(0.35, 0.75, noise(x * 0.9 + z * 0.8 + 30, y * 1.6 + 30)))
        .lerp(K.inner, smooth(0.04, 0.24, d))
        .lerp(K.deep, smooth(0.45, 1.7, d) * 0.95);
    },
  });
  b.add(melt, 'cheese', '#fff', {
    ink: 0.95,
    paint: (x, y, z) =>
      c
        .copy(K.melt)
        .lerp(K.melt2, smooth(-0.1, -1.4, y) * 0.7 + smooth(0.45, 0.8, noise(x * 0.8 + 9, z * 0.8 + 9)) * 0.45)
        .lerp(K.inner, smooth(0.25, 0.9, -slab([x, y, z])) * 0.6),
  });
}
