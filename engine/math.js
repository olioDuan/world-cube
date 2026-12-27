// Numbers: keeping them in bounds, going from one to another, and chance that comes out the same every time.
export const clamp = (x, low = 0, high = 1) => (x < low ? low : x > high ? high : x);
export const lerp = (from, to, t) => from * (1 - t) + to * t;
const soften = (t) => t * t * (3 - 2 * t);
export const smooth = (from, to, x) => soften(clamp((x - from) / (to - from)));

// a row of numbers between 0 and 1. The same seed gives the same row
export function rng(seed) {
  const stir = (h, by, odd) => Math.imul(h ^ (h >>> by), h | odd);
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let h = stir(state, 15, 1);
    h ^= h + stir(h, 7, 61);
    return ((h ^ (h >>> 14)) >>> 0) / 2 ** 32;
  };
}

// hills: every whole point of the plane has a height of its own, and between them the ground runs smoothly
const height = (x, y) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
};
export function noise(x, y) {
  const west = Math.floor(x),
    south = Math.floor(y),
    east = soften(x - west);
  const near = lerp(height(west, south), height(west + 1, south), east),
    far = lerp(height(west, south + 1), height(west + 1, south + 1), east);
  return lerp(near, far, soften(y - south));
}
// hills with smaller hills on them
export const fbm = (x, y) => 0.55 * noise(x, y) + 0.3 * noise(2.1 * x + 7, 2.1 * y + 3) + 0.15 * noise(4.3 * x + 1, 4.3 * y + 9);
