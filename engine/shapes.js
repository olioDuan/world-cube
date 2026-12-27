// The pencil. What it draws is written down at once as plain numbers: where every point is, which way it looks, its colour, and how far the ink stands off it.
import * as THREE from 'three/webgpu';
import * as forms from './forms.js';
import { stuffOf } from './grain.js';
import { nooks } from './nooks.js';
import { clamp } from './math.js';

// a list of numbers that makes room for itself
class Sheet {
  constructor(Kind) {
    this.all = new Kind(3000);
    this.used = 0;
  }
  // room for n more; says where it begins
  more(n) {
    const from = this.used;
    this.used += n;
    if (this.used > this.all.length) {
      const old = this.all;
      this.all = new old.constructor(Math.max(this.used, old.length * 2));
      this.all.set(old);
    }
    return from;
  }
  cut() {
    return this.all.slice(0, this.used);
  }
}
// `line`: triangles that get an outline, `skin`: all the others
export const REACH = 100,
  FLAME = 8,
  WEAVE = 48;
const pad = () => ({
  pos: new Sheet(Float32Array),
  nor: new Sheet(Float32Array),
  ink: new Sheet(Float32Array),
  tone: new Sheet(Uint8Array),
  weave: new Sheet(Float32Array),
  stuff: new Sheet(Uint8Array),
  skin: new Sheet(Uint32Array),
  line: new Sheet(Uint32Array),
});

const colour = new THREE.Color(),
  own = new THREE.Matrix4(),
  tilt = new THREE.Quaternion(),
  euler = new THREE.Euler(),
  UP = new THREE.Vector3(0, 1, 0),
  vec = (p) => (p.isVector3 ? p : new THREE.Vector3(...p)),
  extent = ({ pos }) => {
    const lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < pos.length; i++) {
      const a = i % 3;
      if (pos[i] < lo[a]) lo[a] = pos[i];
      if (pos[i] > hi[a]) hi[a] = pos[i];
    }
    return { lo, size: hi.map((v, a) => v - lo[a]) };
  };
// the outline of something this thick: fine lines for fine things
const weight = (thick) => clamp(thick / 0.24, 0.28, 1);

// Written small: 24 bytes for a point instead of 50. look.js reads it again.
// spot: a share of the reach of the whole drawing, and last what it is made of and how much light gets there. facing: a direction folded flat, so that two numbers do. ink: direction and weight in one, and last the reach itself. weave: how far along the thing and across it, for its grain
function pressed(sheet, burns) {
  const [pos, nor, ink] = [sheet.pos, sheet.nor, sheet.ink].map((s) => s.all),
    n = sheet.pos.used / 3,
    lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n * 3; i++) {
    const a = i % 3;
    lo[a] = Math.min(lo[a], pos[i]);
    hi[a] = Math.max(hi[a], pos[i]);
  }
  const far = Math.max(...lo.map(Math.abs), ...hi.map(Math.abs)),
    step = Math.min(127, Math.ceil(Math.sqrt(far * REACH)) || 1), // up to 161 across, and the smaller the drawing the finer
    k = (32767 * REACH) / step ** 2,
    spot = new Int16Array(n * 4),
    facing = new Int16Array(n * 2),
    small = new Int8Array(n * 4),
    weave = new Int16Array(n * 2),
    open = burns ? null : nooks(pos.subarray(0, n * 3), nor, [sheet.line.cut(), sheet.skin.cut()]);
  for (let i = 0; i < n; i++) {
    const j = i * 3,
      [x, y, z] = [nor[j], nor[j + 1], nor[j + 2]],
      l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1,
      under = z < 0;
    for (let a = 0; a < 3; a++) {
      spot[i * 4 + a] = Math.round(pos[j + a] * k);
      small[i * 4 + a] = Math.round(127 * clamp(burns && a === 2 ? ink[j + a] / FLAME : ink[j + a], -1, 1));
    }
    small[i * 4 + 3] = step;
    if (open) spot[i * 4 + 3] = 32 * (64 * sheet.stuff.all[i] + Math.round(63 * clamp(open[i])));
    for (let a = 0; a < 2; a++) weave[i * 2 + a] = 32767 * clamp(sheet.weave.all[i * 2 + a] / WEAVE, -1, 1);
    facing[i * 2] = 32767 * (under ? (1 - Math.abs(y / l)) * (x < 0 ? -1 : 1) : x / l);
    facing[i * 2 + 1] = 32767 * (under ? (1 - Math.abs(x / l)) * (y < 0 ? -1 : 1) : y / l);
  }
  const idx = new (n < 65535 ? Uint16Array : Uint32Array)(sheet.line.used + sheet.skin.used);
  idx.set(sheet.line.cut());
  idx.set(sheet.skin.cut(), sheet.line.used);
  return {
    spot,
    facing,
    ink: small,
    tone: sheet.tone.cut(),
    weave,
    idx,
    lines: sheet.line.used, // so many at the beginning of idx get an outline
    ball: [...lo.map((v, a) => (v + hi[a]) / 2), Math.hypot(...lo.map((v, a) => hi[a] - v)) / 2], // it all fits in here: middle and radius
  };
}

export class Builder {
  // cheap: small boxes and balls get by with fewer triangles
  constructor(cheap = false) {
    this.cheap = cheap;
    this.here = new THREE.Matrix4(); // see within() in place.js
    this.solid = pad();
    this.fires = pad();
    this.lights = [];
    this.stones = 0;
    this.pieces = 0;
  }

  // Puts down any form, one of ours or a geometry of three.js.
  // kind: 'glow' for lamps, 'flame' for fire, or what the thing is made of, see STUFF in grain.js. A name that is not there gives a plain surface.
  // p, r, s: place, turn, stretch. q: the turn as a quaternion. shine: from 0, lit like everything else, to 1, bright even in the dark. paint(x, y, z): colours that differ from place to place. ink: how thick the outline, 0 for none
  add(
    form,
    kind,
    color,
    { p = [0, 0, 0], r = null, s = [1, 1, 1], q = null, shine = kind === 'glow' ? 1 : 0, paint = null, ink = null } = {},
  ) {
    const f = forms.plain(form),
      n = f.pos.length / 3,
      burns = kind === 'flame',
      to = burns ? this.fires : this.solid,
      stretch = vec(s),
      { lo, size } = extent(f);
    if (!q) q = r ? tilt.setFromEuler(euler.set(...r)) : tilt.identity();
    own.compose(vec(p), q, stretch).premultiply(this.here);
    const m = own.elements,
      // directions go the other way round where a form is stretched
      [kx, ky, kz] = [0, 4, 8].map((c) => 1 / (m[c] ** 2 + m[c + 1] ** 2 + m[c + 2] ** 2)),
      grown = Math.cbrt(this.here.determinant()),
      wide = size.map((v, a) => v * stretch.getComponent(a) * grown),
      first = to.pos.more(n * 3),
      base = first / 3,
      dye = to.tone.more(n * 4);
    to.nor.more(n * 3);
    to.ink.more(n * 3);
    const pos = to.pos.all,
      nor = to.nor.all,
      off = to.ink.all,
      tone = to.tone.all;

    if (!paint) colour.set(color);
    this.weave(to, f, kind, { size, stretch, grown, n });
    for (let i = 0; i < n; i++) {
      const j = i * 3,
        o = first + j,
        x = f.pos[j],
        y = f.pos[j + 1],
        z = f.pos[j + 2],
        u = f.nor[j] * kx,
        v = f.nor[j + 1] * ky,
        w = f.nor[j + 2] * kz,
        c = paint ? paint(x, y, z) : colour;
      let l = 0;
      for (let a = 0; a < 3; a++) {
        pos[o + a] = m[a] * x + m[a + 4] * y + m[a + 8] * z + m[a + 12];
        const look = m[a] * u + m[a + 4] * v + m[a + 8] * w;
        nor[o + a] = look;
        l += look * look;
      }
      l = 1 / (Math.sqrt(l) || 1);
      for (let a = 0; a < 3; a++) nor[o + a] *= l;
      // kept as square roots: that leaves more steps for the dark colours. look.js squares them again
      tone[dye + i * 4] = 255 * Math.sqrt(Math.min(c.r, 1));
      tone[dye + i * 4 + 1] = 255 * Math.sqrt(Math.min(c.g, 1));
      tone[dye + i * 4 + 2] = 255 * Math.sqrt(Math.min(c.b, 1));
      tone[dye + i * 4 + 3] = 255 * shine;
    }

    let line = 0;
    if (burns) {
      // a flame has no outline. In its place: how high in the flame, a number of its own, how tall
      const mine = Math.abs(m[12] * 0.37 + m[13] * 0.23 + m[14] * 0.61) % 1;
      for (let i = 0; i < n; i++) off.set([Math.max(0, (f.pos[i * 3 + 1] - lo[1]) / size[1]) ** 1.5, mine, wide[1]], first + i * 3);
    } else {
      line = ink ?? (kind === 'glow' ? 0 : weight(f.thin ? f.thin * grown : Math.min(...wide)));
      if (line) {
        const placed = nor.subarray(first, first + n * 3),
          way = f.open ? forms.cornered(pos.subarray(first, first + n * 3), placed) : placed;
        for (let i = 0; i < n * 3; i++) off[first + i] = way[i] * line;
      } else off.fill(0, first, first + n * 3);
    }
    const list = line ? to.line : to.skin,
      from = list.more(f.idx.length);
    for (let i = 0; i < f.idx.length; i++) list.all[from + i] = f.idx[i] + base;
    return this;
  }

  // The grain runs along the longest side of a thing, or down a hose. Every piece is cut from another place of the plank, so to speak
  weave(to, f, kind, { size, stretch, grown, n }) {
    const from = to.weave.more(n * 2),
      out = to.weave.all,
      stuff = to.stuff.more(n),
      side = size.map((v, a) => v * stretch.getComponent(a)),
      long = [0, 1, 2].reduce((a, b) => (side[b] > side[a] * 1.01 ? b : a)),
      [k0, k1, k2] = [0, 1, 2].map((a) => stretch.getComponent(a) * grown),
      nth = this.pieces++,
      [du, dv] = f.whole ? [0, 0] : [(nth * 0.754877) % 1, (nth * 0.56984) % 1].map((v) => v * 9 - 4.5);
    to.stuff.all.fill(stuffOf(kind), stuff, stuff + n);
    for (let i = 0; i < n; i++) {
      const x = f.pos[i * 3] * k0,
        y = f.pos[i * 3 + 1] * k1,
        z = f.pos[i * 3 + 2] * k2;
      let u = long === 0 ? x : long === 1 ? y : z,
        v = x + y + z - u;
      if (f.whole) {
        u = x - z;
        v = y;
      } else if (f.along) {
        const a = ((i % f.around) / f.around) * 2 * Math.PI;
        u = f.along[Math.floor(i / f.around)];
        v = (f.thin / 2) * (Math.cos(a) + Math.sin(a));
      }
      out[from + i * 2] = u + du;
      out[from + i * 2 + 1] = v + dv;
    }
  }

  // round: how much of its thinnest side the edges take. taper: how wide the top is, the bottom being 1
  box(kind, color, [w, h, d], p, o = {}) {
    const thin = Math.min(w, h, d),
      edge = thin * (o.round ?? 0.32),
      plain = this.cheap && thin < 0.6;
    const form = forms.block(w, h, d, plain ? edge * 0.8 : edge, plain ? 1 : thin > 0.5 ? 4 : thin > 0.1 ? 3 : 2, o.taper);
    return this.add(form, kind, color, { p, ...o });
  }
  ball(kind, color, r, p, o = {}) {
    const [around, rings] = r > 0.4 ? [30, 22] : r > 0.1 ? [16, 11] : this.cheap && r < 0.05 ? [7, 5] : [10, 7];
    return this.add(forms.ball(r, around, rings), kind, color, { p, ...o });
  }
  dome(kind, color, r, p, o = {}) {
    return this.add(forms.dome(r), kind, color, { p, ...o });
  }
  cyl(kind, color, r0, r1, h, p, o = {}) {
    return this.add(forms.drum(r0, r1, h, Math.max(r0, r1) > 0.14 ? 22 : 11), kind, color, { p, ...o });
  }
  lathe(kind, color, points, o = {}) {
    return this.add(forms.lathe(points, o), kind, color, o);
  }
  limb(kind, color, from, to, r0, r1 = r0, o = {}) {
    const a = vec(from),
      way = vec(to).clone().sub(a),
      l = way.length(),
      q = new THREE.Quaternion().setFromUnitVectors(UP, way.clone().divideScalar(l || 1));
    return this.add(forms.rod(r0, r1, l, Math.max(r0, r1) > 0.08 ? 13 : 8), kind, color, { ...o, q, p: way.multiplyScalar(0.5).add(a) });
  }
  tube(kind, color, points, r0, r1 = r0, o = {}) {
    const stout = Math.max(r0, r1) > 0.06;
    return this.add(forms.hose(points, r0, r1, o.steps ?? (stout ? 18 : 12), stout ? 12 : 7), kind, color, o);
  }
  rock(kind, color, r, p, o = {}) {
    const small = this.cheap && r < 0.24,
      form = forms.pebble(this.stones++ % 7, small ? 9 : 14, small ? 7 : 10);
    return this.add(form, kind, color, { p, ...o, s: (o.s || [1, 1, 1]).map((v) => v * r * 1.12) });
  }
  // a flame h high that stands on p, and the light round it
  fire(color, h, [x, y, z], light = 1) {
    this.add(forms.flame(), 'flame', color, { p: [x, y, z], s: [h, h, h] });
    return light ? this.halo(color, 2.6 * h * light, [x, y + 0.4 * h, z]) : this;
  }
  // soft light in the air
  halo(color, size, p) {
    const mid = vec(p).clone().applyMatrix4(this.here);
    this.lights.push({ mid, size: size * Math.cbrt(this.here.determinant()), color: new THREE.Color(color) });
    return this;
  }

  // the finished drawing: { solid, fires, lights }, each of them left out if there is none. A worker can send it
  pack() {
    const done = {};
    for (const kind of ['solid', 'fires']) if (this[kind].pos.used) done[kind] = pressed(this[kind], kind === 'fires');
    if (this.lights.length)
      done.lights = {
        spot: Float32Array.from(this.lights.flatMap(({ mid, size }) => [...mid, size])),
        hue: Float32Array.from(this.lights.flatMap(({ color }) => [...color])),
      };
    return done;
  }
}
