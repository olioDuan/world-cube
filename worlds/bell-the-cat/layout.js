// Where everything stands. Two frames are in use: the block's own (x, z, sides 0..3 look along +z, +x, -z, -x), and the cat's:
// turned by 45 degrees, so that x runs to the right of the picture and z towards the viewer.
import { fbm, smooth } from '../../engine/math.js';
export { rng, lerp, smooth, clamp, noise, fbm } from '../../engine/math.js';

export const S = 8,
  H = 7.9,
  TOP = 0.1,
  TURN = Math.PI / 4,
  SHIFT = 1.8; // half the width, the height, where the ground lies, how the cat's frame is turned
const Q = Math.SQRT1_2;
export const toBlock = (x, z) => [(x + z) * Q + SHIFT, (z - x) * Q],
  toCat = (x, z) => [(x - SHIFT - z) * Q, (x - SHIFT + z) * Q]; // SHIFT: she lies over to one side, so that her tail hangs down

// the ground gives way under the cat and swells round her. In the cat's frame
export function ground(x, z) {
  const q = Math.hypot((x - 0.4) / 5.0, (z + 1.5) / 2.9),
    u = (q - 1.06) / 0.17;
  return TOP + 0.13 * Math.exp(-u * u) - 0.1 * (1 - smooth(0.7, 1, q)) + (fbm(x * 0.7 + 40, z * 0.7 + 40) - 0.5) * 0.16;
}
export const HOLE_A = [-6.0, 0.95],
  HOLE_B = [3.5, 3.5],
  HOLE_C = [0.9, -5.5],
  MOUTH = 0.66; // where the mice come up and go down again

// rooms: f side, s along it, y floor, blobs [s, y, r] whose union is the room
export const ROOMS = [
  {
    f: 0,
    y: -3.6,
    blobs: [
      [-1.75, -2.85, 1.2],
      [0.45, -2.65, 1.45],
      [2.6, -2.95, 1.1],
    ],
  },
  { f: 1, y: -2.7, blobs: [[-3.1, -1.98, 1.12]] },
  { f: 1, y: -4.05, blobs: [[-0.75, -3.35, 1.08]] },
  { f: 1, y: -3.5, blobs: [[3.95, -2.72, 1.22]] },
  {
    f: 2,
    y: -3.55,
    blobs: [
      [0.4, -2.5, 1.6],
      [2.4, -2.85, 1.0],
    ],
  },
  { f: 2, y: -2.2, blobs: [[-3.4, -1.75, 0.8]] },
  {
    f: 0,
    y: -7.1,
    blobs: [
      [-3.3, -6.25, 1.25],
      [-1.35, -6.4, 1.15],
    ],
  },
  { f: 0, y: -6.85, blobs: [[2.75, -6.0, 1.25]] },
  { f: 1, y: -7.0, blobs: [[-2.75, -6.15, 1.25]] },
  {
    f: 1,
    y: -7.05,
    blobs: [
      [1.7, -6.1, 1.4],
      [3.7, -6.35, 1.05],
    ],
  },
  {
    f: 2,
    y: -7.05,
    blobs: [
      [-1.9, -6.15, 1.3],
      [0.1, -6.4, 1.1],
    ],
  },
  { f: 3, y: -7.0, blobs: [[-0.2, -6.1, 1.35]] },
  { f: 3, y: -3.4, blobs: [[-1.9, -2.6, 1.3]] },
  { f: 3, y: -3.75, blobs: [[2.3, -3.0, 1.15]] },
];
