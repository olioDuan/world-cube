// Soft bodies: a shape is a function that gives the distance to its surface; `mesh` turns it into triangles.
// Used for everything that should look like one piece: ground with holes in it, things that have melted, animals.
import * as THREE from 'three/webgpu';

const { min, max, abs, hypot, sqrt } = Math,
  clamp = (x, a, b) => min(b, max(a, x));

export const sphere = (x, y, z, r) => (p) => hypot(p[0] - x, p[1] - y, p[2] - z) - r;
export const egg = (x, y, z, a, b, c) => {
  const s = min(a, b, c);
  return (p) => {
    const u = (p[0] - x) / a,
      v = (p[1] - y) / b,
      w = (p[2] - z) / c,
      k = sqrt(u * u + v * v + w * w),
      g = hypot(u / a, v / b, w / c);
    return k < 1e-4 ? -s : (k * (k - 1)) / g;
  };
};
// a rod whose ends differ in thickness
export const cone = (a, b, r0, r1) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  return (p) => {
    const x = p[0] - a[0],
      y = p[1] - a[1],
      z = p[2] - a[2],
      t = clamp((x * d[0] + y * d[1] + z * d[2]) / l, 0, 1);
    return hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t) - (r0 + (r1 - r0) * t);
  };
};
export const box = (cx, cy, cz, w, h, d, r) => (p) => {
  const x = abs(p[0] - cx) - w + r,
    y = abs(p[1] - cy) - h + r,
    z = abs(p[2] - cz) - d + r;
  return hypot(max(x, 0), max(y, 0), max(z, 0)) + min(max(x, y, z), 0) - r;
};
export const smin = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
export const smax = (a, b, k) => -smin(-a, -b, k);

// slack: more for shapes whose steep slopes make the distance wrong. lo, hi: corners of the space to look at. d: size of a cell. near(c, r): the shape as seen from a small ball; lets a shape with a hundred parts leave out those that are far away
export function mesh(shape, lo, hi, d, near = () => shape, slack = 1.5) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / d) + 1),
    [nx, ny, nz] = n,
    at = (i, j, k) => i + nx * (j + ny * k),
    V = new Float32Array(nx * ny * nz),
    q = [0, 0, 0];
  const B = 8,
    R = (B * d * sqrt(3)) / 2 + d * 2,
    live = [],
    local = new Map(),
    bx = Math.ceil(nx / B),
    by = Math.ceil(ny / B),
    cellOf = (i, j, k) => Math.floor(i / B) + bx * (Math.floor(j / B) + by * Math.floor(k / B));
  for (let K = 0; K < nz; K += B)
    for (let J = 0; J < ny; J += B)
      for (let I = 0; I < nx; I += B) {
        const c = [lo[0] + (I + B / 2) * d, lo[1] + (J + B / 2) * d, lo[2] + (K + B / 2) * d],
          v = shape(c),
          far = abs(v) > R * slack,
          f = far ? null : near(c, R);
        if (!far) local.set(cellOf(I, J, K), f);
        for (let k = K; k < min(K + B, nz); k++)
          for (let j = J; j < min(J + B, ny); j++)
            for (let i = I; i < min(I + B, nx); i++) {
              if (far) V[at(i, j, k)] = v;
              else {
                q[0] = lo[0] + i * d;
                q[1] = lo[1] + j * d;
                q[2] = lo[2] + k * d;
                V[at(i, j, k)] = f(q);
              }
            }
        if (!far) live.push([I, J, K]);
      }
  const id = new Map(),
    pos = [],
    nor = [],
    idx = [],
    e = d * 0.3,
    g = [0, 0, 0];
  const grad = (f, p) => {
    for (let a = 0; a < 3; a++) {
      const o = p[a];
      p[a] = o + e;
      const u = f(p);
      p[a] = o - e;
      g[a] = u - f(p);
      p[a] = o;
    }
    const l = hypot(...g) || 1;
    g[0] /= l;
    g[1] /= l;
    g[2] /= l;
    return l / (2 * e);
  };
  for (const [I, J, K] of live) {
    const f = local.get(cellOf(I, J, K));
    for (let k = K; k < min(K + B, nz - 1); k++)
      for (let j = J; j < min(J + B, ny - 1); j++)
        for (let i = I; i < min(I + B, nx - 1); i++) {
          let m = 0;
          const c = [];
          for (let o = 0; o < 8; o++) {
            const v = V[at(i + (o & 1), j + ((o >> 1) & 1), k + (o >> 2))];
            c.push(v);
            if (v < 0) m |= 1 << o;
          }
          if (!m || m === 255) continue;
          let x = 0,
            y = 0,
            z = 0,
            s = 0;
          for (let o = 0; o < 8; o++)
            for (const b of [1, 2, 4]) {
              if (o & b) continue;
              const r = o | b;
              if (c[o] < 0 === c[r] < 0) continue;
              const t = c[o] / (c[o] - c[r]);
              x += (o & 1) + (b === 1 ? t : 0);
              y += ((o >> 1) & 1) + (b === 2 ? t : 0);
              z += (o >> 2) + (b === 4 ? t : 0);
              s++;
            }
          const p = [lo[0] + (i + x / s) * d, lo[1] + (j + y / s) * d, lo[2] + (k + z / s) * d];
          for (let a = 0; a < 2; a++) {
            const w = f(p),
              l = grad(f, p),
              h = clamp(w / max(l, 0.3), -d * 0.5, d * 0.5);
            p[0] -= g[0] * h;
            p[1] -= g[1] * h;
            p[2] -= g[2] * h;
          }
          grad(f, p);
          id.set(at(i, j, k), pos.length / 3);
          pos.push(...p);
          nor.push(...g);
        }
  }
  const quad = (a, b, c, e2, flip) => {
    const [A, B2, C, D] = [a, b, c, e2].map((v) => id.get(v));
    if (A === undefined || B2 === undefined || C === undefined || D === undefined) return;
    if (flip) idx.push(A, C, B2, A, D, C);
    else idx.push(A, B2, C, A, C, D);
  };
  for (const [I, J, K] of live)
    for (let k = max(K, 1); k < min(K + B, nz - 1); k++)
      for (let j = max(J, 1); j < min(J + B, ny - 1); j++)
        for (let i = max(I, 1); i < min(I + B, nx - 1); i++) {
          const v = V[at(i, j, k)] < 0;
          if (v !== V[at(i + 1, j, k)] < 0) quad(at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k), !v);
          if (v !== V[at(i, j + 1, k)] < 0) quad(at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1), !v);
          if (v !== V[at(i, j, k + 1)] < 0) quad(at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k), !v);
        }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  geo.userData.whole = true; // one piece from end to end, see add() in shapes.js
  return geo;
}

// The same form without what nobody ever gets to see, such as the underside of a block. hidden(x, y, z) says so for a point; a triangle goes if all its corners are hidden
export function without(geo, hidden) {
  const pos = geo.attributes.position.array,
    nor = geo.attributes.normal.array,
    old = geo.index.array,
    gone = Array.from({ length: pos.length / 3 }, (_, i) => hidden(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])),
    now = new Map(),
    P = [],
    N = [],
    idx = [];
  for (let t = 0; t < old.length; t += 3) {
    const corners = [old[t], old[t + 1], old[t + 2]];
    if (corners.every((i) => gone[i])) continue;
    for (const i of corners) {
      if (!now.has(i)) {
        now.set(i, P.length / 3);
        P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
        N.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]);
      }
      idx.push(now.get(i));
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setIndex(idx);
  return geo;
}
