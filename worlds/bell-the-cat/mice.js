// One mouse, and the procession that wants to hang a bell on the cat.
import * as THREE from 'three/webgpu';
import { ring } from '../../engine/forms.js';
import { hang } from '../../engine/place.js';
import { ground, HOLE_A, HOLE_B, smooth, clamp } from './layout.js';
import { C } from './style.js';

const PI = Math.PI;

// about 0.95 high, looks along +z. leg: from the foot up into the body, null for none. A hop lifts `body`, feet and all. hold: 'up' arms raised, 'hush' a finger at the mouth, 'work' both hands in front, 'none' without arms, 'down'
export function makeMouse(make, { fur = 0, scarf = C.scarf, hold = 'down', size = 1, leg = [0, 0.2, 0] } = {}) {
  const m = new THREE.Group(),
    coat = C.mouse[fur],
    body = hang(new THREE.Group(), m),
    trunk = hang(new THREE.Group(), body, 0, 0.1, 0);
  m.scale.setScalar(size);
  trunk.add(
    make((b) => {
      b.lathe(
        'fur',
        coat,
        [
          [0.001, 0],
          [0.15, 0.01],
          [0.21, 0.12],
          [0.17, 0.3],
          [0.1, 0.42],
          [0.001, 0.44],
        ],
        { seg: 18, steps: 14 },
      );
      b.ball('fur', C.white, 0.14, [0, 0.16, 0.128], { s: [0.85, 1.1, 0.75], ink: 0 });
      b.tube(
        'fur',
        C.ear,
        [
          [0, 0.08, -0.17],
          [0.04, 0.04, -0.36],
          [-0.05, 0.12, -0.54],
          [0.02, 0.24, -0.66],
        ],
        0.03,
        0.012,
      );
      if (scarf) {
        b.add(ring(0.125, 0.048), 'cloth', scarf, { p: [0, 0.37, 0.01], r: [PI / 2, 0, 0] });
        b.limb('cloth', scarf, [-0.08, 0.36, -0.1], [-0.17, 0.24, -0.24], 0.05, 0.035);
      }
      const arm = (s, to) => b.limb('fur', coat, [s * 0.13, 0.3, 0.04], to, 0.048, 0.04);
      if (hold === 'up') for (const s of [-1, 1]) arm(s, [s * 0.17, 0.72, 0.06]);
      else if (hold === 'work') for (const s of [-1, 1]) arm(s, [s * 0.09, 0.27, 0.27]);
      else if (hold === 'hush') {
        arm(1, [0.04, 0.44, 0.29]);
        arm(-1, [-0.24, 0.17, 0.02]);
      } else if (hold !== 'none') for (const s of [-1, 1]) arm(s, [s * 0.23, 0.15, 0.06]);
    }),
  );
  const head = hang(new THREE.Group(), trunk, 0, 0.44, 0.02);
  head.add(
    make((b) => {
      b.ball('fur', coat, 0.225, [0, 0.13, 0], { s: [1.05, 0.95, 1] });
      b.limb('fur', coat, [0, 0.09, 0.12], [0, 0.06, 0.25], 0.12, 0.06);
      b.ball('nose', C.pink, 0.042, [0, 0.075, 0.315], { ink: 0.4 });
      for (const s of [-1, 1]) {
        b.ball('fur', coat, 0.17, [s * 0.215, 0.33, -0.04], { s: [1, 1, 0.38], r: [0, -s * 0.25, -s * 0.2] });
        b.ball('fur', C.ear, 0.12, [s * 0.212, 0.33, 0.012], { s: [1, 1, 0.25], r: [0, -s * 0.25, -s * 0.2], ink: 0 });
      }
    }),
  );
  const eyes = hang(
    make((b) => {
      for (const s of [-1, 1]) {
        b.ball('dark', C.dark, 0.043, [s * 0.1, 0, 0], { s: [0.85, 1.25, 0.6], ink: 0 });
        b.ball('glow', '#fff', 0.015, [s * 0.1 + 0.012, 0.02, 0.024], { ink: 0 });
      }
    }, false),
    head,
    0,
    0.165,
    0.198,
  );
  const feet = [-1, 1].map((s) =>
    hang(
      make((b) => {
        if (leg) b.limb('fur', coat, [0, 0.05, 0], leg, 0.045, 0.055);
        b.ball('fur', C.ear, 0.075, [0, 0.045, 0.04], { s: [0.95, 0.65, 1.5] });
      }),
      body,
      s * 0.1,
      0,
      0,
    ),
  );
  return { group: m, body, trunk, head, eyes, feet };
}

const PATH = [
  [HOLE_A[0], -1.7, HOLE_A[1]],
  [HOLE_A[0], -0.4, HOLE_A[1]],
  [HOLE_A[0] + 0.12, 0.12, HOLE_A[1] + 0.3],
  [-5.5, 0, 2.05],
  [-4.6, 0, 3.4],
  [-3.1, 0, 4.1],
  [-1.2, 0, 4.35],
  [0.9, 0, 4.2],
  [2.4, 0, 3.95],
  [HOLE_B[0] - 0.2, 0.12, HOLE_B[1] + 0.12],
  [HOLE_B[0] + 0.05, -0.4, HOLE_B[1]],
  [HOLE_B[0] + 0.05, -1.7, HOLE_B[1]],
].map((p) => new THREE.Vector3(...p));
const curve = new THREE.CatmullRomCurve3(PATH, false, 'centripetal'),
  LONG = curve.getLength();
curve.arcLengthDivisions = 300;
const where = (s, out) => {
  curve.getPointAt(clamp(s / LONG), out);
  const open = Math.min(Math.hypot(out.x - HOLE_A[0], out.z - HOLE_A[1]), Math.hypot(out.x - HOLE_B[0], out.z - HOLE_B[1]));
  if (open > 0.62) out.y = ground(out.x, out.z) - 0.015;
  else out.y += (ground(out.x, out.z) - 0.015) * smooth(-0.3, 0.1, out.y);
  return out;
};

// places in the procession, counted back from its head
const CREW = [
  { back: 0, fur: 3, scarf: C.scarf2, hold: 'hush' },
  { back: 1.6, fur: 0, scarf: C.scarf, hold: 'up' },
  { back: 3.3, fur: 1, scarf: C.scarf, hold: 'up' },
  { back: 4.65, fur: 2, scarf: C.scarf2, hold: 'work', size: 0.94 },
  { back: 5.95, fur: 0, scarf: C.scarf, hold: 'down', size: 0.7 },
];
const GAP = 6.7,
  STRIDE = 0.34;

export function makeProcession(make) {
  const all = new THREE.Group(),
    crew = CREW.map((o) => {
      const m = makeMouse(make, o);
      all.add(m.group);
      m.group.scale.multiplyScalar(1.16);
      return { ...o, ...m, yaw: 0, first: true };
    });
  // the pole, and a cube of cheese for those who are at work
  const pole = hang(
    make((b) => {
      b.limb('wood', C.wood3, [0, 0, -1.08], [0, 0, 1.08], 0.05);
      b.tube(
        'cloth',
        C.red,
        [
          [-0.05, 0.0, -0.05],
          [0, -0.16, 0],
          [0.05, 0, 0.05],
        ],
        0.03,
      );
    }),
    all,
  );
  const load = hang(
    make((b) => {
      b.tube(
        'rope',
        '#e6d2a8',
        [
          [-0.2, -0.32, 0],
          [0, 0, 0],
          [0.2, -0.32, 0],
        ],
        0.022,
      );
      b.box('cheese', '#ffd05c', [0.42, 0.4, 0.4], [0, -0.5, 0], { round: 0.1, ink: 0.7 });
      for (const [y, z, q] of [
        [-0.45, 0.06, 0.07],
        [-0.6, -0.08, 0.05],
      ])
        b.ball('cheese', '#e08f38', q, [0.21, y, z], { s: [0.2, 1, 1], ink: 0.3 });
    }),
    pole,
    0,
    -0.17,
    0,
  );
  // the roll of ribbon the fourth one carries, and the mark over the first when the cat looks up
  crew[3].trunk.add(
    make((b) => {
      b.cyl('cloth', C.red, 0.15, 0.15, 0.12, [0, 0.27, 0.37], { r: [0, 0, PI / 2] });
      b.cyl('wood', C.wood3, 0.05, 0.05, 0.16, [0, 0.27, 0.37], { r: [0, 0, PI / 2] });
      b.tube(
        'cloth',
        C.red,
        [
          [0, 0.14, 0.42],
          [0.02, 0.0, 0.5],
          [0.1, -0.07, 0.36],
          [0.24, -0.05, 0.1],
          [0.2, -0.07, -0.2],
        ],
        0.035,
        0.02,
      );
    }),
  );
  const mark = hang(
    make((b) => {
      b.limb('glow', C.scarf, [0, 0.18, 0], [0, 0.46, 0], 0.045, 0.075, { ink: 1 });
      b.ball('glow', C.scarf, 0.06, [0, 0, 0], { ink: 1 });
    }, false),
    all,
  );

  let walked = 3.2,
    swing = 0,
    spin = 0,
    last = 0,
    shown = 0,
    shock = 0,
    wait = 0;
  const a = new THREE.Vector3(),
    b2 = new THREE.Vector3(),
    mid = new THREE.Vector3(),
    Z = new THREE.Vector3(0, 0, 1);
  const step = (x) => {
    const k = Math.floor(x),
      f = x - k;
    return k + smooth(0.12, 0.8, f);
  };
  const api = {
    group: all,
    crew,
    get s() {
      return walked;
    },
    begin(s = 3.2) {
      walked = s;
    },
    scare() {
      shock = 1;
      swing += 2.4;
    },
    middle: 0,
  };
  // flow: 1 walks, 0 stands, more runs. eye: how much the cat looks
  api.update = (time, dt, flow, awake) => {
    if (walked > LONG + GAP) {
      wait += dt;
      if (wait > 1.2) {
        wait = 0;
        walked = 0;
      }
    } else walked += dt * flow * 0.72;
    shock = Math.max(0, shock - dt * 1.5);
    crew.forEach((o, i) => {
      const own = (walked - o.back) / STRIDE + i * 0.37 * (i > 2 ? 1 : 0),
        s = (step(own) - (i > 2 ? i * 0.37 : 0)) * STRIDE,
        on = s > 0.05 && s < LONG - 0.05;
      o.group.visible = on;
      if (!on) {
        o.first = true;
        return;
      }
      where(s, a);
      where(Math.min(s + 0.22, LONG), b2);
      const flat = Math.hypot(b2.x - a.x, b2.z - a.z) > 0.03,
        yaw = flat ? Math.atan2(b2.x - a.x, b2.z - a.z) : o.yaw;
      if (o.first) {
        o.yaw = yaw;
        o.first = false;
      } else o.yaw += Math.atan2(Math.sin(yaw - o.yaw), Math.cos(yaw - o.yaw)) * (1 - Math.exp(-dt * 8));
      const f = own - Math.floor(own),
        lift = Math.sin(smooth(0.05, 0.85, f) * PI),
        left = Math.floor(own) % 2 === 0,
        fast = clamp((flow - 1) / 3);
      const shiver = awake ? Math.sin(time * 15 + i * 2) * 0.012 : 0;
      o.group.position.set(a.x + shiver, a.y + lift * (0.05 + fast * 0.12) + shock * shock * (i === 1 || i === 2 ? 0.05 : 0.16), a.z);
      o.group.rotation.y = o.yaw;
      o.feet[0].position.set(-0.1, left ? lift * 0.17 : 0, left ? 0.1 - lift * 0.02 : -0.06);
      o.feet[1].position.set(0.1, left ? 0 : lift * 0.17, left ? -0.06 : 0.1);
      o.trunk.rotation.set(0.14 + lift * 0.08 + fast * 0.2, 0, (left ? 1 : -1) * lift * 0.07);
      o.trunk.position.y = 0.1 + lift * 0.02;
      const turn = awake
        ? [-0.35, -1.05, -1.0, -1.1, 1.3][i]
        : i === 0
          ? -0.5 + Math.sin(time * 0.9) * 0.35
          : -0.42 + Math.sin(time * 0.8 + i) * 0.16;
      o.head.rotation.y += (turn - o.head.rotation.y) * (1 - Math.exp(-dt * 12));
      o.head.rotation.x = awake ? -0.1 : -0.04;
      o.eyes.scale.set(awake ? 1.25 : 1, awake ? 1.4 : (time + i * 1.7) % 3.4 < 0.13 ? 0.12 : 1, 1);
    });
    const [A, B] = [crew[1], crew[2]];
    pole.visible = A.group.visible && B.group.visible;
    api.middle = clamp((A.group.position.x + B.group.position.x) / 2 / 5, -1, 1);
    if (pole.visible) {
      a.copy(B.group.position);
      b2.copy(A.group.position);
      a.y += 0.99;
      b2.y += 0.99;
      mid.copy(a).add(b2).multiplyScalar(0.5);
      pole.position.copy(mid);
      pole.quaternion.setFromUnitVectors(Z, b2.sub(a).normalize());
      const v = dt > 0 ? clamp((walked - last) / Math.max(dt, 0.001), 0, 3) : 0;
      spin += (-swing * 26 - spin * 1.5 + Math.sin(time * 4.4) * 1.6 * Math.min(v, 1.4)) * dt;
      swing = clamp(swing + spin * dt, -0.75, 0.75);
      load.rotation.set(swing * 0.55, 0, swing);
    }
    last = walked;
    shown += ((awake ? 1 : 0) - shown) * (1 - Math.exp(-dt * (awake ? 18 : 9)));
    const g = crew[0].group;
    mark.visible = shown > 0.04 && g.visible;
    mark.position.set(g.position.x, g.position.y + 1.45 + Math.sin(shown * PI) * 0.12, g.position.z);
    mark.scale.setScalar(Math.max(shown, 0.001));
    mark.rotation.z = Math.sin(time * 7) * 0.05;
  };
  return api;
}
