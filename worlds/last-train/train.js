// The last train: two cars that leave their tunnel, go once round the shop through the air and come home.
import { THREE, PI, INK, eyes, clamp, lerp, smooth, hang } from '../../engine/kit.js';
import { LINE, CZ } from './layout.js';
import { C } from './style.js';
import { letter } from '../../engine/letters.js';

LINE.arcLengthDivisions = 900;
LINE.updateArcLengths();
const L = LINE.getLength(),
  HOME = (() => {
    let best = 0,
      d = 9;
    const p = new THREE.Vector3();
    for (let i = 0; i < 1200; i++) {
      LINE.getPointAt((i / 1200) * 0.3, p);
      const e = Math.abs(p.x - 1.8) + Math.abs(p.z - CZ);
      if (e < d) {
        d = e;
        best = (i / 1200) * 0.3 * L;
      }
    }
    return best;
  })(),
  GAP = 4.62;

function car(make, w, front) {
  const g = new THREE.Group(),
    door = front ? -0.5 : 0,
    half = w / 2;
  g.add(
    make(
      (b) => {
        b.box('train', C.cream, [w, 1.95, 1.85], [0, 0.15, 0], { round: 0.38 });
        b.box('train', C.green, [w + 0.03, 0.5, 1.9], [0, -0.42, 0], { round: 0.2, ink: 0.4 });
        b.box('train', '#ffcf55', [w + 0.035, 0.05, 1.91], [0, -0.12, 0], { ink: 0 });
        b.box('metal', '#5a5d80', [w * 0.94, 0.22, 1.5], [0, -0.88, 0], { ink: 0.6 });
        for (const s of [-1, 1])
          for (const q of [-0.3, 0.3])
            for (const z of [-0.8, 0.86])
              b.cyl('metal', '#474a6a', 0.17, 0.17, 0.1, [s * w * 0.32 + q, -1.0, z], { r: [PI / 2, 0, 0], ink: 0.6 });
        for (let i = 0; i < 3; i++)
          b.box('metal', '#c9c2b4', [0.7, 0.13, 0.7], [-w * 0.3 + i * w * 0.3, 1.17, 0], { ink: 0.5, round: 0.4 });
        const win = (x, z, k = 0.72) => {
          const s = Math.sign(z);
          b.box('glow', C.warm, [k, 0.62, 0.05], [x, 0.42, z * 0.93], { round: 0.35, ink: 0, shine: 0.9 });
          b.tube(
            'metal',
            '#c9c2b4',
            [
              [x - k / 2, 0.14, s * 0.95],
              [x - k / 2, 0.7, s * 0.95],
              [x + k / 2, 0.7, s * 0.95],
              [x + k / 2, 0.14, s * 0.95],
              [x - k / 2, 0.14, s * 0.95],
            ],
            0.028,
            0.028,
            { ink: 0.4, steps: 24 },
          );
        };
        for (const x of front ? [-1.45, 0.42, 1.38] : [-1.8, -0.87, 0.87, 1.8]) {
          win(x, 1, front && x > 1 ? 0.6 : 0.72);
          win(x, -1, 0.72);
        }
        // the doorway stands in front of the green band and the yellow line (0.955), and behind the front of the closed doors (0.992): level with either, the two flicker
        b.box('glow', '#fff0c4', [0.84, 1.42, 0.04], [door, -0.02, 0.95], { ink: 0, shine: 0.95 });
        for (const x of [-0.46, 0.46]) b.box('metal', '#c9c2b4', [0.05, 1.56, 0.07], [door + x, -0.02, 0.945], { ink: 0.5 });
        b.box('metal', '#c9c2b4', [0.97, 0.05, 0.07], [door, 0.77, 0.945], { ink: 0.5 });
        b.box('metal', '#5a5d80', [0.9, 0.05, 0.16], [door, -0.77, 0.99], { ink: 0.5 });
        const pas = (x, c, ear, e2 = c) => {
          b.ball('fur', c, 0.19, [x, 0.3, 0.9], { s: [1, 0.95, 0.45], ink: 0.5 });
          if (ear) for (const s of [-1, 1]) b.ball('fur', e2, ear, [x + s * 0.14, 0.48, 0.9], { s: [1, 1, 0.4], ink: 0.4 });
          eyes(b, x, 0.33, 0.985, 0.07, 0.026);
        };
        if (front) {
          pas(0.42, '#ffb3a0', 0.06);
          pas(1.38, '#8f7fb8', 0.065);
        } else {
          pas(-1.8, '#efe0cf', 0.09);
          pas(0.87, '#b98a62', 0.07);
          pas(1.8, '#ffffff', 0);
        }
        if (front) {
          b.box('glow', '#cfeaf6', [0.05, 0.72, 1.35], [half, 0.42, 0], { round: 0.4, ink: 0.7, shine: 0.45 });
          b.box('sign', '#2d2f4f', [0.06, 0.24, 0.9], [half + 0.01, 0.93, 0], { ink: 0.5 });
          [...'終電'].forEach((ch, i) =>
            b.add(letter(ch, 0.01), 'glow', '#ffc04a', {
              p: [half + 0.045, 0.93, 0.15 - i * 0.3],
              r: [0, PI / 2, 0],
              s: [0.24, 0.24, 1],
              ink: 0,
            }),
          );
          for (const z of [-0.6, 0.6]) {
            b.ball('glow', '#fff6c8', 0.14, [half + 0.02, -0.4, z], { ink: 0.8 });
            b.halo('#ffe08a', 1.1, [half + 0.2, -0.4, z]);
          }
          b.box('metal', '#5a5d80', [0.25, 0.2, 1.5], [half, -0.86, 0], { ink: 0.6 });
          b.ball('fur', '#e6c9a0', 0.2, [half - 0.02, 0.4, 0.1], { s: [0.4, 1, 1], ink: 0.4 });
          b.box('cloth', '#3f6fa8', [0.12, 0.12, 0.42], [half, 0.6, 0.1], { ink: 0.5, round: 0.4 });
          for (const s of [-1, 1]) b.ball('dark', INK, 0.026, [half + 0.07, 0.42, 0.1 + s * 0.08], { ink: 0 });
        } else {
          b.box('glow', '#ff8f7a', [0.04, 0.12, 0.2], [-half - 0.01, -0.36, 0.6], { ink: 0.5 });
          b.box('glow', '#ff8f7a', [0.04, 0.12, 0.2], [-half - 0.01, -0.36, -0.6], { ink: 0.5 });
          b.box('glow', C.warm, [0.05, 0.62, 0.62], [-half, 0.42, 0], { round: 0.35, ink: 0.6, shine: 0.9 });
        }
        b.box('metal', '#474a6a', [0.2, 1.5, 1.4], [front ? -half - 0.1 : half + 0.06, 0.05, 0]);
        for (let i = 0; i < 2; i++)
          b.box('metal', '#5a5d80', [0.03, 1.55, 1.45], [(front ? -half - 0.14 : half + 0.04) + i * 0.07, 0.05, 0], { ink: 0.3 });
      },
      true,
      true,
    ),
  );
  const leaves = [-1, 1].map(() =>
    hang(
      make(
        (b) => {
          b.box('train', '#e9dfca', [0.42, 1.48, 0.04], [0, 0, 0], { ink: 0.6, round: 0.2 });
          b.box('glow', C.warm, [0.26, 0.6, 0.05], [0, 0.37, 0.005], { ink: 0.35, shine: 0.9, round: 0.3 });
          b.box('train', C.green, [0.426, 0.1, 0.048], [0, -0.4, 0], { ink: 0 });
        },
        false,
        true,
      ),
      g,
      0,
      -0.02,
      0.972,
    ),
  );
  return { g, leaves, door, w };
}

export function makeTrain(make) {
  const group = new THREE.Group(),
    cars = [car(make, 4.1, true), car(make, 4.7, false)];
  cars.forEach((c) => group.add(c.g));
  const a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    f = new THREE.Vector3(),
    up = new THREE.Vector3(),
    side = new THREE.Vector3(),
    q = new THREE.Vector3(),
    M = new THREE.Matrix4(),
    tail = new THREE.Vector3(),
    point = (s, out) => LINE.getPointAt((((s % L) + L) % L) / L, out);
  let s = HOME,
    from = HOME,
    to = HOME,
    t = 9,
    last = 1,
    open = 0,
    arriving = false;
  const place = () =>
    cars.forEach((c, i) => {
      // each car rides on two points of the line and leans into the bends
      const at = s - i * GAP,
        r = c.w * 0.32;
      point(at + r, a);
      point(at - r, b);
      f.subVectors(a, b).normalize();
      q.copy(a).add(b).multiplyScalar(0.5);
      point(at, side).sub(q);
      point(at + 1.6, a);
      point(at - 1.6, b);
      const bend = point(at, tail).clone().multiplyScalar(-2).add(a).add(b);
      up.set(0, 1, 0).addScaledVector(bend, 0.55).normalize();
      side.crossVectors(f, up).normalize();
      up.crossVectors(side, f);
      M.makeBasis(f, up, side);
      c.g.position.copy(q);
      c.g.quaternion.setFromRotationMatrix(M);
    });
  // gathers speed, holds it, slows down
  const ramp = (k) => {
    const e = 0.2,
      v = 1 / (1 - e);
    return k < e ? (v * k * k) / (2 * e) : k > 1 - e ? 1 - (v * (1 - k) ** 2) / (2 * e) : v * (k - e / 2);
  };
  return {
    group,
    cars,
    L,
    get gone() {
      return t < last;
    },
    get way() {
      return clamp(t / last);
    },
    nose: (v) => cars[0].g.localToWorld(v.set(2.2, 0, 0)),
    tail: (v) => cars[1].g.localToWorld(v.set(-2.4, -0.3, 0)),
    go(time = 7.2) {
      from = HOME;
      to = HOME + L;
      t = 0;
      last = time;
      arriving = false;
    },
    arrive(time = 2.9) {
      from = HOME + L - 24;
      to = HOME + L;
      t = 0;
      last = time;
      arriving = true;
    },
    rest(o = 0) {
      t = last;
      s = HOME;
      open = o;
      place();
    }, // `arrive`: out of nowhere, already on its way
    update(time, dt, doors) {
      t = Math.min(last, t + dt);
      const k = clamp(t / last);
      s = t >= last ? HOME : lerp(from, to, arriving ? 1 - (1 - k) ** 1.7 : ramp(k));
      place();
      open += (doors - open) * (1 - Math.exp(-dt * 7));
      cars.forEach((c, i) => {
        c.leaves.forEach((l, j) => (l.position.x = c.door + (j ? 1 : -1) * (0.21 + open * (i ? 0.4 : 0.38))));
        c.g.scale.setScalar(arriving && t < last ? 0.001 + smooth(i * 0.1, 0.35 + i * 0.1, t) : 1);
        if (t < last) c.g.translateY(Math.sin(time * 5 + i * 1.4) * 0.05 * smooth(0, 0.2, k) * smooth(1, 0.85, k));
      });
    },
  };
}
