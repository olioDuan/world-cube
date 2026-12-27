// A cat asleep on a cube of cheese, and the mice who want to hang a bell on her.
import * as THREE from 'three/webgpu';
import { rise, sprout } from '../../engine/mount.js';
import { drawCheese } from './cheese.js';
import { makeCat } from './cat.js';
import { makeMouse, makeProcession } from './mice.js';
import { buildRooms } from './rooms.js';
import { buildSite } from './site.js';
import { H, TURN, SHIFT, clamp, lerp, smooth } from './layout.js';
import { STYLE, C } from './style.js';

const world = {
  label: 'A cat asleep on a block of cheese while mice get ready to lower a bell on her. Press to wake her.',
  style: STYLE,
  height: H,
  frame: { tall: 23.4, wide: 24, middle: -2.2 },
  async build({ look, make, sparks, root, fine, breathe, still, tell }) {
    const cheese = make((b) => drawCheese(b, fine)),
      top = new THREE.Group();
    await breathe();
    const cat = makeCat(make, look, fine);
    await breathe();
    const walk = makeProcession(make),
      rooms = buildRooms(make, look);
    await breathe();
    top.rotation.y = TURN;
    top.position.x = SHIFT;
    const site = buildSite({ make, back: cat.body, fine });
    await breathe();
    const baby = makeMouse(make, { fur: 2, scarf: C.scarf, size: 0.78, leg: [0, 0.05, -0.16] });
    baby.group.position.set(0.12, 1.36, -0.1);
    baby.group.rotation.set(0.1, 0.5, 0);
    baby.trunk.rotation.x = 0.75;
    baby.trunk.position.y = 0.02;
    baby.eyes.scale.y = 0.12;
    baby.feet.forEach((f, i) => f.position.set(i ? 0.13 : -0.13, 0.02, 0.2));
    cat.head.add(baby.group); // it does not know where it sleeps
    top.add(cat.group, walk.group);
    root.add(cheese, site.works, rooms.still, rooms.moving, site.folks, top);

    // One clock, `e`: -1 while she sleeps, else seconds since she woke. mood 1: one eye, 2: both, and the mice run
    let e = -1,
      mood = 0,
      next = 0,
      gaze = 0,
      flow = 1,
      sweat = 0,
      waves = 9; // how many rings of sound have gone out since the bell was struck
    const v = new THREE.Vector3();
    const say = {
        steam: { shape: 'puff', color: ['#fff6e2', '#ffe9c4'], out: 0.05, up: 0.45, life: 1.3, size: 0.09, grow: 0.08, power: 0.55 },
        foam: { shape: 'ring', color: '#ffffff', out: 0.08, up: 0.35, life: 1.6, size: 0.1, spin: 0 },
        drop: { shape: 'dot', color: '#9fd4f5', out: 0.12, up: -0.2, fall: 3, life: 0.4, size: 0.07 },
        spark: { n: 6, shape: 'star', color: [C.gold, C.ember], out: 1.3, up: 0.9, fall: 3.4, life: 0.45, size: 0.09 },
        chip: { n: 4, shape: 'dot', color: [C.melt, C.skin], out: 0.9, up: 0.9, fall: 4, life: 0.5, size: 0.1 },
      },
      out = (what, p) => sparks.emit({ at: [p.x, p.y, p.z], ...say[what] });
    const pop = () => {
      const p = cat.bubble.getWorldPosition(v),
        s = cat.bubble.getWorldScale(new THREE.Vector3()).x;
      if (s < 0.1) return;
      sparks.ping([p.x, p.y, p.z], '#8fbbe6', s * 1.7, 0.3);
      sparks.emit({
        at: [p.x, p.y, p.z],
        n: 9,
        shape: 'dot',
        color: ['#9cc8ee', '#cfe9fb'],
        out: 2.2,
        up: 0.6,
        fall: 4,
        life: 0.5,
        size: 0.11,
        ring: s * 0.7,
      });
    };
    // 1: she opens an eye and everybody freezes. 2: both, and they run, and the one on her back throws his flags away
    function wake(to) {
      if (!mood) pop();
      if (to === 2 && mood !== 2) {
        const p = site.flagger.head.getWorldPosition(v);
        sparks.emit({
          at: [p.x, p.y + 0.5, p.z],
          n: 7,
          shape: 'paper',
          color: [C.red, '#4fae6a'],
          out: 1.6,
          up: 2.2,
          fall: 5,
          life: 1,
          size: 0.17,
        });
      }
      e = 0;
      mood = to;
      walk.scare();
      cat.twitch();
    }
    function poke(byHand, time) {
      if (byHand) next = time + 22;
      if (!mood) wake(1);
      else if (mood === 1 && e > 0.35) wake(2);
    }
    // nobody sleeps through that
    function ring(time) {
      next = time + 22;
      site.ring();
      waves = 0;
      if (mood === 2) e = Math.min(e, 1);
      else wake(2);
    }
    // Those who live inside. One is met once the eye has been with them, or once their side of the cheese has been turned to the front
    const { folk, side } = rooms,
      NAMES = Object.keys(folk),
      met = new Set(),
      report = () => tell({ met: NAMES.filter((n) => met.has(n)), waiting: [] }),
      q = new THREE.Quaternion(),
      dir = new THREE.Vector3(),
      turn = (a) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;
    let hello = null,
      seen = 0,
      party = 9; // hello: { id, t, y, yaw } somebody looks up and says hello
    for (const o of Object.values(folk)) Object.assign(o, { y: o.m.trunk.position.y });
    function place(o, p) {
      const s = side[o.f];
      o.m.group.getWorldPosition(p);
      s.worldToLocal(p);
      p.x += o.dx || 0;
      p.y += 0.36 + (o.dy || 0);
      return p;
    }
    const meet = (n) => {
      if (met.has(n)) return;
      met.add(n);
      if (met.size === NAMES.length) party = 0;
      report();
    };
    function pick(id) {
      const o = folk[id];
      if (!o) return null;
      o.m.group.getWorldQuaternion(q);
      dir.set(0, 0, 1).applyQuaternion(q);
      const front = (o.f * Math.PI) / 2,
        lean = o.asleep ? -0.12 : clamp(turn(Math.atan2(dir.x, dir.z) - front) * 0.42, -0.42, 0.42),
        yaw = front + lean;
      if (hello) settle();
      hello = { id, t: 0, yaw };
      return { id, yaw, pitch: 0.17, size: o.size, at: (p) => side[o.f].localToWorld(place(o, p)) };
    }
    // the feet leave the ground a little after the body, which stretches the legs
    const hop = (o, h) => {
      o.m.body.position.y = h * 0.7;
      o.m.trunk.position.y = o.y + h * 0.3;
    };
    const settle = () => {
      const o = folk[hello.id];
      hop(o, 0);
      hello = null;
    };
    function greet(dt) {
      if (!hello) return;
      const o = folk[hello.id],
        m = o.m,
        t0 = hello.t;
      hello.t += dt;
      const t = hello.t;
      if (t > 0.95) meet(hello.id);
      if (t > 4.6) return settle();
      const w = smooth(0.6, 1.0, t) * smooth(4.5, 3.9, t);
      if (o.asleep) {
        m.eyes.scale.y = t > 1.3 && t < 3.4 ? ((t * 1.1) % 1 > 0.9 ? 0.12 : 0.75) : 0.12;
        return;
      }
      m.group.getWorldQuaternion(q);
      dir.set(0, 0, 1).applyQuaternion(q);
      m.head.rotation.y = lerp(m.head.rotation.y, clamp(turn(hello.yaw - Math.atan2(dir.x, dir.z)), -1.35, 1.35), w);
      m.head.rotation.x = lerp(m.head.rotation.x, -0.06, w);
      m.head.rotation.z = Math.sin(t * 3.4) * 0.1 * w;
      m.eyes.scale.y = (t * 0.7) % 1 > 0.93 ? 0.12 : 1;
      const h = t - 1.05;
      hop(o, h > 0 && h < 1.5 ? Math.abs(Math.sin(h * 7.6)) * 0.17 * Math.exp(-h * 1.7) : 0);
      if (t0 < 1.05 && t >= 1.05) {
        m.head.localToWorld(v.set(0, 0.55, 0.1));
        sparks.emit({
          at: v.toArray(),
          n: 5,
          shape: 'star',
          color: [C.gold, '#fff6e2', C.scarf],
          out: 0.8,
          up: 0.9,
          fall: 2.2,
          life: 0.8,
          size: 0.1,
        });
      }
    }
    return {
      cast: {
        pick,
        spots: (yaw) =>
          NAMES.filter((n) => Math.cos(yaw - (folk[n].f * Math.PI) / 2) > 0.35).map((n) => ({
            id: n,
            r: 0.85,
            at: (p) => side[folk[n].f].localToWorld(place(folk[n], p)),
          })),
      },
      busy: () => mood > 0 || !!hello || party < 3,
      moving: [top, rooms.moving, site.folks],
      poke,
      hover: cat.twitch,
      buttons: () => [{ at: site.bell, press: ring }],
      targets: () => [
        [cat.head, 0, 0, 0, 1.9],
        [top, 0.2, 1.6, -1.9, 2.1],
        [top, 2.5, 1.5, -1.8, 2.3],
        [cat.head, 0.8, 0.1, 2.0, 0.8],
      ],
      reset(time, ready) {
        hello = null;
        party = 9;
        seen = 0;
        for (const o of Object.values(folk)) hop(o, 0);
        met.clear();
        for (const n of NAMES) if (folk[n].f < 2) met.add(n);
        report();
        e = -1;
        mood = 0;
        flow = 1;
        next = time + 13;
        walk.begin(ready ? 9.3 : undefined);
      },
      update({ time, dt, age, bob, yaw }) {
        if (e >= 0) {
          e += dt;
          if (e > (mood === 2 ? 3.0 : 2.5)) {
            e = -1;
            mood = 0;
            if (next < time + 12) next = time + 12 + Math.random() * 6;
          }
        } else if (!still && time > next && walk.s > 5.5 && walk.s < 13) poke(false, time);
        else if (time > next) next = time + 0.5; // now and then she stirs by herself, when they are right in front of her
        const want = mood === 1 ? 0 : mood === 2 ? (e > 0.45 ? 4.6 : 0) : 1;
        flow += (want - flow) * (1 - Math.exp(-dt * (want > flow ? 2.6 : 40)));
        if (want === 0 && flow < 0.02) flow = 0;
        const seek = mood ? clamp(walk.middle * 1.1 + (e > 1.0 && mood === 1 ? Math.sin((e - 1.0) * 4.2) * 0.75 : 0), -1, 1) : 0;
        gaze += (seek - gaze) * (1 - Math.exp(-dt * 9));
        rise(cheese, age - 0.05, H);
        sprout(site.works, age - 0.6);
        sprout(site.folks, age - 0.6);
        sprout(cat.group, age - 0.75);
        rooms.still.visible = rooms.moving.visible = age > 1.15;
        walk.group.visible = age > 1.6;
        cat.update(time, dt, mood, gaze);
        walk.update(time, dt, age > 1.6 ? flow : 0, mood > 0);
        site.update(time, dt, flow, mood);
        if (waves < 3 && site.clang > waves * 0.13) {
          const [o, x, y, z] = site.bell,
            p = o.localToWorld(v.set(x, y, z));
          sparks.ping([p.x, p.y, p.z], waves % 2 ? '#fff6e2' : C.gold, 1.25 + waves * 0.4, 0.5);
          waves++;
        }
        rooms.update(time, dt, out, bob, smooth(1.2, 1.9, age));
        baby.trunk.rotation.x = 0.75 + Math.sin(time * 1.9) * 0.04;
        greet(dt);
        if (age > 3 && !hello) {
          const n = NAMES.find((k) => !met.has(k) && Math.cos(yaw - (folk[k].f * Math.PI) / 2) > 0.72);
          seen = n ? seen + dt : 0;
          if (seen > 0.45) {
            seen = 0.2;
            meet(n);
          }
        }
        if (party < 3) {
          const p0 = party;
          party += dt;
          for (const k of [0.2, 0.6, 1.1, 1.7])
            if (p0 < k && party >= k)
              sparks.emit({
                at: [Math.sin(k * 9) * 3.6, 5.2 + Math.cos(k * 7) * 0.6, Math.cos(k * 5) * 3],
                n: 16,
                shape: 'star',
                color: [C.gold, C.scarf, '#fff6e2', C.scarf2],
                out: 3.4,
                up: 1.2,
                fall: 2.6,
                life: 1.4,
                size: 0.26,
              });
        }
        if (mood && (sweat -= dt) < 0) {
          sweat = 0.32;
          for (const m of walk.crew)
            if (m.group.visible && Math.random() < 0.6) {
              m.head.localToWorld(v.set(0.2, 0.3, 0.05));
              sparks.emit({ at: [v.x, v.y, v.z], shape: 'dot', color: '#8fc6f2', out: 0.25, up: 0.9, fall: 3.2, life: 0.55, size: 0.1 });
            }
        }
      },
    };
  },
};
export default world;
