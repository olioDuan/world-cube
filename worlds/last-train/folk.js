// Everyone who is up at this hour. All of them look along +z and stand on y = 0, about one unit high.
import { THREE, PI, INK, eyes, clamp, lerp, smooth, hang, veer, ring, spike } from '../../engine/kit.js';
import { SEATS, wayIn } from './layout.js';
import { C } from './style.js';

const scarf = (b, c, r, y, w = 0.05) => b.add(ring(r, w), 'cloth', c, { p: [0, y, 0.01], r: [PI / 2, 0, 0] }),
  smile = (b, y, z, w = 0.05) =>
    b.tube(
      'ink',
      INK,
      [
        [-w, y, z],
        [0, y - w * 0.55, z + 0.012],
        [w, y, z],
      ],
      0.011,
      0.011,
      { ink: 0, steps: 8 },
    ),
  arms = (b, c, y, out, r = 0.048) => {
    for (const s of [-1, 1]) b.limb('fur', c, [s * out * 0.6, y, 0.04], [s * out * 1.05, y - 0.17, 0.1], r, r * 0.85);
  },
  cheeks = (b, x, y, z) => {
    for (const s of [-1, 1]) b.ball('blush', '#ff9fa8', 0.045, [s * x, y, z], { s: [1, 0.6, 0.4], ink: 0 });
  };
const bean = (b, c, belly, h = 0.46, r = 0.21) => {
  b.lathe(
    'fur',
    c,
    [
      [0.001, 0.03],
      [r * 0.72, 0.04],
      [r, 0.04 + h * 0.28],
      [r * 0.82, 0.04 + h * 0.66],
      [r * 0.5, h],
      [0.001, h + 0.02],
    ],
    { seg: 18, steps: 14 },
  );
  if (belly) b.ball('fur', belly, r * 0.68, [0, h * 0.42, r * 0.62], { s: [0.88, 1.15, 0.75], ink: 0 });
};

// [colour of the feet, y of the neck, body(b), head(b) measured from the neck, eyes: height, depth, gap, size, how far the head tips over a bowl]
const KIND = {
  mouse: {
    foot: '#f4a9a6',
    neck: 0.47,
    eye: [0.17, 0.205, 0.1, 0.043],
    body(b) {
      bean(b, '#efe0cf', '#fffaf2');
      b.tube(
        'fur',
        '#f4a9a6',
        [
          [0, 0.1, -0.17],
          [0.04, 0.06, -0.36],
          [-0.05, 0.14, -0.54],
          [0.02, 0.26, -0.66],
        ],
        0.03,
        0.012,
      );
      scarf(b, C.gold, 0.125, 0.43);
      arms(b, '#efe0cf', 0.36, 0.2);
    },
    head(b) {
      const c = '#efe0cf';
      b.ball('fur', c, 0.225, [0, 0.15, 0], { s: [1.05, 0.95, 1] });
      b.limb('fur', c, [0, 0.11, 0.12], [0, 0.08, 0.25], 0.12, 0.06);
      b.ball('nose', '#f29aa0', 0.042, [0, 0.095, 0.315], { ink: 0.4 });
      for (const s of [-1, 1]) {
        b.ball('fur', c, 0.17, [s * 0.215, 0.35, -0.04], { s: [1, 1, 0.38], r: [0, -s * 0.25, -s * 0.2] });
        b.ball('fur', '#f4a9a6', 0.12, [s * 0.212, 0.35, 0.012], { s: [1, 1, 0.25], r: [0, -s * 0.25, -s * 0.2], ink: 0 });
      }
    },
  },
  penguin: {
    foot: '#ffa94a',
    neck: 0.5,
    eye: [0.2, 0.226, 0.085, 0.036],
    body(b) {
      b.lathe(
        'fur',
        '#3d4566',
        [
          [0.001, 0.02],
          [0.19, 0.04],
          [0.27, 0.2],
          [0.24, 0.42],
          [0.19, 0.55],
          [0.001, 0.58],
        ],
        { seg: 22, steps: 16 },
      );
      b.ball('fur', '#fbf8f2', 0.23, [0, 0.28, 0.115], { s: [0.86, 1.05, 0.86], ink: 0 });
      scarf(b, '#5b8fd0', 0.19, 0.5, 0.058);
      b.limb('cloth', '#5b8fd0', [-0.1, 0.48, -0.16], [-0.28, 0.36, -0.32], 0.065, 0.048);
      for (const s of [-1, 1]) b.ball('fur', '#3d4566', 0.18, [s * 0.3, 0.34, 0], { s: [0.28, 0.95, 0.55], r: [0, 0, s * 0.6] });
    },
    head(b) {
      b.ball('fur', '#3d4566', 0.225, [0, 0.18, 0], { s: [1, 0.98, 1] });
      b.ball('fur', '#fbf8f2', 0.15, [0, 0.16, 0.128], { s: [1.15, 0.85, 0.8], ink: 0 });
      b.add(spike(0.055, 0.14), 'beak', '#ffa94a', { p: [0, 0.13, 0.27], r: [PI / 2, 0, 0] });
    },
  },
  frog: {
    foot: '#6fae48',
    neck: 0.42,
    eye: [0.33, 0.165, 0.17, 0.04],
    body(b) {
      bean(b, '#8fc95f', '#e6f2bf', 0.44, 0.25);
      arms(b, '#8fc95f', 0.33, 0.24);
    },
    head(b) {
      const c = '#8fc95f';
      b.ball('frog', c, 0.27, [0, 0.16, 0.02], { s: [1.15, 0.8, 1] });
      for (const s of [-1, 1]) b.ball('frog', c, 0.1, [s * 0.17, 0.33, 0.08]);
      b.tube(
        'ink',
        INK,
        [
          [-0.15, 0.13, 0.245],
          [0, 0.085, 0.3],
          [0.15, 0.13, 0.245],
        ],
        0.011,
        0.011,
        { ink: 0, steps: 10 },
      );
      cheeks(b, 0.21, 0.14, 0.22);
    },
  },
  ghost: {
    float: 0.07,
    neck: 0.5,
    eye: [0.17, 0.25, 0.1, 0.045],
    body(b) {
      b.lathe(
        'ghost',
        '#ffffff',
        [
          [0.001, 0.1],
          [0.3, 0.06],
          [0.35, 0.12],
          [0.31, 0.42],
          [0.27, 0.6],
          [0.001, 0.64],
        ],
        { seg: 24, steps: 16, shine: 0.22 },
      );
      for (const s of [-1, 1]) b.ball('ghost', '#ffffff', 0.1, [s * 0.33, 0.42, 0.1], { s: [1.3, 0.7, 0.8], shine: 0.22 });
      b.limb('wood', C.beam, [0.42, 0.36, 0.14], [0.44, 1.38, 0.08], 0.022);
      b.lathe(
        'cloth',
        '#e4604f',
        [
          [0.001, -0.02],
          [0.46, -0.04],
          [0.49, 0],
          [0.38, 0.11],
          [0.2, 0.2],
          [0.001, 0.25],
        ],
        { p: [0.44, 1.24, 0.08], steps: 0, seg: 10 },
      );
      b.ball('gold', '#fff6ea', 0.032, [0.44, 1.51, 0.08]);
    },
    head(b) {
      b.ball('ghost', '#ffffff', 0.275, [0, 0.13, 0], { shine: 0.22, ink: 0.9 });
      b.ball('mouth', INK, 0.036, [0, 0.06, 0.262], { s: [1, 1.3, 0.4], ink: 0 });
      cheeks(b, 0.17, 0.1, 0.215);
    },
  },
  rabbit: {
    foot: '#ffffff',
    neck: 0.47,
    eye: [0.16, 0.2, 0.09, 0.04],
    body(b) {
      bean(b, '#fbeee6', '#ffffff');
      b.ball('fur', '#ffffff', 0.08, [0, 0.13, -0.21]);
      b.box('cloth', '#7f8ce0', [0.35, 0.2, 0.32], [0, 0.31, 0.01], { round: 0.45 });
      arms(b, '#7f8ce0', 0.36, 0.2, 0.055);
    },
    head(b) {
      const c = '#fbeee6';
      b.ball('fur', c, 0.22, [0, 0.14, 0], { s: [1.04, 0.95, 1] });
      for (const s of [-1, 1]) {
        b.limb('fur', c, [s * 0.09, 0.3, -0.03], [s * 0.15, 0.66, -0.07], 0.062, 0.055);
        b.limb('fur', '#f7b3b8', [s * 0.094, 0.34, 0.018], [s * 0.148, 0.62, -0.024], 0.03, 0.026, { ink: 0 });
      }
      b.ball('nose', '#f29aa0', 0.028, [0, 0.11, 0.22], { ink: 0.3 });
      smile(b, 0.075, 0.21, 0.035);
      cheeks(b, 0.15, 0.09, 0.165);
    },
  },
  fox: {
    foot: '#5a3a3a',
    neck: 0.47,
    eye: [0.16, 0.2, 0.095, 0.036],
    body(b) {
      bean(b, '#f08a45', '#fff3e4');
      b.tube(
        'fur',
        '#f08a45',
        [
          [0, 0.12, -0.16],
          [0.08, 0.1, -0.4],
          [0.16, 0.28, -0.55],
          [0.12, 0.48, -0.55],
        ],
        0.09,
        0.11,
      );
      b.ball('fur', '#fff3e4', 0.105, [0.11, 0.52, -0.55], { ink: 0.5 });
      scarf(b, '#3f9d8c', 0.125, 0.43);
      arms(b, '#f08a45', 0.36, 0.2);
    },
    head(b) {
      const c = '#f08a45';
      b.ball('fur', c, 0.225, [0, 0.14, 0], { s: [1.1, 0.92, 1] });
      b.limb('fur', '#fff3e4', [0, 0.09, 0.11], [0, 0.07, 0.29], 0.115, 0.04);
      b.ball('nose', INK, 0.034, [0, 0.085, 0.33], { ink: 0 });
      for (const s of [-1, 1]) {
        b.add(spike(0.1, 0.24), 'fur', c, { p: [s * 0.145, 0.37, -0.02], r: [0, 0, -s * 0.22] });
        b.add(spike(0.055, 0.14), 'fur', '#5a3a3a', { p: [s * 0.142, 0.35, 0.035], r: [0, 0, -s * 0.22], ink: 0 });
      }
    },
  },
  alien: {
    foot: '#5fae9a',
    neck: 0.44,
    eye: [0.17, 0.215, 0.115, 0.058],
    body(b) {
      bean(b, '#cfd6ee', null, 0.44, 0.2);
      b.box('badge', '#ff8fb0', [0.12, 0.08, 0.03], [0, 0.28, 0.185], { ink: 0.5 });
      arms(b, '#cfd6ee', 0.34, 0.2);
    },
    head(b) {
      const c = '#86d6bd';
      b.ball('fur', c, 0.27, [0, 0.17, 0], { s: [1.12, 0.95, 1] });
      for (const s of [-1, 1]) {
        b.limb('fur', c, [s * 0.1, 0.38, 0], [s * 0.18, 0.6, 0], 0.02, 0.016);
        b.ball('glow', '#ffe27a', 0.052, [s * 0.18, 0.63, 0], { ink: 0.6 });
      }
      smile(b, 0.07, 0.245, 0.045);
    },
  },
  robot: {
    foot: '#5a5d80',
    neck: 0.47,
    eye: [0.17, 0.185, 0.08, 0],
    body(b) {
      b.box('metal', '#a9b8d8', [0.4, 0.4, 0.32], [0, 0.26, 0], { round: 0.25 });
      b.box('metal', '#e9eef8', [0.24, 0.18, 0.02], [0, 0.28, 0.16], { ink: 0.4 });
      for (let i = 0; i < 3; i++) b.ball('glow', ['#ff8f6a', '#ffd45e', '#8fe0b0'][i], 0.024, [-0.07 + i * 0.07, 0.29, 0.175], { ink: 0 });
      arms(b, '#7f8cb0', 0.36, 0.23, 0.05);
      b.cyl('metal', '#5a5d80', 0.07, 0.07, 0.08, [0, 0.47, 0]);
    },
    head(b) {
      b.box('metal', '#c3cfe6', [0.46, 0.34, 0.36], [0, 0.18, 0], { round: 0.28 });
      b.box('dark', '#2d3152', [0.36, 0.2, 0.03], [0, 0.18, 0.175], { ink: 0, round: 0.5 });
      for (const s of [-1, 1]) {
        b.box('glow', '#9ff0ff', [0.06, 0.085, 0.02], [s * 0.08, 0.19, 0.195], { ink: 0, round: 0.5 });
        b.cyl('metal', '#ff8f6a', 0.05, 0.05, 0.05, [s * 0.25, 0.18, 0], { r: [0, 0, PI / 2] });
      }
      b.limb('metal', '#5a5d80', [0, 0.35, 0], [0, 0.47, 0], 0.014);
      b.ball('glow', '#ff8f6a', 0.042, [0, 0.5, 0], { ink: 0.5 });
    },
  },
  duck: {
    foot: '#ff9a3c',
    neck: 0.42,
    eye: [0.2, 0.17, 0.09, 0.034],
    body(b) {
      b.ball('fur', '#ffe07a', 0.27, [0, 0.25, -0.02], { s: [0.95, 0.88, 1.12] });
      b.add(spike(0.09, 0.18), 'fur', '#ffe07a', { p: [0, 0.32, -0.32], r: [-1.1, 0, 0] });
      for (const s of [-1, 1]) b.ball('fur', '#ffd45e', 0.17, [s * 0.24, 0.27, -0.02], { s: [0.32, 0.7, 1.1] });
      scarf(b, '#e4604f', 0.14, 0.43, 0.045);
    },
    head(b) {
      b.ball('fur', '#ffe07a', 0.205, [0, 0.17, 0]);
      b.ball('beak', '#ff9a3c', 0.1, [0, 0.12, 0.2], { s: [1.1, 0.42, 1.05], ink: 0.6 });
      b.tube(
        'fur',
        '#ffe07a',
        [
          [0, 0.35, 0],
          [0.02, 0.44, -0.03],
          [0.07, 0.47, -0.02],
        ],
        0.03,
        0.012,
        { ink: 0.6 },
      );
      b.box('cloth', '#3f6fa8', [0.3, 0.09, 0.3], [0, 0.35, -0.01], { round: 0.5 });
      b.box('cloth', '#2f5686', [0.2, 0.03, 0.12], [0, 0.325, 0.17], { round: 0.5, ink: 0.5 });
    },
  },
};
export const NAMES = Object.keys(KIND);

export function figure(make, name) {
  const k = KIND[name],
    g = new THREE.Group(),
    trunk = hang(new THREE.Group(), g);
  trunk.add(make((b) => k.body(b), true, true));
  const head = hang(new THREE.Group(), trunk, 0, k.neck, 0.01);
  head.add(make((b) => k.head(b), true, true));
  const [y, z, gap, r] = k.eye,
    look = hang(new THREE.Group(), head, 0, y, z);
  if (r) look.add(make((b) => eyes(b, 0, 0, 0, gap, r), false, true));
  const feet = k.foot
    ? [-1, 1].map((s) =>
        hang(
          make((b) => b.ball('fur', k.foot, 0.075, [0, 0.04, 0.04], { s: [0.95, 0.6, 1.45], ink: 0.8 }), true, true),
          g,
          s * 0.1,
        ),
      )
    : [];
  return { name, g, trunk, head, look, feet, neck: k.neck, float: k.float || 0, seed: name.length * 1.7 + name.charCodeAt(0) };
}

// ---- the guests: who sits where, who is on the way
const AHEAD = new THREE.Vector3(),
  PACE = 1.35,
  SIZE = 0.78;
export function makeGuests(make) {
  const group = new THREE.Group(),
    all = NAMES.map((n) => {
      const f = figure(make, n);
      f.g.scale.setScalar(SIZE);
      f.state = 'away';
      f.g.visible = false;
      group.add(f.g);
      return f;
    }),
    who = (n) => all.find((f) => f.name === n),
    roads = SEATS.map((_, i) => [wayIn(i, -0.13), wayIn(i, 0.13)]),
    long = roads.map((r) => r.map((c) => c.getLength()));
  const LINEUP = ['ghost', 'rabbit', 'fox', 'alien', 'duck', 'robot', 'mouse', 'penguin', 'frog'];
  let turn = 0,
    ate = 0;
  const sit = (f, seat, eaten) =>
    Object.assign(f, {
      state: 'sits',
      seat,
      since: 0,
      eaten,
      order: ate++,
      glance: 0,
      face: 0.9,
      cheer: 9,
      nextGlance: 2 + Math.random() * 6,
    });
  return {
    group,
    all,
    who,
    begin() {
      for (const f of all) f.state = 'away';
      turn = 0;
      ate = 0;
      sit(who('mouse'), 0, 9);
      sit(who('penguin'), 1, 6);
      sit(who('frog'), 2, 3);
    },
    get here() {
      return all.filter((f) => f.state === 'sits' || f.state === 'in' || f.state === 'up');
    },
    // whoever has sat there longest gets up; returns who. `keep`: not these
    clear(keep = []) {
      const f = all.filter((g) => g.state === 'sits' && !keep.includes(g.name)).sort((a, b) => a.order - b.order)[0];
      if (f) Object.assign(f, { state: 'down', since: 0 });
      return f || null;
    },
    // who could come next: best of all somebody new
    next(met, asked) {
      const free = Array.from({ length: LINEUP.length }, (_, i) => LINEUP[(turn + i) % LINEUP.length]).filter(
          (n) => who(n).state === 'away' && !asked.includes(n),
        ),
        n = free.find((m) => !met.has(m)) ?? free[0];
      if (n) turn = (LINEUP.indexOf(n) + 1) % LINEUP.length;
      return n;
    },
    // comes up the stairs, or is there already; null as long as there is no seat or the guest is still on the way home
    call(name, now = false) {
      const f = who(name),
        taken = this.here.map((g) => g.seat),
        seat = SEATS.findIndex((_, i) => !taken.includes(i));
      if (seat < 0 || f.state !== 'away') return null;
      if (now) sit(f, seat, 0);
      else Object.assign(f, { state: 'in', seat, s: 0, since: 0 });
      return f;
    },
    lookAll(t = 1.8) {
      for (const f of all) if (f.state === 'sits') f.glance = t + Math.random() * 0.6;
    },
    update(time, dt, on) {
      // on: { sat(f), left(f) }
      for (const f of all) {
        f.g.visible = f.state !== 'away';
        if (!f.g.visible) continue;
        f.g.scale.setScalar(
          f.state === 'in' || f.state === 'out' ? SIZE * smooth(0, 0.05, f.state === 'in' ? f.s : 1 - f.s) + 0.001 : SIZE,
        );
        f.since += dt;
        const p = f.g.position,
          seat = SEATS[f.seat],
          t = time + f.seed;
        let lift = 0,
          sway = 0,
          nod = 0,
          turned = 0,
          twist = 0,
          squash = 0;
        if (f.state === 'in' || f.state === 'out') {
          // hopping along
          const out = f.state === 'out',
            road = roads[f.seat][+out],
            l = long[f.seat][+out];
          f.s = Math.min(1, f.s + (dt * PACE) / l);
          const u = out ? 1 - f.s : f.s;
          road.getPointAt(u, p);
          road.getTangentAt(u, AHEAD);
          if (out) AHEAD.negate();
          f.g.rotation.y =
            f.s < 0.02 ? Math.atan2(AHEAD.x, AHEAD.z) : veer(f.g.rotation.y, Math.atan2(AHEAD.x, AHEAD.z), 1 - Math.exp(-dt * 9));
          const step = f.s * l * 4.6;
          lift = Math.abs(Math.sin(step)) * (f.float ? 0.03 : 0.09);
          sway = Math.sin(step) * 0.07;
          f.feet.forEach((g, i) => {
            g.position.set(i ? 0.1 : -0.1, Math.max(0, Math.sin(step + i * PI)) * 0.07, Math.cos(step + i * PI) * 0.08);
          });
          nod = -0.05;
          if (f.s >= 1) {
            if (out) f.state = 'away';
            else Object.assign(f, { state: 'up', since: 0, from: p.toArray(), turn0: f.g.rotation.y });
          }
        } else if (f.state === 'up' || f.state === 'down') {
          // on to the stool, off the stool
          const up = f.state === 'up',
            k = clamp(f.since / 0.42),
            a = up ? f.from : [seat.x, seat.y, seat.z],
            b = up ? [seat.x, seat.y, seat.z] : [seat.x, 0.17, 1.12];
          p.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k) + Math.sin(k * PI) * 0.34, lerp(a[2], b[2], k));
          f.g.rotation.y = up ? veer(f.turn0, PI, k) : veer(PI, 0.4, k);
          f.feet.forEach((g, i) => g.position.set(i ? 0.1 : -0.1, 0, 0));
          if (k >= 1) {
            if (up) {
              sit(f, f.seat, 0);
              on.sat(f);
            } else {
              f.state = 'out';
              f.s = 0;
              on.left(f);
            }
          }
        } else {
          // eating
          p.set(seat.x, seat.y, seat.z);
          squash = f.since < 0.5 ? Math.sin(f.since * 18) * Math.exp(-f.since * 7) * 0.16 : 0;
          f.eaten += dt;
          if ((f.nextGlance -= dt) < 0) {
            f.face = 0.9;
            f.nextGlance = 7 + Math.random() * 9;
            f.glance = 1.5 + Math.random();
          }
          f.glance = Math.max(0, f.glance - dt);
          const w = (f.round = veer(f.round || 0, f.glance > 0 ? 1 : 0, 1 - Math.exp(-dt * 7)));
          const bite = f.since > 2.4 || f.eaten > 3 ? Math.max(0, Math.sin(t * 1.15)) ** 3 : 0;
          nod = bite * 0.42 * (1 - w);
          f.cheer += dt;
          lift = f.cheer > 0 && f.cheer < 1.6 ? Math.abs(Math.sin(f.cheer * 7.8)) * 0.13 * Math.exp(-f.cheer * 1.6) : 0;
          sway = Math.sin(t * 0.9) * 0.03 + w * Math.sin(t * 3.2) * 0.04;
          const round = (f.face - PI) * w;
          twist = round * 0.55;
          turned = round * 0.45;
          /* the stool turns, and the head goes on from there */ f.g.rotation.y = PI + twist;
          f.feet.forEach((g, i) => {
            g.position.set(i ? 0.09 : -0.09, -0.02, 0.17);
            g.rotation.x = Math.sin(t * 2.2 + i * 2) * 0.25;
          });
        }
        const breathe = Math.sin(t * 2.6) * 0.012;
        f.trunk.position.y = lift + f.float * (1 + Math.sin(t * 1.9) * 0.4);
        f.trunk.rotation.set(nod * 0.45, 0, sway);
        f.trunk.scale.set(1 - breathe + squash * 0.6, 1 + breathe - squash, 1 - breathe + squash * 0.6);
        f.head.rotation.set(nod, turned, -sway * 0.8);
        const wink = (t * 0.31) % 1 > 0.965 || (f.state === 'sits' && f.glance > 0 && f.round > 0.8 && f.since > 1 && (t * 0.9) % 1 > 0.55);
        f.look.scale.y = wink ? 0.14 : 1;
      }
    },
  };
}
// ---- the cook, and the bowls
export function makeCook(make) {
  const g = new THREE.Group(),
    F = '#a87852';
  g.scale.setScalar(0.92);
  const trunk = hang(new THREE.Group(), g),
    head = hang(new THREE.Group(), trunk, 0, 0.4, 0);
  trunk.add(
    make(
      (b) => {
        b.box('cloth', '#ffffff', [0.62, 0.48, 0.4], [0, 0.16, 0], { round: 0.5 });
        b.box('cloth', C.red, [0.1, 0.3, 0.02], [0, 0.18, 0.2], { ink: 0 });
      },
      true,
      true,
    ),
  );
  head.add(
    make(
      (b) => {
        b.ball('fur', F, 0.33, [0, 0.22, 0]);
        b.ball('fur', '#e6c9a0', 0.16, [0, 0.14, 0.25], { s: [1.1, 0.8, 0.8] });
        b.ball('nose', INK, 0.045, [0, 0.19, 0.38], { ink: 0 });
        for (const s of [-1, 1]) b.ball('fur', F, 0.115, [s * 0.25, 0.47, 0]);
        b.cyl('cloth', '#ffffff', 0.265, 0.265, 0.09, [0, 0.47, 0.02]);
        b.ball('cloth', C.red, 0.045, [0, 0.47, 0.285], { s: [1, 1, 0.3], ink: 0 });
      },
      true,
      true,
    ),
  );
  const look = hang(
      make((b) => eyes(b, 0, 0, 0, 0.13, 0.036), false, true),
      head,
      0,
      0.29,
      0.29,
    ),
    arm = [-1, 1].map((s) =>
      hang(
        make(
          (b) => {
            b.limb('fur', '#ffffff', [0, 0, 0], [s * 0.03, -0.1, 0.14], 0.085, 0.075);
            b.limb('fur', F, [s * 0.03, -0.1, 0.14], [0, -0.1, 0.29], 0.07, 0.065);
            if (s > 0) {
              b.limb('metal', '#c9c8da', [0, -0.08, 0.32], [0.1, 0.2, 0.36], 0.016);
              b.ball('metal', '#c9c8da', 0.055, [-0.02, -0.12, 0.33], { ink: 0.5 });
            }
          },
          true,
          true,
        ),
        trunk,
        s * 0.3,
        0.3,
        0.02,
      ),
    );
  const bowls = SEATS.map((_, i) =>
    make(
      (b) => {
        b.lathe(
          'bowl',
          i % 2 ? '#ffffff' : C.red,
          [
            [0.001, 0],
            [0.07, 0],
            [0.17, 0.12],
            [0.15, 0.125],
            [0.001, 0.1],
          ],
          { steps: 0, seg: 20 },
        );
        b.ball('soup', '#ffcf6a', 0.142, [0, 0.095, 0], { s: [1, 0.25, 1], ink: 0 });
        b.ball('egg', '#fff', 0.05, [0.05, 0.125, 0.03], { s: [1, 0.6, 1], ink: 0.3 });
        b.ball('egg', '#ffa94a', 0.024, [0.055, 0.15, 0.035], { ink: 0 });
        b.box('nori', '#3f5a48', [0.09, 0.1, 0.015], [-0.08, 0.15, -0.03], { r: [0.2, 0.4, 0.1], ink: 0.3 });
        for (let j = 0; j < 3; j++) b.ball('leek', '#8fc46a', 0.017, [-0.02 + j * 0.03, 0.135, 0.07 - j * 0.02], { ink: 0 });
      },
      true,
      true,
    ),
  );
  const group = new THREE.Group();
  group.add(g);
  bowls.forEach((o) => group.add(o));
  return { group, g, trunk, head, look, arm, bowls };
}

// ---- the cat on the corner
export function makeStray(make) {
  const g = new THREE.Group(),
    f = '#4a4666';
  g.scale.setScalar(0.72);
  g.add(
    make(
      (b) => {
        b.lathe(
          'cat',
          f,
          [
            [0.001, 0.02],
            [0.24, 0.03],
            [0.27, 0.16],
            [0.18, 0.4],
            [0.1, 0.5],
            [0.001, 0.52],
          ],
          { seg: 18, steps: 14, s: [0.9, 1, 1.1] },
        );
        for (const s of [-1, 1]) b.limb('cat', f, [s * 0.08, 0.3, 0.14], [s * 0.08, 0.05, 0.22], 0.055, 0.05);
        b.add(ring(0.11, 0.03), 'cloth', '#e4604f', { p: [0, 0.46, 0.02], r: [PI / 2, 0, 0], ink: 0.6 });
        b.ball('gold', C.gold, 0.035, [0, 0.43, 0.14]);
      },
      true,
      true,
    ),
  );
  const head = hang(new THREE.Group(), g, 0, 0.5, 0.05);
  head.add(
    make(
      (b) => {
        b.ball('cat', f, 0.2, [0, 0.13, 0], { s: [1.1, 0.95, 1] });
        for (const s of [-1, 1]) {
          b.add(spike(0.085, 0.17), 'cat', f, { p: [s * 0.12, 0.32, 0], r: [0, 0, -s * 0.2] });
          b.ball('glow', '#ffe28a', 0.04, [s * 0.085, 0.15, 0.175], { s: [1, 1.1, 0.5], ink: 0 });
          b.ball('dark', INK, 0.02, [s * 0.085, 0.15, 0.195], { s: [0.6, 1.4, 0.4], ink: 0 });
        }
        b.ball('nose', '#f29aa0', 0.02, [0, 0.1, 0.2], { ink: 0 });
      },
      true,
      true,
    ),
  );
  const tail = hang(new THREE.Group(), g, 0, 0.1, -0.22);
  tail.add(
    make(
      (b) =>
        b.tube(
          'cat',
          f,
          [
            [0, 0, 0],
            [0.1, 0.04, -0.2],
            [0.06, 0.24, -0.34],
            [0.14, 0.42, -0.34],
          ],
          0.055,
          0.045,
        ),
      true,
      true,
    ),
  );
  return { g, head, tail };
}
