// The site: a quarry in the cheese, a crane, a bell, and those who work there. They keep going as long as the cat sleeps.
import * as THREE from 'three/webgpu';
import { cloth } from '../../engine/kit.js';
import { hang, veer } from '../../engine/place.js';
import { makeMouse } from './mice.js';
import { drawQuarry, drawCrane, drawWheel, drawWorks, drawBell, drawClapper, G, CRANE, WHEEL, AIM, REACH, TIP } from './works.js';
import { C } from './style.js';
import { toBlock, clamp, lerp } from './layout.js';

const { PI, sin, cos } = Math,
  HOOK = 0.74, // from the tip of the arm down to the bell when it is up
  LOOP = 0.46, // from the hook to where the bell begins
  DEEP = 0.5, // how far it comes down and goes up again
  DRUM = 0.2; // the rope runs over this radius, so the wheel turns that much more

// back: the part of the cat that goes up and down with her breath. One of them stands on it
export function buildSite({ make, back, fine }) {
  const works = make(
      (b) => {
        drawQuarry(b, fine);
        drawCrane(b);
        drawWorks(b);
      },
      true,
      true,
    ),
    folks = new THREE.Group(),
    crane = hang(new THREE.Group(), folks, ...CRANE);
  crane.rotation.y = AIM;
  const wheel = hang(make(drawWheel, true, true), crane, ...WHEEL),
    line = hang(
      make((b) => b.limb('rope', '#e6d2a8', [0, 0, 0], [0, -1, 0], 0.035)),
      crane,
      REACH,
      TIP,
    ),
    bell = hang(new THREE.Group(), crane, REACH, TIP - HOOK + LOOP), // it turns round the hook
    clapper = hang(make(drawClapper), bell, 0, -0.25 - LOOP, 0);
  hang(make(drawBell), bell, 0, -LOOP, 0);

  // ---- who does what. `does`: how somebody moves while at work
  const crew = [];
  const who = (does, parent, [x, y, z], ry, o) => {
    const m = makeMouse(make, { hold: 'work', scarf: C.scarf, ...o });
    hang(m.group, parent, x, y, z);
    m.group.rotation.y = ry;
    const one = { ...m, does, lean: o.lean || 0, ry, y, nth: crew.length };
    m.trunk.rotation.x = one.lean;
    if (o.sits) m.feet.forEach((f, i) => f.position.set(i ? 0.12 : -0.12, 0.02, 0.2));
    crew.push(one);
    return one;
  };
  const ground = (x, z, up = 0) => [x, G(x, z) + up, z],
    SITS = [0, 0.05, -0.16];
  const runner = who('runs', crane, [WHEEL[0], 0.46, 0], PI / 2, { fur: 0, size: 1.02, lean: 0.3 });
  who('looks', crane, [5.35, 5.08, 0], PI / 2, { fur: 2, scarf: C.scarf2, leg: SITS, size: 0.85, lean: 0.35 });
  who('pushes', folks, [-4.62, 0.12, -1.72], 0, { fur: 1, scarf: C.scarf2, lean: 0.42 });
  who('eats', folks, ground(7.05, 3.12, 0.56), 0.6, { fur: 2, scarf: C.scarf2, leg: SITS, size: 0.95, lean: 0.12, sits: true }).trunk.add(
    make((b) => b.box('cheese', '#ffd05c', [0.17, 0.14, 0.12], [0, 0.29, 0.33], { round: 0.2, ink: 0.5 })),
  );
  who('saws', folks, ground(6.97, -2.98), PI, { fur: 3, size: 0.95, lean: -0.15 });
  who('saws back', folks, ground(6.97, -5.28), 0, { fur: 2, size: 0.95, lean: -0.15 });
  who('nods', folks, ground(4.72, 6.4), 1.9, { fur: 1, lean: 0.3 });
  who('nods', folks, ground(6.75, 4.95), -0.9, { fur: 0, scarf: C.scarf2, hold: 'hush', lean: 0.1 });
  // the one on her back tells the crane what to do. Green: go on. Red: stop. White: we give up
  const flagger = who('signals', back, [-0.05, 3.3, -1.55], -0.35, { fur: 3, hold: 'none', size: 1.12 }),
    arms = [-1, 1].map((s) => {
      const arm = hang(new THREE.Group(), flagger.trunk, s * 0.13, 0.31, 0.05);
      arm.add(make((b) => b.limb('fur', C.mouse[3], [0, 0, 0], [0, 0.4, 0], 0.05, 0.042)));
      return arm;
    }),
    flag = (arm, colour, w, h) =>
      hang(
        make((b) => {
          const s = arm ? 1 : -1;
          b.limb('wood', C.wood3, [0, -0.12, 0], [0, 0.3 + h, 0], 0.024);
          for (const side of cloth(w, h, (x) => 0.05 * Math.sin((x / w) * 6.5), 10, 1))
            b.add(side, 'cloth', colour, { p: [s * (w / 2), 0.28 + h, 0], ink: 0.8 });
        }),
        arms[arm],
        0,
        0.4,
        0,
      ),
    flags = { green: flag(1, '#4fae6a', 0.6, 0.42), red: flag(1, C.red, 0.7, 0.5), white: flag(1, '#ffffff', 0.95, 0.64) },
    // how far each arm leans out, 0 straight up, and how large each flag is
    pose = { left: 2.4, right: 0.6, green: 1, red: 0, white: 0 };

  const [cx, cz] = toBlock(-2.5, 1.2), // her face
    v = new THREE.Vector3();
  let clock = 0, // stands still when they do
    down = 0,
    swing = 0,
    speed = 0,
    before = 0,
    clang = 9; // seconds since somebody rang it
  // flow: 1 at work, 0 stock-still, more in a great hurry. mood: how awake she is
  function update(time, dt, flow, mood) {
    clock += dt * Math.min(flow, 2.4);
    const was = down;
    down = (1 - cos(clock * 0.33)) / 2;
    const wound = ((down - was) * DEEP) / DRUM; // by how much the wheel has turned
    wheel.rotation.z += wound;
    line.scale.y = HOOK - 0.48 + down * DEEP;
    bell.position.y = TIP - HOOK + LOOP - down * DEEP;
    // the bell is heavy: it hardly moves, but it goes on when everything else stops
    if (mood !== before) speed += mood > before ? 0.5 * mood : 0;
    before = mood;
    speed += (-swing * 9 - speed * 0.6 + sin(time * 1.1) * 0.05 * flow) * dt;
    swing += speed * dt;
    bell.rotation.set(swing * 0.4, 0.5, swing);
    clapper.rotation.z = clamp(-speed * 0.3, -0.5, 0.5);
    clang += dt;
    signal(time, dt, mood);

    const turn = dt ? wound / dt : 0;
    runner.ry = veer(runner.ry, turn > 0 ? -PI / 2 : PI / 2, Math.abs(turn) > 0.03 ? 1 - Math.exp(-dt * 7) : 0);
    const alert = mood > 0;
    for (const o of crew) {
      const t = clock * (1 + (o.nth % 3) * 0.13) + o.nth * 1.7,
        { trunk, head, feet, group, eyes } = o;
      let lean = o.lean,
        side = 0,
        hop = 0,
        look = sin(time * 0.6 + o.nth * 2) * 0.22,
        nod = 0;
      if (o.does === 'runs') {
        const s = wheel.rotation.z * 3.4;
        feet.forEach((f, i) => {
          const q = s + i * PI;
          f.position.set(i ? 0.1 : -0.1, Math.max(0, sin(q)) * 0.13, cos(q) * 0.16 * (turn > 0 ? 1 : -1));
        });
        lean = 0.12 + clamp(Math.abs(turn) * 0.45, 0, 0.3);
        look = 0;
      } else if (o.does === 'pushes') {
        const push = sin(t * 2.2);
        lean += push * 0.09;
        feet.forEach((f, i) => f.position.set(i ? 0.1 : -0.1, 0, (i ? -1 : 1) * 0.1 + push * 0.03));
        look *= 0.3;
      } else if (o.does.startsWith('saws')) {
        lean += sin(clock * 3.6) * (o.does === 'saws' ? 0.2 : -0.2); // one pulls while the other gives
        look *= 0.3;
      } else if (o.does === 'eats') {
        lean += Math.max(0, sin(t * 0.8)) * 0.1;
        nod = Math.max(0, sin(t * 0.8)) * (0.2 + sin(t * 9) * 0.06);
      } else if (o.does === 'signals') {
        side = sin(t * 1.9) * 0.07;
        look = sin(t * 0.7) * 0.5;
      } else {
        lean += sin(t * 1.1) * 0.05;
        nod = sin(t * 1.7) * 0.1;
      }
      if (alert) {
        // everybody looks round at her
        group.getWorldPosition(v);
        const to = Math.atan2(cx - v.x, cz - v.z) - (o.group.parent === crane ? AIM : 0) - o.ry;
        look = clamp(Math.atan2(sin(to), cos(to)), -1.3, 1.3);
        nod = v.y > 2.5 ? 0.25 : -0.12;
        side += sin(time * 15 + o.nth * 2) * 0.012;
        hop = mood === 2 && flow > 1 ? Math.abs(sin(time * 9 + o.nth)) * 0.1 : 0;
      }
      const soon = 1 - Math.exp(-dt * (alert ? 12 : 5));
      group.position.y = o.y + hop;
      group.rotation.y = o.ry;
      trunk.rotation.set(lerp(trunk.rotation.x, lean, soon), 0, lerp(trunk.rotation.z, side, soon));
      head.rotation.set(lerp(head.rotation.x, nod, soon), lerp(head.rotation.y, look, soon), 0);
      eyes.scale.set(alert ? 1.25 : 1, alert ? 1.4 : (time + o.nth * 1.3) % 3.7 < 0.13 ? 0.12 : 1, 1);
    }
  }
  function signal(time, dt, mood) {
    const t = clock * 1.9,
      fright = sin(time * 26) * 0.05,
      want = [
        { left: 2.45, right: 0.75 + sin(t) * 0.55, green: 1, red: 0, white: 0 },
        { left: 0.9, right: 0.1 + fright, green: 0, red: 1, white: 0 },
        { left: 0.5 + sin(time * 9) * 0.2, right: 0.25 + sin(time * 9) * 0.6, green: 0, red: 0, white: 1 },
      ][mood];
    for (const [k, v] of Object.entries(want)) pose[k] = lerp(pose[k], v, 1 - Math.exp(-dt * (mood ? 16 : 5)));
    arms[0].rotation.z = pose.left;
    arms[1].rotation.z = -pose.right;
    for (const k of ['green', 'red', 'white']) {
      flags[k].visible = pose[k] > 0.05;
      flags[k].scale.setScalar(Math.max(pose[k], 0.001));
    }
  }
  return {
    works,
    folks,
    update,
    flagger,
    // where the bell is, for whoever wants to press it: middle and radius
    bell: [bell, 0, -0.72 - LOOP, 0, 1.05],
    ring() {
      speed += (speed < 0 ? -1 : 1) * 0.9;
      clang = 0;
    },
    get clang() {
      return clang;
    },
  };
}
