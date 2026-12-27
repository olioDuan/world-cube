// What things are made of. The name you give a thing says it: wood has a grain, stone has specks and cracks, metal shines.
// Every material is a mix of four drawings that lie side by side in one small picture, and look.js lays them over the colour, up close as well as from afar.
import * as THREE from 'three/webgpu';

const SIZE = 256;
// how much a material has of each drawing: blotches, fibres, specks, cracks. How often the picture repeats in one step along a thing and across it.
// gloss: how much of the sky it throws back. bumpy: how much the light catches on it. solid: painted from two sides, for forms without a long side
const STUFF = [
  { names: 'glow ink dark nose', blot: 0, fibre: 0, speck: 0, crack: 0, along: 1, across: 1, gloss: 0, bumpy: 0 },
  {
    names: 'wood bark pencil shelf stool pole board gate basket',
    blot: 0.1,
    fibre: 0.24,
    speck: 0.05,
    crack: 0,
    along: 0.3,
    across: 1.15,
    gloss: 0.05,
    bumpy: 0.22,
  },
  { names: 'tile roof', blot: 0.18, fibre: 0.07, speck: 0.14, crack: 0, along: 0.9, across: 1.1, gloss: 0.15, bumpy: 0.16 },
  { names: 'stone brick shell bone', blot: 0.1, fibre: 0, speck: 0.12, crack: 0.12, along: 0.75, across: 0.75, gloss: 0, bumpy: 0.3 },
  { names: 'clay pot jar soil', blot: 0.12, fibre: 0.05, speck: 0.12, crack: 0, along: 0.8, across: 0.8, gloss: 0.12, bumpy: 0.25 },
  {
    names: 'metal rail gold pipe can gas bin meter valve train body radio tyre',
    blot: 0.06,
    fibre: 0.05,
    speck: 0.04,
    crack: 0,
    along: 0.3,
    across: 0.9,
    gloss: 0.36,
    bumpy: 0.04,
  },
  {
    names: 'cloth strap bag rug seat straw rope',
    blot: 0.08,
    fibre: 0.13,
    speck: 0.08,
    crack: 0,
    along: 0.55,
    across: 1.5,
    gloss: 0,
    bumpy: 0.24,
  },
  {
    names: 'wall sign poster paper paint',
    blot: 0.07,
    fibre: 0.02,
    speck: 0.07,
    crack: 0.05,
    along: 0.42,
    across: 0.42,
    gloss: 0,
    bumpy: 0.12,
  },
  { names: 'earth road', blot: 0.2, fibre: 0, speck: 0.16, crack: 0.1, along: 0.42, across: 0.42, gloss: 0, bumpy: 0.2, solid: 1 },
  { names: 'cheese dough', blot: 0.11, fibre: 0, speck: 0.09, crack: 0, along: 0.45, across: 0.45, gloss: 0.05, bumpy: 0.16, solid: 1 },
  {
    names: 'fur cat fox plume',
    blot: 0.035,
    fibre: 0.045,
    speck: 0.03,
    crack: 0,
    along: 0.8,
    across: 0.8,
    gloss: 0,
    bumpy: 0.02,
    solid: 1,
  },
  {
    names: 'leaf petal leek stem bamboo veg fine',
    blot: 0.05,
    fibre: 0.08,
    speck: 0,
    crack: 0,
    along: 0.6,
    across: 1.4,
    gloss: 0.04,
    bumpy: 0.1,
  },
];
const numbers = new Map(STUFF.flatMap(({ names }, i) => names.split(' ').map((name) => [name, i])));
export const stuffOf = (name) => numbers.get(name) ?? 0;
// the table for the graphics card
export const RECIPES = [
  STUFF.map((s) => new THREE.Vector4(s.blot, s.fibre, s.speck, s.crack)),
  STUFF.map((s) => new THREE.Vector4(s.along, s.across, s.gloss, s.bumpy)),
];
export const SOLID = STUFF.map((s) => s.solid || 0);

// ---- the picture. It can be laid edge to edge without a seam
const chance = (x, y, n) => {
  let h = Math.imul(x + 71 * n, 0x1f123bb5) ^ Math.imul(y + 37 * n, 0x5f356495);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
};
// soft hills, nx by ny of them from edge to edge
const hills = (u, v, nx, ny, n) => {
  const x = u * nx,
    y = v * ny,
    i = Math.floor(x),
    j = Math.floor(y),
    a = (x - i) ** 2 * (3 - 2 * (x - i)),
    b = (y - j) ** 2 * (3 - 2 * (y - j)),
    at = (p, q) => chance((((i + p) % nx) + nx) % nx, (((j + q) % ny) + ny) % ny, n);
  return (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b;
};
// how far it is to the border between two cells, n by n cells
const border = (u, v, n) => {
  const x = u * n,
    y = v * n;
  let one = 9,
    two = 9;
  for (let j = -1; j < 2; j++)
    for (let i = -1; i < 2; i++) {
      const p = Math.floor(x) + i,
        q = Math.floor(y) + j,
        [c, d] = [((p % n) + n) % n, ((q % n) + n) % n],
        far = Math.hypot(p + chance(c, d, 5) - x, q + chance(c, d, 6) - y);
      if (far < one) [one, two] = [far, one];
      else if (far < two) two = far;
    }
  return two - one;
};
// after this every value comes up equally often, so 0.1 is always the darkest tenth
function even(list) {
  const BINS = 2048,
    count = new Uint32Array(BINS + 1),
    lo = list.reduce((a, b) => Math.min(a, b), Infinity),
    hi = list.reduce((a, b) => Math.max(a, b), -Infinity),
    bin = (v) => 1 + Math.floor(((v - lo) / (hi - lo)) * (BINS - 1));
  for (const v of list) count[bin(v)]++;
  for (let i = 1; i <= BINS; i++) count[i] += count[i - 1];
  return list.map((v) => count[bin(v)] / list.length);
}
let picture = null;
export function grain() {
  if (picture) return picture;
  const n = SIZE * SIZE,
    [blots, fibres, specks, cracks] = Array.from({ length: 4 }, () => new Float32Array(n));
  for (let i = 0; i < n; i++) {
    const u = (i % SIZE) / SIZE,
      v = Math.floor(i / SIZE) / SIZE,
      push = hills(u, v, 5, 5, 1) - 0.5,
      pull = hills(u, v, 5, 5, 2) - 0.5,
      [a, b] = [u + 0.12 * push, v + 0.12 * pull];
    blots[i] = 0.55 * hills(a, b, 5, 5, 3) + 0.3 * hills(a, b, 11, 11, 4) + 0.15 * hills(u, v, 27, 27, 5);
    fibres[i] = 0.62 * hills(u, v + 0.05 * push, 3, 22, 6) + 0.38 * hills(u, v + 0.05 * push, 7, 52, 7);
    specks[i] = 0.7 * hills(u, v, 47, 47, 8) + 0.3 * hills(u, v, 90, 90, 9);
    cracks[i] = Math.min(1, border(u + 0.03 * push, v + 0.03 * pull, 6));
  }
  const four = [even(blots), even(fibres), even(specks), cracks],
    data = new Uint8Array(n * 4);
  for (let i = 0; i < n * 4; i++) data[i] = 255 * four[i % 4][i >> 2];
  picture = new THREE.DataTexture(data, SIZE, SIZE);
  Object.assign(picture, {
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    magFilter: THREE.LinearFilter,
    minFilter: THREE.LinearMipmapLinearFilter,
    generateMipmaps: true,
    anisotropy: 2,
    needsUpdate: true,
  });
  return picture;
}
