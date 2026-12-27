// Where things stand close together, less light gets in. This works out how much for every point of a drawing, once, when it is made:
// the drawing is filled into a grid of little boxes, and from each point a few feelers go out to see how soon they run into something.
const { min, max, hypot, ceil, sqrt } = Math;
const STEPS = [1.3, 2.3, 3.6, 5.4, 8],
  FEELERS = [
    [0, 0, 1],
    ...Array.from({ length: 8 }, (_, i) => [0.86 * Math.cos(i * 0.785), 0.86 * Math.sin(i * 0.785), i % 2 ? 0.42 : 0.62]),
  ];

// pos, nor: three numbers for a point. lists: triangles. Gives back 0, shut in, to 1, out in the open
export function nooks(pos, nor, lists) {
  const n = pos.length / 3,
    lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i++) {
    lo[i % 3] = min(lo[i % 3], pos[i]);
    hi[i % 3] = max(hi[i % 3], pos[i]);
  }
  const wide = max(...hi.map((v, a) => v - lo[a])),
    cell = min(0.15, max(0.02, wide / (n > 4000 ? 100 : 26))),
    dims = hi.map((v, a) => ceil((v - lo[a]) / cell) + 6),
    [nx, ny] = dims,
    full = new Float32Array(nx * ny * dims[2]),
    box = (x, y, z) => {
      const i = ((x - lo[0]) / cell + 3) | 0,
        j = ((y - lo[1]) / cell + 3) | 0,
        k = ((z - lo[2]) / cell + 3) | 0;
      return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= dims[2] ? -1 : i + nx * (j + ny * k);
    };
  for (const idx of lists)
    for (let t = 0; t < idx.length; t += 3) {
      const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3],
        ux = pos[b] - pos[a],
        uy = pos[b + 1] - pos[a + 1],
        uz = pos[b + 2] - pos[a + 2],
        vx = pos[c] - pos[a],
        vy = pos[c + 1] - pos[a + 1],
        vz = pos[c + 2] - pos[a + 2],
        area = hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2,
        parts = min(160, ceil(max(hypot(ux, uy, uz), hypot(vx, vy, vz)) / cell)) || 1,
        each = (area * 2) / (parts * (parts + 1)) / (cell * cell);
      for (let i = 0; i < parts; i++)
        for (let j = 0; i + j < parts; j++) {
          const p = (i + 0.33) / parts,
            q = (j + 0.33) / parts;
          full[box(pos[a] + ux * p + vx * q, pos[a + 1] + uy * p + vy * q, pos[a + 2] + uz * p + vz * q)] += each;
        }
    }
  for (let i = 0; i < full.length; i++) full[i] = min(0.9, full[i] * 0.8);

  const open = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 3,
      [x, y, z] = [nor[o], nor[o + 1], nor[o + 2]],
      // two directions along the surface
      s = z < 0 ? -1 : 1,
      a = -1 / (s + z),
      b = x * y * a,
      t0 = 1 + s * x * x * a,
      t1 = s * b,
      t2 = -s * x,
      b1 = s + y * y * a;
    let sum = 0,
      all = 0;
    for (const [u, v, w] of FEELERS) {
      const dx = t0 * u + b * v + x * w,
        dy = t1 * u + b1 * v + y * w,
        dz = t2 * u - y * v + z * w;
      let light = 1;
      for (const q of STEPS) {
        const k = box(pos[o] + x * cell + dx * q * cell, pos[o + 1] + y * cell + dy * q * cell, pos[o + 2] + z * cell + dz * q * cell);
        if (k >= 0) light *= 1 - full[k] * (1 - q / 12);
      }
      sum += light * w;
      all += w;
    }
    open[i] = sum / all;
  }
  // neighbours share what they found, or it would look dappled
  const sum = open.slice(),
    many = new Float32Array(n).fill(1);
  for (const idx of lists)
    for (let t = 0; t < idx.length; t++) {
      const to = idx[t % 3 === 2 ? t - 2 : t + 1];
      sum[idx[t]] += open[to];
      many[idx[t]]++;
    }
  for (let i = 0; i < n; i++) open[i] = sqrt(sum[i] / many[i]);
  return open;
}
