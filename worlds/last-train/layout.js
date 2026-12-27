// Where everything stands, and the ways people and trains take.
import * as THREE from 'three/webgpu';
export const S = 7.4,
  H = 7.8,
  CY = -4.35,
  CZ = 6.35,
  R = 1.95; // half the width, the height; the tunnel: how deep, how far forward, how wide
export const SHOP = [-1.55, 0.14, -1.95]; // everything in shop.js is measured from here
export const SEATS = [-2.0, -1.25, -0.5, 0.25].map((x) => ({ x: SHOP[0] + x, y: 0.67, z: SHOP[2] + 2.55 })),
  BOWL = { y: SHOP[1] + 0.83, z: SHOP[2] + 2.0 };
export const STAIRS = { x0: -4.6, x1: -2.55, z: 4.56, w: 0.44, deep: 1.15 }; // from the bottom, x0, up to the street at x1
const path = (P) =>
  new THREE.CatmullRomCurve3(
    P.map((p) => new THREE.Vector3(...p)),
    false,
    'centripetal',
  );
export const wayIn = (seat, side = 0) =>
  path([
    [STAIRS.x0 + 0.1, -0.98, STAIRS.z + side],
    [STAIRS.x0 + 0.35, -0.95, STAIRS.z + side],
    [STAIRS.x1 - 0.1, 0.12, STAIRS.z + side],
    [-2.2, 0.17, 4.5 + side],
    [-1.75 + side, 0.17, 4.1],
    [-1.7 + side, 0.03, 3.75],
    [-1.65 + side, 0.03, 2.4],
    [-1.65 + side, 0.17, 2.0],
    [SEATS[seat].x, 0.17, 1.45],
    [SEATS[seat].x, 0.17, 1.12],
  ]);
// round the shop: x to the right of the picture, y, z towards the viewer; turned into the block's own directions
const Q = Math.SQRT1_2,
  air = [
    [3.4, -4.15, 11.4],
    [7.4, -2.6, 9.6],
    [10.2, 0.4, 4.6],
    [10.6, 3.3, -2.6],
    [7.2, 5.4, -8.4],
    [0.4, 6.4, -10.4],
    [-6.4, 5.4, -9.9],
    [-10.6, 2.0, -7.6],
    [-11.8, -1.8, -5.2],
    [-11.4, -4.0, -2.75],
  ].map(([x, y, z]) => [(x + z) * Q, y, (z - x) * Q]);
export const LINE = new THREE.CatmullRomCurve3(
  [[-8.6, CY, CZ], [-5.6, CY, CZ], [-2.8, CY, CZ], [0, CY, CZ], [2.8, CY, CZ], [5.6, CY, CZ], [8.4, CY, CZ], ...air].map(
    (p) => new THREE.Vector3(...p),
  ),
  true,
  'centripetal',
);
