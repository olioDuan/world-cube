// Where things go.
import * as THREE from 'three/webgpu';

const { PI } = Math;

// a place: where, turned how far (ry first, because most things only turn round themselves), how large
export function at(x, y, z, ry = 0, size = 1, rx = 0, rz = 0) {
  const place = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz));
  return place.scale(new THREE.Vector3().setScalar(size)).setPosition(x, y, z);
}

// from the front of the block, side 0, to side f
export const faceTurn = (f) => new THREE.Matrix4().makeRotationY(f * 0.5 * PI);

// everything that `draw` draws with b lands in `place`, seen from wherever b is already
export function within(b, place, draw) {
  const outside = b.here;
  b.here = outside.clone().multiply(place);
  draw();
  b.here = outside;
}

// puts a thing on another one, so that the two move together
export const hang = (thing, on, x = 0, y = 0, z = 0) => {
  on.add(thing);
  thing.position.set(x, y, z);
  return thing;
};

// from one direction to another, the short way round
export const veer = (from, to, k) => {
  const way = (to - from) / (2 * PI);
  return from + (way - Math.round(way)) * 2 * PI * k;
};
