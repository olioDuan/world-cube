// Moving figures are made of hundreds of parts, and asking for each of them separately would take too long. So behind the scenes
// all their models are joined into one, in which every point knows the number of its part, and the graphics card puts it where that part is.
import * as THREE from 'three/webgpu';
import { uniformArray } from 'three/tsl';
import { cards, inked, solid } from './model.js';

// one list out of many
const join = (lists, Kind = lists[0].constructor) => {
  const all = new Kind(lists.reduce((n, l) => n + l.length, 0));
  let from = 0;
  for (const l of lists) {
    all.set(l, from);
    from += l.length;
  }
  return all;
};
// for every point or card the number of its part
const numbers = (heap, size) => join(heap.map(({ drawing, part }) => new Float32Array(drawing.spot.length / size).fill(part)));

// heap: [{ drawing, part }]
function merge(heap) {
  const all = {},
    list = heap.map((one) => one.drawing);
  for (const key of ['spot', 'facing', 'ink', 'tone', 'weave']) all[key] = join(list.map((d) => d[key]));
  // first what gets an outline, of all of them, then the rest
  let before = 0;
  const lined = [],
    plain = [];
  for (const { spot, idx, lines } of list) {
    const moved = Uint32Array.from(idx, (i) => i + before);
    lined.push(moved.subarray(0, lines));
    plain.push(moved.subarray(lines));
    before += spot.length / 4;
  }
  all.idx = join([...lined, ...plain], before < 65535 ? Uint16Array : Uint32Array);
  all.lines = lined.reduce((n, l) => n + l.length, 0);
  return solid(all, numbers(heap, 4));
}
const mergeLights = (heap) =>
  cards(
    heap.reduce((n, { drawing }) => n + drawing.spot.length / 4, 0),
    {
      spot: [join(heap.map(({ drawing }) => drawing.spot)), 4],
      hue: [join(heap.map(({ drawing }) => drawing.hue)), 3],
      part: [numbers(heap, 4), 1],
    },
  );

// roots: the groups in which something moves, with everything already in them. Call update() once per picture, after things have moved
export function createRig(look, roots) {
  const parts = new Map(), // group -> its number
    heaps = new Map(), // what can be drawn together
    group = new THREE.Group(),
    taken = [];
  for (const root of roots)
    root.traverse((mesh) => {
      const { kind, drawing } = mesh.userData;
      if (!kind) return;
      taken.push(mesh);
      if (!drawing) return; // an outline comes with its body
      const model = mesh.parent,
        heap = `${kind} ${mesh.castShadow}`;
      if (!parts.has(model)) parts.set(model, parts.size);
      if (!heaps.has(heap)) heaps.set(heap, []);
      heaps.get(heap).push({ drawing, part: parts.get(model) });
    });
  for (const mesh of taken) mesh.removeFromParent();

  // a place is three rows of four numbers; the fourth row of a matrix would always be 0 0 0 1
  const rows = Array.from({ length: Math.max(1, parts.size) * 3 }, () => new THREE.Vector4()),
    skins = look.rigged(uniformArray(rows, 'vec4')),
    show = (kind, geo, shadow = false) => {
      const mesh = new THREE.Mesh(geo, skins[kind]);
      mesh.castShadow = shadow;
      mesh.frustumCulled = false; // its parts can be anywhere
      if (kind === 'halo') mesh.renderOrder = 7;
      group.add(mesh);
    };
  for (const [name, heap] of heaps) {
    const [kind, shadow] = name.split(' '),
      geo = kind === 'halo' ? mergeLights(heap) : merge(heap);
    show(kind, geo, shadow === 'true');
    if (geo.userData.lines) show('outline', inked(geo));
  }
  group.matrixAutoUpdate = false;

  const walk = (o, seen) => {
    seen &&= o.visible;
    const n = parts.get(o),
      m = o.matrixWorld.elements;
    if (n !== undefined)
      for (let r = 0; r < 3; r++)
        if (seen) rows[n * 3 + r].set(m[r], m[r + 4], m[r + 8], m[r + 12]);
        else rows[n * 3 + r].set(0, 0, 0, 0); // all in one point: nothing to see
    for (const child of o.children) walk(child, seen);
  };
  return {
    group,
    update() {
      for (const root of roots) {
        let seen = true;
        root.traverseAncestors((o) => (seen &&= o.visible));
        walk(root, seen);
      }
    },
  };
}
