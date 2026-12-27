// Working out the shapes of a block takes a second or two, too long to hold a page up. A worker goes through the world's build() and keeps
// the numbers of every make() in the order they come. On the page the same build() runs again, and each make() gets its numbers from that list.
import * as THREE from 'three/webgpu';
import { Builder } from './shapes.js';
import { createLook } from './look.js';

export function pack(draw, cheap) {
  const b = new Builder(cheap);
  draw(b);
  return b.pack();
}

async function drawAll(world, fine) {
  const list = [],
    scene = new THREE.Scene(),
    root = new THREE.Group(),
    make = (draw, shadow, cheap = false) => {
      list.push(pack(draw, cheap));
      return new THREE.Group();
    };
  await world.build({
    look: createLook(world.style, new THREE.DirectionalLight()),
    make,
    sparks: { emit() {}, ping() {} },
    tell() {},
    root,
    scene,
    fine,
    breathe: async () => {},
    still: true,
  });
  return list;
}

// in the worker of a block
export function serve(world) {
  self.onmessage = async ({ data }) => {
    const list = await drawAll(world, data.fine),
      buffers = new Set();
    for (const o of list) for (const d of Object.values(o)) for (const v of Object.values(d || {})) if (v?.buffer) buffers.add(v.buffer);
    self.postMessage(list, [...buffers]);
  };
}

// on the page. Without a worker the answer is null, and the page has to draw for itself. The numbers can be used again as long as the browser has room for them
const kept = new Map();
export function ask(artist, fine) {
  const before = kept.get(artist)?.deref();
  if (before) return before;
  const answer = new Promise((done) => {
    let worker;
    const end = (list) => {
      worker?.terminate();
      if (!list) kept.delete(artist);
      done(list);
    };
    try {
      worker = artist();
      worker.onmessage = ({ data }) => end(data);
      worker.onerror = (e) => {
        e.preventDefault?.();
        end(null);
      };
      worker.postMessage({ fine });
    } catch {
      end(null);
    }
  });
  kept.set(artist, new WeakRef(answer));
  return answer;
}
