// Models: what the pencil has written down becomes something that three.js can show.
import * as THREE from 'three/webgpu';

const CARD = new THREE.PlaneGeometry(2, 2);

// n little cards that turn to the viewer; `each` holds the numbers that every card has for itself, `name: [array, size]`
export function cards(n, each) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.instanceCount = n;
  geo.index = CARD.index;
  geo.attributes.position = CARD.attributes.position;
  for (const [name, [array, size]] of Object.entries(each)) geo.attributes[name] = new THREE.InstancedBufferAttribute(array, size);
  return geo;
}

// a drawing, see pack() in shapes.js. `part`: which part of a rig every point belongs to
export function solid({ spot, facing, ink, tone, weave, idx, lines, ball }, part) {
  const geo = new THREE.BufferGeometry();
  Object.assign(geo.attributes, {
    position: new THREE.BufferAttribute(spot, 4, true),
    facing: new THREE.BufferAttribute(facing, 2, true),
    ink: new THREE.BufferAttribute(ink, 4, true),
    tone: new THREE.BufferAttribute(tone, 4, true),
    weave: new THREE.BufferAttribute(weave, 2, true),
    ...(part && { part: new THREE.BufferAttribute(part, 1) }),
  });
  geo.attributes.made = geo.attributes.position; // the fourth number, which three.js does not expect there
  geo.index = new THREE.BufferAttribute(idx, 1);
  geo.userData.lines = lines;
  geo.boundingSphere = ball ? new THREE.Sphere(new THREE.Vector3(...ball), ball[3] + 0.1) : null;
  return geo;
}
// the same points and triangles once more for the ink. Nothing is copied: it only stops where those without an outline begin
export function inked(geo) {
  const line = new THREE.BufferGeometry();
  Object.assign(line, { attributes: geo.attributes, index: geo.index, boundingSphere: geo.boundingSphere });
  line.setDrawRange(0, geo.userData.lines);
  return line;
}

// one group with up to four things in it: body, outline, flame, halo. `drawing`: what rig.js needs to join it with others
export function unpack(look, { solid: skin, fires, lights }, shadow = true) {
  const model = new THREE.Group(),
    show = (kind, geo, drawing) => {
      const mesh = new THREE.Mesh(geo, look[kind]);
      Object.assign(mesh.userData, { kind, drawing });
      model.add(mesh);
      return mesh;
    };
  if (skin) {
    const geo = solid(skin);
    show('body', geo, skin).castShadow = shadow;
    if (skin.lines) show('outline', inked(geo));
  }
  if (fires) show('flame', solid(fires), fires);
  if (lights) {
    const halo = show('halo', cards(lights.spot.length / 4, { spot: [lights.spot, 4], hue: [lights.hue, 3] }), lights);
    halo.frustumCulled = false;
    halo.renderOrder = 7;
  }
  return model;
}
