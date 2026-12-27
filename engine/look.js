// How everything is painted: colours with the marks of what a thing is made of, a brushed edge between light and shade, an ink line round each thing, lamps that light in rings.
import * as THREE from 'three/webgpu';
import {
  Fn,
  If,
  attribute,
  cameraPosition,
  cameraProjectionMatrix,
  cameraViewMatrix,
  dFdx,
  dFdy,
  dot,
  length,
  max,
  min,
  mix,
  modelWorldMatrix,
  normalize,
  output,
  positionGeometry,
  positionWorld,
  sRGBTransferOETF,
  select,
  shadow,
  sin,
  smoothstep,
  texture,
  uniform,
  uniformArray,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { FLAME, REACH, WEAVE } from './shapes.js';
import { RECIPES, SOLID, grain } from './grain.js';

// what a world gets for everything its own style leaves out
export const PLAIN = {
  size: 5, // from the middle of the block to its side
  ink: 0.03, // how thick the outline is
  inkColor: '#2d2136',
  sun: [-0.42, 0.78, 0.46], // the way to the sun
  key: '#fff6e6', // sunlight
  tint: '#a99ccb', // what shade does to a colour
  fill: '#4b4668', // what the viewer brings along, so that you can still make things out in the shade
  rim: ['#ffe9c4', 0.42], // a bright brim round everything: colour, strength
  shade: ['#2f2d55', 0.3], // what the block throws on the page: colour, strength
  ramp: [0.12, 0.05, 0.8], // from shade to light: at which angle, how gradually, and from where on it shines
  light: 0.12, // how much it shines there
  paint: 0.12, // how unsteady the hand is that paints this border
  glow: 1.15, // how much lamps count
  sky: '#fff6e6', // what shines in metal and glaze
  nook: '#7d6a9c', // what is left of the light in the narrowest corners
};

// light laid over a picture: it brightens dark things a lot and bright ones a little, and never burns out
const SCREEN = {
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcColorFactor,
  blendSrcAlpha: THREE.OneFactor,
  blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
};
const LAMPS = 11,
  RINGS = 4,
  rgb = (name) => vec3(...new THREE.Color(name)),
  square = (v) => v.mul(v),
  within01 = (v) => v.clamp(0, 1);

// Colours are worked out in amounts of light and have to be turned into what a screen wants. Every material does that itself, at the very end,
// and draws straight on the page. three.js would draw everything into a picture of its own first and turn that over, which takes three times the memory
export const forScreen = (material) => {
  material.outputNode ??= vec4(sRGBTransferOETF(output.rgb), output.a);
  return material;
};

export function createLook(style, sun) {
  const st = { ...PLAIN, ...style },
    [edge, soft, high] = st.ramp,
    U = { time: uniform(0), ink: uniform(st.ink), grow: uniform(99), lift: uniform(0) };

  // ---- lamps. Worlds set `at`, `color`, `power` and `reach`; light() hands them to the graphics card, eight numbers for each
  const lamps = Array.from({ length: LAMPS }, () => ({
      at: new THREE.Vector3(0, -99, 0),
      color: new THREE.Color('#fff'),
      power: 0,
      reach: 1,
    })),
    spots = lamps.map(() => new THREE.Vector4(0, -99, 0, 1)),
    beams = lamps.map(() => new THREE.Vector4()),
    light = () =>
      lamps.forEach(({ at, color, power, reach }, i) => {
        spots[i].set(at.x, at.y, at.z, reach);
        beams[i].set(color.r, color.g, color.b, power);
      }),
    spotOf = uniformArray(spots, 'vec4'),
    beamOf = uniformArray(beams, 'vec4');
  // light that falls off in steps, the way a painter lays one colour over the last
  const stepped = (v) => {
    const u = v.mul(RINGS);
    return u
      .floor()
      .add(smoothstep(0.43, 0.57, u.fract()))
      .div(RINGS);
  };
  const lamplight = Fn(([P, N]) => {
    const sum = vec3(0).toVar();
    for (let i = 0; i < LAMPS; i++) {
      const spot = spotOf.element(i),
        way = spot.xyz.sub(P).toVar(),
        apart = dot(way, way).toVar();
      // most lamps are too far away to matter
      If(apart.lessThan(spot.w.mul(spot.w)), () => {
        const beam = beamOf.element(i),
          far = apart.sqrt().max(0.001),
          turned = dot(N, way).div(far).add(1).div(2), // how much of the surface looks towards it
          near = far.div(spot.w).oneMinus();
        sum.addAssign(beam.xyz.mul(stepped(within01(near.mul(turned).mul(beam.w)))));
      });
    }
    return sum.mul(st.glow);
  });

  // ---- a surface: first all the light that arrives, then the colour once
  const toSun = vec3(...new THREE.Vector3(...st.sun).normalize()),
    shade = shadow(sun),
    open = smoothstep(0.18, 0.82, shade);
  // sixteen bits are fine enough for shadows this size, and half as much to carry
  const { setupRenderTarget } = shade;
  shade.setupRenderTarget = (...how) => {
    const made = setupRenderTarget.apply(shade, how);
    made.depthTexture.type = THREE.UnsignedShortType;
    return made;
  };
  // ---- what a thing is made of, see grain.js. Everything has a hard edge, the way a brush leaves it, and fades by itself where it would get too small to see
  const sheet = grain(),
    recipes = RECIPES.map((rows) => uniformArray(rows, 'vec4')),
    solids = uniformArray(SOLID, 'float'),
    // 1 for the lightest part of a drawing, -1 for the darkest, 0 in between
    marks = (v, dark, light, blur) => smoothstep(light - blur, light + blur, v).sub(smoothstep(dark - blur, dark + blur, v).oneMinus());
  const grained = (base, { weave, flat, top, much, how, bend }) => {
    // seen from the side or from above. How fast the place changes from one dot to the next has to be asked before that is decided, or a seam would show
    const above = top.greaterThan(0.5),
      choose = (f) => select(above, f(flat), f(weave)).mul(how.xy).toVar(),
      place = choose((v) => v),
      [dx, dy] = [choose(dFdx), choose(dFdy)],
      from = (scale, off) => texture(sheet, place.mul(scale).add(off)).grad(dx.mul(scale), dy.mul(scale)),
      near = from(1, 0).toVar(),
      far = from(0.27, 0.37).toVar(),
      amount = marks(far.r, 0.3, 0.72, 0.025)
        .mul(much.x)
        .add(marks(near.r, 0.24, 0.8, 0.03).mul(much.x).mul(0.6))
        .add(marks(near.g, 0.2, 0.84, 0.06).mul(much.y))
        .add(marks(near.b, 0.05, 0.95, 0.025).mul(much.z))
        .sub(smoothstep(0.012, 0.05, near.a).oneMinus().mul(much.w))
        .add(bend.mul(0.36)); // edges are worn, and lighter for it
    return {
      // dark places lean towards blue, light ones towards yellow
      dye: base
        .mul(
          amount
            .mul(vec3(1, 1.04, 0.84))
            .add(1)
            .max(0.2),
        )
        .toVar(),
      rough: far.r.sub(0.5).mul(1.1).add(near.r.sub(0.5).mul(0.5)).add(near.g.sub(0.5).mul(0.4)).toVar(),
    };
  };
  const painted = (base, P, N, made) => {
    const { dye, rough } = grained(base, made),
      { open: free, how } = made,
      seen = normalize(cameraPosition.sub(P)),
      facing = dot(N, seen).toVar(),
      sunny = dot(N, toSun)
        .add(rough.mul(how.w.add(st.paint * 0.4)))
        .toVar(),
      above = (level) => smoothstep(level - soft, level + soft, sunny).mul(open),
      day = above(edge).toVar(),
      lamp = lamplight(P, N).toVar(),
      back = N.mul(facing.mul(2)).sub(seen), // where the eye looks after it has bounced off
      sky = smoothstep(0.46, 0.58, back.y.add(rough.mul(0.12)))
        .mul(0.55)
        .add(
          smoothstep(0.93, 0.95, dot(back, toSun).add(rough.mul(0.04)))
            .mul(day)
            .mul(1.4),
        )
        .mul(how.z)
        .mul(free),
      viewer = mix(0.4, 1, smoothstep(0.42, 0.5, facing.add(N.y.div(4)))).mul(day.oneMinus()),
      brim = smoothstep(0.62, 0.66 + soft, facing.max(0).oneMinus())
        .mul(N.y.add(1))
        .mul(st.rim[1] / 2);
    const arrives = mix(rgb(st.tint), rgb(st.key), day)
      .add(above(high).mul(st.light))
      .add(rgb(st.fill).mul(viewer))
      .add(lamp.mul(0.75))
      .add(rgb(st.rim[0]).mul(brim))
      .mul(mix(rgb(st.nook), vec3(1), free.add(day.mul(0.12)).min(1)));
    // lamps and edges show a little on black things, too
    return dye
      .mul(arrives)
      .add(mix(rgb(st.sky), dye.mul(1.6), 0.45).mul(sky))
      .add(lamp.mul(0.05))
      .add(rgb(st.rim[0]).mul(brim).mul(0.12));
  };

  // ---- the four materials. `rows`: the places of a rig, see rig.js; without them a model goes by its own mesh
  function materials(rows) {
    const part = rows && attribute('part', 'float').toInt().mul(3),
      place = (v) => (rows ? vec3(...[0, 1, 2].map((r) => dot(rows.element(part.add(r)), v))) : modelWorldMatrix.mul(v).xyz),
      move = (p) => (rows ? place(vec4(p, 1)) : p),
      // unfolded again, see pressed() in shapes.js
      ink = attribute('ink', 'vec4'),
      point = positionGeometry.mul(square(ink.w.mul(127)).div(REACH)),
      flat = attribute('facing', 'vec2'),
      deep = flat.x.abs().add(flat.y.abs()).oneMinus(),
      corner = vec2(flat.yx.abs().oneMinus()).mul(select(flat.greaterThanEqual(0), vec2(1), vec2(-1))),
      facing = normalize(vec3(select(deep.lessThan(0), corner, flat), deep)),
      raw = varying(normalize(place(vec4(facing, 0)))),
      N = normalize(raw),
      // material and light in one number
      packed = attribute('made', 'vec4')
        .w.mul(32767 / 32)
        .add(0.5)
        .floor(),
      stuff = packed.div(64).floor(),
      made = {
        weave: varying(attribute('weave', 'vec2').mul(WEAVE)),
        flat: varying(point.xz),
        top: varying(smoothstep(0.5, 0.75, facing.y.abs()).mul(solids.element(stuff.toInt()))),
        much: varying(recipes[0].element(stuff.toInt())),
        how: varying(recipes[1].element(stuff.toInt())),
        open: varying(square(packed.sub(stuff.mul(64)).div(63))),
        bend: smoothstep(0.12, 0.26, length(raw).oneMinus()),
      },
      tone = attribute('tone', 'vec4'),
      base = square(tone.xyz),
      P = positionWorld;

    const body = new THREE.MeshBasicNodeMaterial();
    body.positionNode = move(point);
    body.colorNode = Fn(() => mix(painted(base, P, N, made), base.mul(1.1), tone.w))();

    // the line: the thing once more in one colour, a little fatter, and only the far side of it
    const outline = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide });
    outline.positionNode = move(point.add(ink.xyz.mul(U.ink)));
    outline.colorNode = rgb(st.inkColor);

    // a flame bends more the higher it gets. ink holds how high a point is, a number of its own, how tall the flame is
    const flame = new THREE.MeshBasicNodeMaterial({}),
      beat = U.time.mul(7).add(ink.y.mul(40)),
      sway = sin(
        vec3(
          beat.add(ink.x.mul(3)),
          beat.mul(1.3),
          beat
            .mul(0.8)
            .add(ink.x.mul(2.5))
            .add(Math.PI / 2),
        ),
      );
    flame.positionNode = move(
      point.add(
        sway
          .mul(vec3(0.34, 0.3, 0.3))
          .mul(ink.x)
          .mul(ink.z.mul(FLAME)),
      ),
    );
    flame.colorNode = Fn(() => {
      const heart = smoothstep(0.57, 0.66, dot(N, normalize(cameraPosition.sub(P))));
      return mix(base, vec3(1), heart.mul(0.78));
    })();

    // light in the air: a card that turns to the viewer and comes a little towards him
    const halo = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, ...SCREEN }),
      spot = attribute('spot', 'vec4'),
      card = attribute('position', 'vec3').xy;
    halo.vertexNode = Fn(() => {
      const long = (axis) => length(place(vec4(axis, 0))),
        flicker = sin(U.time.mul(6).add(spot.x.mul(31)))
          .mul(0.05)
          .add(1),
        size = spot.w.mul(flicker).mul(min(long(vec3(1, 0, 0)), long(vec3(0, 1, 0)))),
        seen = cameraViewMatrix.mul(vec4(place(vec4(spot.xyz, 1)), 1));
      return cameraProjectionMatrix.mul(seen.add(vec4(vec3(card, 0.4).mul(size), 0)));
    })();
    const strong = length(varying(card)).oneMinus().max(0).pow(2.3).mul(0.62);
    halo.outputNode = vec4(sRGBTransferOETF(varying(attribute('hue', 'vec3'))).mul(strong), strong);
    return { body, outline, flame, halo };
  }

  // the shadow on the page under the block, softer and paler the higher it floats. There is no floor, only this
  function floor() {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }),
      over = positionWorld.xz.abs().sub(st.size - 1.6),
      off = length(max(over, 0)).add(max(over.x, over.y).min(0)),
      dark = smoothstep(-2.6, 3, off.add(U.lift.mul(1.2))).oneMinus();
    m.colorNode = rgb(st.shade[0]);
    m.opacityNode = square(dark)
      .mul(st.shade[1])
      .mul(within01(U.grow.sub(0.1).mul(0.9)));
    return m;
  }
  return { U, lamps, light, floor, ...materials(null), rigged: materials };
}
