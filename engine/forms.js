// Forms as plain numbers: { pos, nor, idx }, three values for a point, three for the way it looks, three points for a triangle.
// Nearly all of them are made like a sock: rings of points, one after the other, and a skin drawn over them.
import * as THREE from 'three/webgpu';
import { noise } from './math.js';

const { PI, sin, cos, abs, sign, min, max, hypot, ceil } = Math,
  QUARTER = PI / 2;

// rings: how many, around: points on each. point(ring, k, p, n) fills in where a point is and which way it looks
function skin(rings, around, point) {
  const pos = new Float32Array(rings * around * 3),
    nor = new Float32Array(rings * around * 3),
    p = [0, 0, 0],
    n = [0, 0, 0],
    idx = [];
  for (let i = 0, w = 0; i < rings; i++)
    for (let k = 0; k < around; k++, w += 3) {
      point(i, k, p, n);
      pos.set(p, w);
      nor.set(n, w);
    }
  const same = (a, b) => abs(pos[a * 3] - pos[b * 3]) + abs(pos[a * 3 + 1] - pos[b * 3 + 1]) + abs(pos[a * 3 + 2] - pos[b * 3 + 2]) < 1e-7;
  for (let i = 0; i + 1 < rings; i++)
    for (let k = 0; k < around; k++) {
      const here = i * around + k,
        next = i * around + ((k + 1) % around),
        above = here + around,
        beyond = next + around;
      // where a ring closes to a point, one of the two triangles has nothing to cover
      if (!same(here, next)) idx.push(here, next, beyond);
      if (!same(above, beyond)) idx.push(here, beyond, above);
    }
  return { pos, nor, idx };
}

// the same form for the same numbers
const once = (make) => {
  const made = new Map();
  return (...how) => {
    const key = how.join();
    if (!made.has(key)) made.set(key, make(...how));
    return made.get(key);
  };
};

// ---- turned on a lathe. A line is a list of [radius, height, nr, ny] from the bottom up; (nr, ny) is the way the surface looks there
const turn = (line, around) =>
  skin(line.length, around, (i, k, p, n) => {
    const [r, y, nr, ny] = line[i],
      s = sin((k / around) * 2 * PI),
      c = cos((k / around) * 2 * PI);
    p[0] = r * s;
    p[1] = y;
    p[2] = r * c;
    n[0] = nr * s;
    n[1] = ny;
    n[2] = nr * c;
  });
// a piece of a circle round (r, y), between two angles: -QUARTER looks down, 0 outwards, QUARTER up
const bow = (r, y, size, from, to, steps) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return [max(0, r + size * cos(a)), y + size * sin(a), cos(a), sin(a)];
  });

export const ball = once((r, around, rings) => turn(bow(0, 0, r, -QUARTER, QUARTER, rings), around));
export const dome = (r) => turn(bow(0, 0, r, 0, QUARTER, 9), 20);
// a drum with worn edges, r0 at the bottom, r1 at the top
export function drum(r0, r1, h, around) {
  const worn = min(r0, r1, h / 2) * 0.35,
    lean = Math.atan2(r0 - r1, h - 2 * worn);
  return turn(
    [
      [0, -h / 2, 0, -1],
      ...bow(r0 - worn, worn - h / 2, worn, -QUARTER, lean, 2),
      ...bow(r1 - worn, h / 2 - worn, worn, lean, QUARTER, 2),
      [0, h / 2, 0, 1],
    ],
    around,
  );
}
// a rod with round ends, standing up. l goes from the middle of one end to the middle of the other
export function rod(r0, r1, l, around) {
  const lean = Math.asin(max(-1, min(1, (r0 - r1) / (l || 1))));
  return turn([...bow(0, -l / 2, r0, -QUARTER, lean, 3), ...bow(0, l / 2, r1, lean, QUARTER, 3)], around);
}

// a soft line through [radius, height] points, or with steps 0 a straight one from each to the next
function through(points, steps) {
  const last = points.length - 1,
    each = max(1, ceil(steps / last)),
    slope = (i, a) => (points[min(i + 1, last)][a] - points[max(i - 1, 0)][a]) / 2,
    line = [];
  for (let i = 0; i < last; i++)
    for (let j = i ? 1 : 0; j <= each; j++) {
      const t = j / each,
        [r, y, dr, dy] = [0, 1]
          .map((a) => curve(points[i][a], points[i + 1][a], slope(i, a), slope(i + 1, a), t))
          .reduce(([u, du], [v, dv]) => [u, v, du, dv]),
        l = hypot(dr, dy) || 1;
      line.push([max(0, r), y, dy / l, -dr / l]);
    }
  return line;
}
// between two values that are left and reached at a given slope: where it is at t, and how steep
function curve(a, b, out, into, t) {
  const c2 = 3 * (b - a) - 2 * out - into,
    c3 = 2 * (a - b) + out + into;
  return [a + t * (out + t * (c2 + t * c3)), out + t * (2 * c2 + t * 3 * c3)];
}
export const lathe = (points, { seg = 22, steps = 20 } = {}) => turn(through(points, steps), seg);
// an ear, a beak, a thorn: broad below, its tip not quite sharp
export const spike = once((r, h) => {
  const small = r <= 0.12,
    foot = r * 0.2,
    tip = r * 0.12,
    lean = Math.atan2(r - tip, h - foot - tip),
    side = through(
      [
        [r, foot - h / 2],
        [r * 0.68, -h * 0.1],
        [r * 0.31, h * 0.28],
        [tip, h / 2 - tip],
      ],
      small ? 3 : 9,
    );
  return turn(
    [
      [0, -h / 2, 0, -1],
      ...bow(r - foot, foot - h / 2, foot, -QUARTER, 0, 2).slice(0, -1),
      ...side,
      ...bow(0, h / 2 - tip, tip, lean, QUARTER, 2).slice(1),
    ],
    small ? 9 : 16,
  );
});
export const flame = once(() =>
  lathe(
    [
      [0, 0],
      [0.18, 0.06],
      [0.28, 0.27],
      [0.17, 0.58],
      [0.05, 0.85],
      [0, 1],
    ],
    { seg: 12, steps: 12 },
  ),
);

// ---- not round
// a block whose edges are pieces of a ball: a ball is cut into eight, and the eight are pulled apart into the corners.
// steps: into how many parts a quarter of an edge is divided; with 1 the edge is a plain slant
export const block = once((w, h, d, r, steps, taper = 1) => {
  r = min(r, w / 2, h / 2, d / 2);
  const cut = steps + 1,
    top = 2 * cut + 1;
  return skin(top + 1, 4 * cut, (i, k, p, n) => {
    if (!i || i === top) {
      // the middle of the bottom and of the top
      p[0] = p[2] = n[0] = n[2] = 0;
      p[1] = (i ? h : -h) / 2;
      n[1] = i ? 1 : -1;
      return;
    }
    const upper = i > cut,
      rise = (((i - 1) % cut) / steps - (upper ? 0 : 1)) * QUARTER,
      corner = Math.floor(k / cut),
      a = (corner + (k % cut) / steps) * QUARTER,
      out = cos(rise);
    n[0] = out * sin(a);
    n[1] = sin(rise);
    n[2] = out * cos(a);
    p[1] = (upper ? 1 : -1) * (h / 2 - r) + n[1] * r;
    const wide = 1 + (taper - 1) * (p[1] / h + 0.5);
    p[0] = (sign(sin((corner + 0.5) * QUARTER)) * (w / 2 - r) + n[0] * r) * wide;
    p[2] = (sign(cos((corner + 0.5) * QUARTER)) * (d / 2 - r) + n[2] * r) * wide;
  });
});
// a hose through the points, r0 thick at the beginning and r1 at the end, with round ends
export function hose(points, r0, r1, steps, around) {
  const way = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p)))),
    ahead = new THREE.Vector3(),
    left = new THREE.Vector3(),
    up = new THREE.Vector3(),
    rings = [];
  const long = way.getLength();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps,
      mid = way.getPointAt(u),
      r = r0 + (r1 - r0) * u;
    way.getTangentAt(u, ahead);
    // `left` is carried along and only straightened, so that the hose never twists
    if (!i) left.set(ahead.y, ahead.z, ahead.x);
    left.addScaledVector(ahead, -left.dot(ahead)).normalize();
    up.crossVectors(ahead, left);
    const ring = (a) =>
      rings.push({
        s: u * long,
        mid: mid.clone().addScaledVector(ahead, r * sin(a)),
        r: r * cos(a),
        a,
        l: left.clone(),
        u: up.clone(),
        t: ahead.clone(),
      });
    if (!i) [-1, -0.62, -0.3].forEach((q) => ring(q * QUARTER));
    ring(0);
    if (i === steps) [0.3, 0.62, 1].forEach((q) => ring(q * QUARTER));
  }
  const form = skin(rings.length, around, (i, k, p, n) => {
    const { mid, r, a, l, u, t } = rings[i],
      x = cos((k / around) * 2 * PI),
      y = sin((k / around) * 2 * PI);
    ['x', 'y', 'z'].forEach((o, j) => {
      const side = l[o] * x + u[o] * y;
      p[j] = mid[o] + side * r;
      n[j] = side * cos(a) + t[o] * sin(a);
    });
  });
  form.thin = 2 * max(r0, r1);
  form.along = rings.map(({ s }) => s); // how far down the hose every ring is
  form.around = around;
  return form;
}
// a ring that stands up and looks along z
export const ring = once((r, thick) => {
  const parts = r > 0.3 ? 32 : 16;
  return skin(parts + 1, 9, (i, k, p, n) => {
    const a = (i / parts) * 2 * PI,
      b = -(k / 9) * 2 * PI;
    n[0] = cos(b) * cos(a);
    n[1] = cos(b) * sin(a);
    n[2] = sin(b);
    p[0] = r * cos(a) + thick * n[0];
    p[1] = r * sin(a) + thick * n[1];
    p[2] = thick * n[2];
  });
});
// a pebble: a ball that somebody has been at. There are a few of them, `which` says the one
export const pebble = once((which, around, rings) => {
  const { pos, idx } = ball(1, around, rings),
    dented = pos.slice();
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = pos.subarray(i, i + 3),
      k = 0.52 + 0.68 * noise(1.5 * x + 0.9 * z + 13 * which + 30, 1.6 * y - 0.8 * z + 30);
    for (let a = 0; a < 3; a++) dented[i + a] *= k;
  }
  return { pos: dented, idx, nor: facing(dented, idx) };
});
// a splinter of rock, six-sided, its tip at the top. bent(y) shifts it to the side
export const splinter = (r, h, bent) =>
  skin(4, 6, (i, k, p, n) => {
    const a = (k / 6) * 2 * PI,
      up = i / 3,
      l = hypot(r, h);
    p[1] = (up - 0.5) * h;
    p[0] = r * (1 - up) * sin(a) + bent(p[1]);
    p[2] = r * (1 - up) * cos(a);
    n[0] = (h / l) * sin(a);
    n[1] = r / l;
    n[2] = (h / l) * cos(a);
  });

// ---- the way the points look, worked out from the triangles round them
function facing(pos, idx) {
  const nor = new Float32Array(pos.length),
    at = (i, a) => pos[i * 3 + a];
  for (let t = 0; t < idx.length; t += 3) {
    const [i, j, k] = [idx[t], idx[t + 1], idx[t + 2]],
      e = [0, 1, 2].map((a) => at(j, a) - at(i, a)),
      f = [0, 1, 2].map((a) => at(k, a) - at(i, a));
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3,
        c = (a + 2) % 3,
        v = e[b] * f[c] - e[c] * f[b];
      for (const o of [i, j, k]) nor[o * 3 + a] += v;
    }
  }
  return upright(share(pos, nor));
}
const upright = (nor) => {
  for (let i = 0; i < nor.length; i += 3) {
    const l = hypot(nor[i], nor[i + 1], nor[i + 2]) || 1;
    for (let a = 0; a < 3; a++) nor[i + a] /= l;
  }
  return nor;
};
// points in the same place get the sum of what each of them has
function share(pos, values) {
  const first = new Map(),
    who = new Uint32Array(pos.length / 3),
    sum = values.slice();
  for (let i = 0; i < who.length; i++) {
    const key = [0, 1, 2].map((a) => Math.round(pos[i * 3 + a] * 2000)).join();
    if (!first.has(key)) first.set(key, i);
    who[i] = first.get(key);
    if (who[i] !== i) for (let a = 0; a < 3; a++) sum[who[i] * 3 + a] += values[i * 3 + a];
  }
  for (let i = 0; i < who.length; i++) for (let a = 0; a < 3; a++) sum[i * 3 + a] = sum[who[i] * 3 + a];
  return sum;
}
// where several faces meet, their points all look the same way. Otherwise the outline would gape at the corners
export const cornered = (pos, nor) => upright(share(pos, nor));

// a form out of a geometry of three.js. If its triangles share no points, its corners are open
export function plain(g) {
  if (!g.attributes) return g;
  const pos = g.attributes.position.array,
    nor = g.attributes.normal.array;
  if (g.index) return { pos, nor, idx: g.index.array, open: false, whole: g.userData.whole };
  // points that are the same in everything are kept once
  const once = new Map(),
    [P, N] = [[], []],
    idx = Uint32Array.from({ length: pos.length / 3 }, (_, i) => {
      const point = [...pos.subarray(i * 3, i * 3 + 3), ...nor.subarray(i * 3, i * 3 + 3)],
        key = point.map((v) => Math.round(v * 400)).join();
      if (!once.has(key)) {
        once.set(key, once.size);
        P.push(...point.slice(0, 3));
        N.push(...point.slice(3));
      }
      return once.get(key);
    });
  return { pos: P, nor: N, idx, open: true };
}
