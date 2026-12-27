// What flies through the air for a second and is gone.
// The page only says how each of them starts. Where it is after that is worked out on the graphics card, from its age.
import * as THREE from 'three/webgpu';
import {
  Fn,
  attribute,
  cameraProjectionMatrix,
  cameraViewMatrix,
  cos,
  dot,
  exp,
  float,
  length,
  min,
  mix,
  select,
  sin,
  smoothstep,
  sqrt,
  uniform,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { cards } from './model.js';

const SHAPES = ['star', 'dot', 'ring', 'paper', 'petal', 'puff'],
  // four numbers each: place + size, speed + fall, colour + shape, start + life + angle + spin, and in `manner` what it does with its size and strength
  KEYS = ['origin', 'speed', 'dye', 'span', 'manner'],
  dyes = new Map(),
  dye = (name) => {
    if (!dyes.has(name)) dyes.set(name, [...new THREE.Color(name)]);
    return dyes.get(name);
  },
  around = (mid, spread) => mid * (1 - spread + 2 * spread * Math.random()),
  off = (size) => (Math.random() - 0.5) * size;

function paint(clock) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    [origin, speed, colour, span, manner] = KEYS.map((key) => attribute(key, 'vec4')),
    corner = attribute('position', 'vec3').xy,
    age = clock.sub(span.x),
    t = age.div(span.y.max(0.0001)),
    alive = t.lessThan(1),
    opens = manner.x.greaterThan(0); // it grows until it is gone; the others pop up and shrink
  m.vertexNode = Fn(() => {
    // the air slows everything down, and what falls ends up falling at one speed
    const worn = exp(age.negate()).oneMinus(),
      drop = vec3(0, speed.w, 0),
      place = origin.xyz.add(speed.xyz.add(drop).mul(worn)).sub(drop.mul(age)),
      size = select(opens, origin.w.add(manner.x.mul(age)), origin.w.mul(min(age.mul(10), 1)).mul(t.pow(3).oneMinus())),
      a = span.z.add(span.w.mul(age)),
      turned = vec2(corner.x.mul(cos(a)).sub(corner.y.mul(sin(a))), corner.x.mul(sin(a)).add(corner.y.mul(cos(a))));
    return cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(place, 1)).add(vec4(turned.mul(select(alive, size, 0)), 0, 0)));
  })();

  const p = varying(corner),
    shape = varying(colour.w),
    tint = varying(colour.xyz),
    power = varying(manner.y.mul(select(opens, t.mul(t).oneMinus(), t.oneMinus().mul(4).min(1)))),
    q = p.abs(),
    r = length(p),
    is = (name) => shape.sub(SHAPES.indexOf(name)).abs().lessThan(0.5),
    inside = (level, blur = 0.08) => smoothstep(-blur, 0, level); // level: above 0 inside the shape
  const outline = {
    star: inside(float(1.06).sub(sqrt(q.x).add(sqrt(q.y))), 0.12),
    dot: inside(float(0.4).sub(r)).add(r.oneMinus().max(0).pow(2.4).mul(0.6)),
    ring: inside(float(0.09).sub(r.sub(0.86).abs()), 0.05),
    paper: inside(min(float(0.62).sub(q.x), float(0.8).sub(q.y)), 0.02),
    petal: inside(length(p.mul(vec2(1, 1.9))).oneMinus()),
    puff: inside(float(0.98).sub(r), 0.06),
  };
  m.opacityNode = Fn(() =>
    SHAPES.reduce((rest, name) => select(is(name), outline[name], rest), float(0))
      .clamp(0, 1)
      .mul(power),
  )();
  m.colorNode = Fn(() => {
    const white = select(is('star'), inside(float(0.42).sub(r), 0.22), select(is('dot'), inside(float(0.26).sub(r)), 0)),
      written = q.x.lessThan(0.42).and(sin(p.y.mul(17)).greaterThan(0.55)), // lines on the paper
      below = dot(p, vec2(0.5, -0.8)).greaterThan(0.12), // the dark side of a puff
      dark = is('paper').and(written).or(is('puff').and(below));
    return mix(tint, vec3(1), white.mul(0.85)).mul(select(dark, vec3(0.62, 0.66, 0.78), vec3(1)));
  })();
  return m;
}

export function createSparks(room = 700) {
  const numbers = KEYS.map(() => new Float32Array(room * 4)),
    clock = uniform(0),
    geo = cards(room, Object.fromEntries(KEYS.map((key, i) => [key, [numbers[i], 4]]))),
    mesh = new THREE.Mesh(geo, paint(clock));
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  mesh.visible = false;
  let next = 0,
    end = 0; // when the last of them is gone

  const start = (...values) => {
    values.forEach((four, i) => numbers[i].set(four, next * 4));
    next = (next + 1) % room;
    end = Math.max(end, values[3][0] + values[3][1]);
    for (const key of KEYS) geo.attributes[key].needsUpdate = true;
    mesh.visible = true;
  };
  return {
    mesh,
    // at: where. n: how many. out: how fast they fly apart, up: how fast they rise, fall: how fast they come down again.
    // box: they start anywhere in a box this wide, ring: on a circle this wide. grow: how much larger they get in a second. power: 0 to 1, how solid
    emit({
      at: [x, y, z],
      shape = 'star',
      size = 0.12,
      color = '#fff',
      n = 1,
      life = 1,
      out = 1,
      up = 0,
      fall = 0,
      box = 0,
      ring = 0,
      grow = 0,
      spin = 2,
      power = 1,
    }) {
      const kinds = [].concat(color);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 2 * Math.PI,
          rise = Math.random() * 2 - 1, // as many up as down, spread evenly over a ball
          flat = Math.sqrt(1 - rise * rise),
          fast = out * around(0.82, 0.46),
          wide = ring * around(1, 0.08);
        start(
          [x + Math.cos(a) * wide + off(box), y + off(box * 0.6), z + Math.sin(a) * wide + off(box), size * around(1, 0.4)],
          [Math.cos(a) * flat * fast, rise * fast + up * around(0.95, 0.36), Math.sin(a) * flat * fast, fall],
          [...dye(kinds[Math.floor(Math.random() * kinds.length)]), SHAPES.indexOf(shape)],
          [clock.value, life * around(1, 0.35), spin ? Math.random() * 2 * Math.PI : 0, off(2 * spin)],
          [grow, power, 0, 0],
        );
      }
    },
    // a ring that stays where it is and opens
    ping([x, y, z], color, size = 1, life = 0.6) {
      start(
        [x, y, z, size * 0.15],
        [0, 0, 0, 0],
        [...dye(color), SHAPES.indexOf('ring')],
        [clock.value, life, 0, 0],
        [size / life, 1, 0, 0],
      );
    },
    update(dt) {
      if (!mesh.visible) return;
      clock.value += dt;
      if (clock.value < end) return;
      mesh.visible = false; // nothing in the air: the clock goes back to the beginning, so that it never gets too large to be exact
      clock.value = end = 0;
    },
  };
}
