// The cat. She sleeps; breath, tail and ears go on by themselves. `mood` tells how awake she is: 0 asleep, 1 one eye, 2 wide awake.
import * as THREE from 'three/webgpu';
import { Fn, cameraPosition, dot, float, mix, normalWorld, normalize, positionWorld, smoothstep, vec3 } from 'three/tsl';
import { hang } from '../../engine/place.js';
import { cone, egg, mesh, smin } from '../../engine/sdf.js';
import { lerp, smooth, noise, clamp } from './layout.js';
import { C } from './style.js';

const all =
  (k, ...parts) =>
  (p) => {
    let d = parts[0](p);
    for (let i = 1; i < parts.length; i++) d = smin(d, parts[i](p), k);
    return d;
  };
const K = Object.fromEntries(['fur', 'fur2', 'white', 'pink'].map((k) => [k, new THREE.Color(C[k])])),
  c = new THREE.Color();

const TAIL = 28,
  HEAD = [-2.55, 1.72, 0.75];

export function makeCat(make, look, fine = 1) {
  const cat = new THREE.Group(),
    body = hang(new THREE.Group(), cat);
  {
    // trunk, haunch and paws in one piece
    const trunk = all(0.9, egg(2.3, 1.45, -1.9, 2.5, 2.0, 2.15), egg(0.2, 1.5, -2.0, 2.4, 1.85, 1.95), egg(-1.8, 1.3, -1.4, 1.9, 1.6, 1.8)),
      leg = all(0.35, egg(2.75, 1.0, -0.25, 1.75, 1.35, 1.15), cone([2.9, 0.3, 0.75], [0.75, 0.27, 1.05], 0.44, 0.38));
    const arm = (a, b2) => cone(a, b2, 0.52, 0.45),
      arms = all(0.1, arm([-1.7, 0.5, -0.3], [-1.45, 0.34, 2.65]), arm([-3.0, 0.5, -0.4], [-3.5, 0.34, 2.5])),
      shape = all(0.3, trunk, leg, arms);
    body.add(
      make((b) => {
        b.add(mesh(shape, [-4.6, -0.2, -4.5], [5.2, 4.0, 3.6], 0.115 * fine), 'fur', '#fff', {
          paint: (x, y, z) => {
            const u = x + Math.sin(y * 1.7 + 0.6) * 0.35 + (noise(x * 1.3 + 20, y * 1.3 + z + 20) - 0.5) * 0.5,
              low = z > -0.6 && x > 1.2 ? 0.95 : 1.35,
              k = Math.sin(u * 3.3),
              wide = lerp(0.95, 0.35, smooth(low, 3.1, y));
            c.copy(K.fur).lerp(K.fur2, smooth(wide - 0.04, wide + 0.04, k) * smooth(low - 0.1, low + 0.15, y));
            const paw = Math.max(
              smooth(1.86, 1.89, z + Math.sin(x * 5) * 0.06) * smooth(-0.6, -0.9, x),
              x > 0 ? smooth(1.42, 1.39, x + Math.sin(z * 6) * 0.05) * smooth(0.45, 0.6, z) : 0,
            );
            return c.lerp(K.white, Math.max(paw, smooth(0.5, 0.3, y) * smooth(0.6, 0, z)));
          },
        });
        for (const [x, z, y] of [
          [-1.47, 3.07, 0.36],
          [-3.55, 2.92, 0.36],
        ])
          for (const s of [-1, 1])
            b.tube(
              'ink',
              C.dark,
              [
                [x + s * 0.15, y + 0.2, z - 0.16],
                [x + s * 0.16, y + 0.02, z - 0.015],
                [x + s * 0.15, y - 0.16, z - 0.06],
              ],
              0.02,
              0.02,
              { ink: 0 },
            ); // toes
        for (const s of [-1, 1])
          b.tube(
            'ink',
            C.dark,
            [
              [0.43, 0.46, 1.08 + s * 0.14],
              [0.375, 0.3, 1.09 + s * 0.15],
              [0.42, 0.14, 1.08 + s * 0.14],
            ],
            0.018,
            0.018,
            { ink: 0 },
          );
      }),
    );
  }

  // ---- the head
  const head = hang(new THREE.Group(), cat, ...HEAD),
    skull = all(
      0.45,
      egg(0, 0.05, 0, 1.78, 1.42, 1.38),
      egg(-0.95, -0.42, 0.32, 0.86, 0.74, 0.82),
      egg(0.95, -0.42, 0.32, 0.86, 0.74, 0.82),
    ),
    snout = all(0.2, egg(-0.3, -0.5, 1.22, 0.42, 0.33, 0.34), egg(0.3, -0.5, 1.22, 0.42, 0.33, 0.34), egg(0, -0.82, 1.0, 0.36, 0.24, 0.32)),
    face = all(0.16, skull, snout);
  const front = (x, y, out = 0) => {
    let a = 0,
      b = 2.4;
    for (let i = 0; i < 24; i++) {
      const m = (a + b) / 2;
      if (face([x, y, m]) < 0) a = m;
      else b = m;
    }
    return [x, y, a + out];
  }; // the point of the face at (x, y)
  head.add(
    make((b) => {
      b.add(mesh(face, [-2.1, -1.6, -1.7], [2.1, 1.7, 1.9], 0.095 * fine), 'fur', '#fff', {
        paint: (x, y, z) => {
          const brow = [0, 0.4, 0.8].reduce(
              (k, m) =>
                Math.max(
                  k,
                  smooth(0.13, 0.07, Math.abs(Math.abs(x) - m - (y - 0.7) * m * 0.25)) * smooth(0.62 + m * 0.12, 0.8 + m * 0.12, y),
                ),
              0,
            ),
            side =
              Math.abs(x) > 1.25
                ? smooth(0.1, 0.05, Math.abs(y + 0.1 + (Math.abs(x) - 1.6) * 0.2)) +
                  smooth(0.1, 0.05, Math.abs(y + 0.48 + (Math.abs(x) - 1.6) * 0.1))
                : 0;
          c.copy(K.fur).lerp(K.fur2, Math.max(brow * smooth(-0.9, -0.5, z), side * smooth(1.25, 1.4, Math.abs(x)) * smooth(-0.6, -0.3, z)));
          return c.lerp(
            K.white,
            z > 0.4
              ? Math.max(
                  smooth(0.05, -0.05, snout([x, y, z]) - 0.02),
                  smooth(0.14, 0.09, Math.abs(x) + Math.max(0, y - 0.1) * 0.35) * smooth(0.55, 0.45, y),
                  smooth(-0.62, -0.7, y),
                )
              : 0,
          );
        },
      });
      b.add(new THREE.SphereGeometry(0.15, 16, 12), 'nose', C.pink, { p: front(0, -0.3, 0.02), s: [1.15, 0.75, 0.7], ink: 0.5 });
      b.tube(
        'ink',
        C.dark,
        [front(-0.36, -0.6, 0.012), front(-0.2, -0.68, 0.012), front(0, -0.54, 0.012), front(0.2, -0.68, 0.012), front(0.36, -0.6, 0.012)],
        0.024,
        0.024,
        { ink: 0, steps: 24 },
      );
      b.tube('ink', C.dark, [front(0, -0.38, 0.012), front(0, -0.54, 0.012)], 0.022, 0.022, { ink: 0 });
      for (const s of [-1, 1]) {
        b.ball('blush', C.pink, 0.2, front(s * 1.12, -0.42, -0.02), { s: [1.1, 0.6, 0.25], r: [0, s * 0.7, 0], ink: 0 });
        for (const [y, a] of [
          [-0.42, 0.16],
          [-0.56, -0.02],
          [-0.7, -0.2],
        ]) {
          const p = front(s * 0.62, y, 0);
          b.tube('ink', C.white, [p, [s * 1.35, y + a * 0.7, 1.35], [s * 2.05, y + a * 1.1 - 0.06, 1.05]], 0.02, 0.008, { ink: 0.45 });
        }
      }
    }),
  );
  const ears = [-1, 1].map((s) =>
    hang(
      make((b) => {
        const ear = (r0, r1, h, z) => {
          const k = cone([0, 0, 0], [s * 0.24, h, 0], r0, r1);
          return mesh((p) => k([p[0], p[1], (p[2] - z) * 1.9]) * 0.62, [-1.1, -0.8, -0.7], [1.1, 1.5, 0.7], 0.085);
        };
        b.add(ear(0.62, 0.12, 1.0, 0), 'fur', C.fur);
        b.add(ear(0.4, 0.06, 0.78, 0.17), 'fur', C.pink, { ink: 0 });
      }),
      head,
      s * 1.08,
      0.98,
      0.02,
    ),
  );
  ears.forEach((e, i) => {
    e.rotation.set(-0.05, (i ? 1 : -1) * 0.25, (i ? -1 : 1) * 0.2);
  });

  const EYE = [0.76, 0.02],
    shut = [-1, 1].map((s) => {
      const q = front(s * EYE[0], EYE[1], 0),
        g = hang(new THREE.Group(), head, ...q);
      g.add(
        make(
          (b) =>
            b.tube(
              'ink',
              C.dark,
              [-1, -0.55, 0, 0.55, 1].map((k) => {
                const p = front(s * EYE[0] + k * 0.33, EYE[1] + 0.06 - (1 - k * k) * 0.17, 0.014);
                return [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
              }),
              0.045,
              0.045,
              { ink: 0, steps: 20 },
            ),
          false,
        ),
      );
      return g;
    });
  const open = [-1, 1].map((s) => {
    const g = hang(new THREE.Group(), head, ...front(s * EYE[0], EYE[1], -0.07));
    g.rotation.set(-0.02, s * 0.42, 0);
    g.add(make((b) => b.ball('glow', C.eye, 0.42, [0, 0, 0], { s: [1, 1, 0.42], ink: 1 }), false));
    return g;
  });
  const pupils = open.map((g) =>
    hang(
      make((b) => {
        b.ball('dark', C.dark, 0.2, [0, 0, 0], { s: [0.62, 1.45, 0.3], ink: 0 });
        b.ball('glow', '#ffffff', 0.065, [0.07, 0.13, 0.05], { s: [1, 1, 0.4], ink: 0 });
      }, false),
      g,
      0,
      0,
      0.15,
    ),
  );

  // ---- the tail: rods along a curve that is bent anew in every frame
  const curve = new THREE.CatmullRomCurve3(
      [
        [3.9, 1.0, -2.3],
        [5.3, 0.62, -1.5],
        [5.75, 0.46, 0.0],
        [5.55, 0.44, 1.6],
        [5.35, 0.46, 2.75],
        [5.62, 0.12, 3.62],
        [5.72, -1.1, 3.78],
        [5.78, -2.5, 3.82],
      ].map((p) => new THREE.Vector3(...p)),
    ),
    rest = curve.points.map((p) => p.clone());
  const thick = (k) => lerp(0.46, 0.31, k) * (k > 0.97 ? 0.94 : 1),
    links = Array.from({ length: TAIL }, (_, i) => {
      const k = i / (TAIL - 1);
      return hang(
        make((b) =>
          b.limb(
            'fur',
            k > 0.86 ? C.white : i % 6 > 3 ? C.fur2 : C.fur,
            [0, 0, -0.17],
            [0, 0, 0.17],
            thick(k),
            thick(Math.min(1, k + 0.05)),
          ),
        ),
        cat,
      );
    });
  const p0 = new THREE.Vector3(),
    p1 = new THREE.Vector3();

  // ---- the bubble at her nose: it swells with every breath
  const skin = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  const facing = Fn(() => dot(normalize(normalWorld), normalize(cameraPosition.sub(positionWorld))).abs());
  skin.colorNode = Fn(() =>
    mix(vec3(...new THREE.Color('#4f7fb6').toArray()), vec3(...new THREE.Color('#cfeaff').toArray()), smoothstep(0.24, 0.42, facing())),
  )();
  skin.opacityNode = Fn(() => mix(float(1), float(0.5), smoothstep(0.24, 0.42, facing())))();
  const bubble = hang(new THREE.Group(), head, 0.12, -0.34, 1.6),
    film = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), skin);
  film.position.set(0.88, -0.16, 0.5);
  film.renderOrder = 6;
  const shine = make((b) => {
    b.ball('glow', '#ffffff', 0.17, [0.52, 0.32, 1.12], { s: [1.2, 0.8, 0.5], r: [0, 0, 0.6], ink: 0 });
  }, false);
  bubble.add(film, shine);

  const state = { eyes: [0, 0], lift: 0, twitch: 0, puff: 1, air: 0 };
  // mood: how awake. look: where the eyes go, -1 left .. 1 right. dt 0 leaves everything where it is
  function update(time, dt, mood, gaze) {
    const wave = Math.sin(time * 1.45),
      in_ = wave * 0.5 + 0.5,
      asleep = mood === 0;
    body.scale.set(1 + in_ * 0.008, 1 + in_ * 0.034, 1 + in_ * 0.012);
    const ease = (v, to, k) => v + (to - v) * (1 - Math.exp(-dt * k));
    state.lift = ease(state.lift, mood === 2 ? 1 : 0, mood === 2 ? 12 : 2.4);
    state.eyes[1] = ease(state.eyes[1], mood >= 1 ? 1 : 0, mood ? 14 : 5);
    state.eyes[0] = ease(state.eyes[0], mood === 2 ? 1 : 0, mood ? 16 : 5);
    state.puff = asleep ? ease(state.puff, 1, 0.9) : 0;
    state.twitch = Math.max(0, state.twitch - dt * 1.6);
    head.position.set(HEAD[0], HEAD[1] + in_ * 0.05 + state.lift * 0.5, HEAD[2]);
    head.rotation.set(
      0.04 - in_ * 0.025 - state.lift * 0.14,
      0.1 + state.lift * gaze * 0.22,
      0.09 * (1 - state.lift) + Math.sin(time * 0.6) * 0.008,
    );
    ears.forEach((e, i) => {
      const own = Math.max(0, Math.sin(time * 0.53 + i * 2.1) - 0.965) * 20,
        t = Math.max(state.twitch, own) * Math.sin(time * 15 + i);
      e.rotation.z = (i ? -1 : 1) * (0.2 - state.lift * 0.12) + t * 0.16;
      e.rotation.x = -0.05 - state.lift * 0.05;
    });
    open.forEach((g, i) => {
      const k = state.eyes[i];
      g.visible = k > 0.06;
      g.scale.set(1, Math.max(0.01, k * (i && mood < 2 ? 0.8 : 1)), 1);
      shut[i].visible = k <= 0.06;
      pupils[i].position.x = gaze * 0.17;
    });
    const s = clamp(state.puff) * (0.3 + 0.5 * smooth(-1, 1, Math.sin(time * 1.45 - 1.1)));
    bubble.visible = s > 0.02;
    bubble.scale.setScalar(Math.max(s, 0.001));
    state.air = s;
    rest.forEach((p, i) => {
      const k = Math.max(0, i - 2) / 5,
        sway = Math.sin(time * 1.1 - i * 0.55) * 0.42 * k * k + state.lift * Math.sin(time * 6 - i * 0.7) * 0.3 * k;
      curve.points[i].set(
        p.x - sway * 0.707,
        p.y + (i > 1 && i < 5 ? 0 : 0) + (i > 5 ? Math.abs(sway) * 0.3 + state.lift * 0.5 * k : 0),
        p.z + sway * 0.707,
      );
    });
    curve.updateArcLengths();
    links.forEach((o, i) => {
      curve.getPointAt(i / (TAIL - 1), p0);
      curve.getTangentAt(i / (TAIL - 1), p1);
      o.position.copy(p0);
      o.quaternion.setFromUnitVectors(Z, p1);
    });
  }
  return {
    group: cat,
    body,
    head,
    bubble: film,
    update,
    twitch: () => {
      state.twitch = 1;
    },
  };
}
const Z = new THREE.Vector3(0, 0, 1);
