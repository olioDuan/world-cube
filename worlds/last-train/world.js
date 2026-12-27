// A noodle shop above the last train of the night. Press: the train goes for a round and comes back with a guest.
import * as THREE from 'three/webgpu';
import { rise, spring, sprout } from '../../engine/mount.js';
import { at, paper, INK, PI, clamp, smooth, bird, faceTurn, hang, veer, spike } from '../../engine/kit.js';
import { S, H, CY, CZ, SHOP, SEATS, BOWL } from './layout.js';
import { STYLE, C } from './style.js';
import { drawEarth, drawBuried, drawTunnel, drawRooms, drawStreet, PODS } from './ground.js';
import { drawShop } from './shop.js';
import { drawGarden, drawGrass, FLAG } from './garden.js';
import { HANGING } from './house.js';
import { makeTrain } from './train.js';
import { makeGuests, makeCook, makeStray, figure, NAMES } from './folk.js';

const ROUND = 7.2,
  UP = 0.8,
  SEATED = ['sits', 'up', 'in']; // seconds the train is away; then until somebody comes up the stairs
const world = {
  label: 'A noodle shop late at night, with the last train waiting underneath. Press to send the train for another guest.',
  style: STYLE,
  height: H,
  frame: { tall: 23.6, wide: 24.4, middle: -1.2 },
  sparks: 300,
  async build({ look, make, sparks, root, fine, breathe, still, tell }) {
    const cheap = (draw) => make(draw, true, true),
      earth = new THREE.Group(),
      street = new THREE.Group(),
      shop = new THREE.Group(),
      life = new THREE.Group();
    earth.add(cheap((b) => drawEarth(b, fine)));
    await breathe();
    earth.add(
      cheap((b) => {
        drawBuried(b);
        drawTunnel(b);
      }),
    );
    await breathe();
    const rooms = cheap(drawRooms);
    await breathe();
    street.add(cheap(drawStreet));
    await breathe();
    street.add(cheap(drawGarden), make(drawGrass, false));
    await breathe();
    shop.add(cheap(drawShop));
    shop.position.set(...SHOP);
    await breathe();
    const train = makeTrain(make);
    await breathe();
    const guests = makeGuests(make);
    await breathe();
    const cook = makeCook(make),
      stray = makeStray(make);
    root.add(earth, rooms, street, shop, life, train.group);
    const top = new THREE.Group(),
      inn = new THREE.Group(),
      below = new THREE.Group();
    life.add(top, below);
    top.add(guests.group, stray.g);
    inn.position.set(...SHOP);
    life.add(inn);
    inn.add(cook.group);
    stray.g.position.set(4.5, 0.02, 3.6);
    const part = (draw, parent, x, y, z, shadow = false) => hang(make(draw, shadow, true), parent, x, y, z),
      side = (f) => {
        const g = new THREE.Group();
        g.applyMatrix4(faceTurn(f));
        below.add(g);
        return g;
      };

    // ---- cloth, lanterns, birds, moths
    const cloths = Array.from({ length: 7 }, (_, i) =>
        part(
          (b) => {
            b.box('cloth', C.blue, [0.46, 0.42, 0.03], [0, -0.21, 0], { ink: 0.55 });
            if (i % 3 === 1) {
              b.ball('cloth', '#fff6ea', 0.13, [0, -0.2, 0.025], { s: [1, 1, 0.15], ink: 0 });
              b.tube(
                'ink',
                C.blue,
                [
                  [-0.05, -0.25, 0.05],
                  [0, -0.15, 0.05],
                  [0.05, -0.25, 0.05],
                ],
                0.014,
                0.014,
                { ink: 0 },
              );
            }
          },
          inn,
          -2.32 + i * 0.5,
          2.27,
          1.86,
        ),
      ),
      lamps = Array.from({ length: 6 }, (_, i) =>
        part(
          (b) => {
            b.limb('string', INK, [0, 0, 0], [0, -0.1, 0], 0.01, 0.01, { ink: 0 });
            paper(b, [0, -0.28, 0], 0.95, i % 2 ? '#ffb35c' : '#f0634a');
          },
          inn,
          -2.5 + i * 0.95,
          2.36,
          2.6,
        ),
      );
    // the signs of the house, its lanterns and the flag by the gates
    const hanging = [...HANGING, FLAG].map((o) => {
      const g = part(o.draw, o === FLAG ? top : inn, ...o.at, true);
      g.rotation.set(0, o.turn || 0, 0, 'YXZ');
      return { g, cloth: o.cloth };
    });
    const birds = [
        [SHOP[0] + 0.55, 7.95, SHOP[2] - 0.45, 0.5, 0.62],
        [SHOP[0] + 1.05, 7.95, SHOP[2] - 0.45, 0.9, 0.55],
        [-5.13, 4.9, 2.63, 0.4, 0.5],
        [-4.75, 4.9, 2.25, 0.7, 0.46],
      ].map(([x, y, z, ry, k], i) => {
        const g = part((b) => bird(b, at(0, 0, 0, 0, k), i > 1 ? '#8f8ab0' : '#c9c4e0'), top, x, y, z, true);
        g.rotation.y = ry;
        return { g, y, ry, hop: 0, seed: i * 2.3 };
      }),
      moths = [0, 1, 2].map(() =>
        part(
          (b) => {
            b.ball('glow', '#fffbe8', 0.035, [0, 0, 0], { ink: 0.5 });
            for (const s of [-1, 1]) b.ball('glow', '#fff3d0', 0.05, [s * 0.05, 0.01, 0], { s: [1, 0.2, 0.7], ink: 0.4 });
          },
          top,
          6.4,
          2.8,
          -2.7,
        ),
      ),
      fan = part(
        (b) => {
          for (let i = 0; i < 3; i++) b.box('metal', '#9a99b6', [0.02, 0.05, 0.34], [0, 0, 0], { r: [i * 1.047, 0, 0], ink: 0 });
        },
        inn,
        3.14,
        0.5,
        -1.75,
      );
    // ---- under the street
    const F = [0, 1, 2, 3].map(side),
      dancer = figure(make, 'mouse'),
      baker = figure(make, 'rabbit'),
      note = (b) => {
        b.ball('note', INK, 0.055, [0, 0, 0], { s: [1.2, 0.85, 0.6], ink: 0 });
        b.limb('note', INK, [0.055, 0.01, 0], [0.055, 0.24, 0], 0.014, 0.014, { ink: 0 });
        b.limb('note', INK, [0.055, 0.24, 0], [0.13, 0.17, 0], 0.018, 0.012, { ink: 0 });
      };
    dancer.g.scale.setScalar(0.88);
    dancer.g.rotation.y = -0.35;
    hang(dancer.g, F[1], 2.0, -5.55, S - 0.42);
    baker.g.scale.setScalar(0.85);
    hang(baker.g, F[2], -0.75, -4.48, S - 1.2);
    const notes = [0, 1, 2].map(() => part(note, F[1], 2.2, -4.6, S - 0.8)),
      zees = [0, 1, 2].map(() =>
        part(
          (b) => {
            for (const [p, q] of [
              [
                [-0.07, 0.07],
                [0.07, 0.07],
              ],
              [
                [0.07, 0.07],
                [-0.07, -0.07],
              ],
              [
                [-0.07, -0.07],
                [0.07, -0.07],
              ],
            ])
              b.limb('note', '#fff6ea', [...p, 0], [...q, 0], 0.018, 0.018, { ink: 0.35 });
          },
          F[3],
          0,
          0,
          0,
        ),
      ),
      duck = part(
        (b) => {
          b.ball('duck', '#ffe07a', 0.17, [0, 0.06, 0], { s: [1.25, 0.75, 0.9], shine: 0.8 });
          b.ball('duck', '#ffe07a', 0.11, [0.1, 0.23, 0], { shine: 0.8 });
          b.ball('beak', '#ff9a3c', 0.05, [0.21, 0.21, 0], { s: [1.2, 0.5, 0.9], ink: 0.5 });
          b.ball('dark', INK, 0.018, [0.16, 0.26, 0.09], { ink: 0 });
        },
        F[2],
        3.0,
        -6.1,
        S - 0.25,
        true,
      );
    const sleepers = [
      [0, '#b98a62', '#6f8fe0'],
      [2, '#a7a2b4', '#7fc4a8'],
      [3, '#f08a45', '#b79af0'],
    ].map(([i, fur, blanket], n) => {
      const [s, y] = PODS[i],
        g = hang(new THREE.Group(), F[3], s, y, S - 0.55),
        body = part(
          (b) => {
            b.ball('cloth', blanket, 0.34, [0, 0, 0], { s: [1.35, 0.72, 0.95] });
            for (let j = 0; j < 4; j++)
              b.ball('cloth', '#ffffff', 0.05, [-0.25 + j * 0.17, 0.06 + (j % 2) * 0.1, 0.27 - (j % 2) * 0.05], { s: [1, 1, 0.4], ink: 0 });
          },
          g,
          0.12,
          -0.3,
          0,
          true,
        ),
        head = part(
          (b) => {
            b.box('cloth', '#ffffff', [0.36, 0.14, 0.5], [0, -0.1, 0], { round: 0.5 });
            b.ball('fur', fur, 0.2, [0.02, 0.09, 0.06], { s: [1, 0.92, 1] });
            for (const e of [-1, 1])
              if (n === 2) b.add(spike(0.075, 0.17), 'fur', fur, { p: [0.02 + e * 0.12, 0.28, 0.04], r: [0, 0, -e * 0.2] });
              else b.ball('fur', fur, n ? 0.13 : 0.075, [0.02 + e * (n ? 0.18 : 0.14), 0.23, 0.04], { s: [1, 1, 0.45] });
            for (const e of [-1, 1])
              b.tube(
                'ink',
                INK,
                [
                  [0.02 + e * 0.08 - 0.04, 0.1, 0.245],
                  [0.02 + e * 0.08, 0.075, 0.258],
                  [0.02 + e * 0.08 + 0.04, 0.1, 0.245],
                ],
                0.01,
                0.01,
                { ink: 0, steps: 6 },
              );
            b.ball('nose', '#e58a8a', 0.026, [0.02, 0.045, 0.262], { ink: 0 });
          },
          g,
          -0.5,
          -0.33,
          0,
          true,
        );
      return { g, body, head, seed: n * 2.1 };
    });

    // ---- lamps: place, colour, reach, power. The last one belongs to the front of the train
    const LAMPS = [
        [1.0, 1.6, 2.6, '#ffc46a', 4.6, 0.75],
        [-3.6, 1.5, 1.6, '#ff9a5c', 3.4, 0.6],
        [6.4, 2.4, -2.7, '#ffd98a', 3.4, 0.75],
        [S - 0.4, -4.4, -1.8, '#ffc76a', 2.6, 0.85],
        [1.5, -3.2, -S + 0.6, '#ffc76a', 3.2, 0.85],
        [-S + 0.5, -2.1, -3.0, '#ffcf8a', 2.4, 0.7],
        [-S + 0.5, -3.6, -1.6, '#ffcf8a', 3.0, 0.7],
        [-2.8, -4.6, 5.4, '#ffe2a6', 3.6, 0.5],
        [2.6, 1.2, -3.0, '#cfeaff', 2.6, 0.6],
        [-3.4, -0.9, 4.55, '#ffe0a0', 2.0, 0.9],
        [0, 0, 0, '#ffe2a6', 4.6, 0.65],
      ],
      U = look.lamps;
    LAMPS.forEach(([x, y, z, c, r], i) => {
      U[i].at.set(x, y, z);
      U[i].color.set(c);
      U[i].reach = r;
    });

    // ---- what happens
    // `trip`: -1 while the train is in, else seconds since it left. `due`: until the next guest comes up. `wish`: whom the train is to fetch; `aboard`: who is in it on the way back; `orders`: whom the cook has yet to serve
    const met = new Set(),
      wish = [],
      aboard = [],
      orders = [];
    let trip = -1,
      due = -1,
      next = 0,
      rest = 0,
      party = 9,
      doors = 0,
      gust = 0,
      order = null,
      busy = 0,
      smoke = 0,
      trail = 0,
      wash = 0,
      leaf = 0,
      cx = 0.26,
      start = false;
    const v = new THREE.Vector3(),
      w = new THREE.Vector3(),
      served = SEATS.map(() => 0),
      world = (o, x, y, z) => o.localToWorld(v.set(x, y, z)).toArray();
    const puff = (p, k = 1, n = 1) =>
      sparks.emit({
        at: p,
        n,
        shape: 'puff',
        color: ['#fffaf0', '#fff0dc'],
        out: 0.05,
        up: 0.5 * k,
        life: 1.4,
        size: 0.085 * k,
        grow: 0.09 * k,
        power: 0.6,
        box: n > 1 ? 0.22 : 0,
      });
    const report = () =>
      tell({
        met: NAMES.filter((n) => met.has(n)),
        waiting: [...wish, ...aboard, ...guests.all.filter((f) => f.state === 'in' || f.state === 'up').map((f) => f.name)],
      });
    const room = () => {
      for (let n = Math.min(3, wish.length + aboard.length) - (SEATS.length - guests.here.length); n > 0; n--)
        if (!guests.clear([...wish, ...aboard])) return;
    };
    function depart() {
      trip = 0;
      doors = 0;
      gust = 1;
      guests.lookAll(2.4);
      room();
      sparks.ping(train.nose(w).toArray(), '#ffe9b0', 1.8, 0.6);
      if (still) trip = ROUND;
      else train.go(ROUND);
    }
    function poke(byHand, time) {
      if (byHand) next = time + 30;
      if (trip >= 0 || train.gone) {
        if (byHand && train.gone) {
          const p = train.nose(w).toArray();
          sparks.ping(p, C.gold, 1.6, 0.5);
          sparks.emit({
            at: p,
            n: 9,
            shape: 'star',
            color: [C.gold, '#fff6e2', '#ffb35c'],
            out: 2.2,
            up: 0.6,
            fall: 1.6,
            life: 0.8,
            size: 0.2,
          });
        }
        return;
      }
      const n = guests.next(met, wish);
      if (n) wish.push(n);
      depart();
      report();
    }
    // somebody at the counter: go and look. Anybody else: the train goes and gets them, several at once if need be
    function pick(id, time) {
      const f = guests.who(id);
      if (!f) return null;
      next = time + 30;
      if (SEATED.includes(f.state)) {
        const yaw = [0.9, 0.74, 0.42, 0.3][f.seat];
        /* past the metro sign */ if (f.state === 'sits') Object.assign(f, { glance: 4.4, face: yaw, cheer: -0.75, nextGlance: 9 });
        return {
          id,
          yaw,
          pitch: 0.24,
          size: 3.1,
          at: (p) => {
            f.g.getWorldPosition(p);
            p.y += 0.42;
            return p;
          },
          gone: () => !SEATED.includes(f.state),
        };
      }
      if (!wish.includes(id) && !aboard.includes(id)) {
        wish.push(id);
        if (trip < 0 && !train.gone && rest <= 0) depart();
        else room();
        report();
      }
      return null;
    }
    const on = {
      sat(f) {
        orders.push(f);
        if (!met.has(f.name)) {
          met.add(f.name);
          if (met.size === NAMES.length) party = 0;
        }
        report();
      },
      left(f) {
        served[f.seat] = 0;
        sparks.emit({
          at: [SEATS[f.seat].x, 1.5, SEATS[f.seat].z],
          n: 5,
          shape: 'star',
          color: [C.gold, '#ff9fb0'],
          out: 0.7,
          up: 0.8,
          fall: 0.6,
          life: 0.9,
          size: 0.13,
        });
      },
    };
    return {
      moving: [train.group, life],
      poke,
      cast: {
        pick,
        spots: (yaw) =>
          Math.cos(yaw) > 0.3
            ? guests.all
                .filter((f) => f.state === 'sits')
                .map((f) => ({
                  id: f.name,
                  r: 0.5,
                  at: (p) => {
                    f.g.getWorldPosition(p);
                    p.y += 0.45;
                    return p;
                  },
                }))
            : [],
      },
      busy: () =>
        trip >= 0 || train.gone || orders.length > 0 || party < 3 || guests.all.some((f) => f.state !== 'away' && f.state !== 'sits'),
      hover() {
        stray.head.rotation.z = 0.25;
      },
      targets: () => [
        [shop, 0, 1.2, 1.0, 3.0],
        [shop, -0.3, 4.2, -0.5, 2.4],
        [earth, 2.6, CY, CZ, 2.3],
        [earth, -2.6, CY, CZ, 2.3],
        [earth, -3.6, 0.3, 4.5, 1.2],
        [train.cars[0].g, 0, 0, 0, 2.3],
        [train.cars[1].g, 0, 0, 0, 2.3],
      ],
      reset(time, ready) {
        trip = due = -1;
        rest = 0;
        party = 9;
        order = null;
        wish.length = aboard.length = orders.length = 0;
        doors = ready ? 1 : 0;
        next = time + 16;
        guests.begin();
        for (let i = 0; i < 4; i++) served[i] = i < 3 ? 9 : 0;
        start = !ready;
        train.rest(ready ? 1 : 0);
        if (ready) {
          guests.call('ghost', true);
          served[3] = 9;
        }
        met.clear();
        for (const f of guests.all) if (f.state === 'sits') met.add(f.name);
        report();
      },
      update({ time, dt, age, bob }) {
        // out of nothing: the earth, the street, the shop, then the train comes in and everybody is there
        rise(earth, age - 0.05, H);
        rooms.visible = below.visible = age > 1.15;
        sprout(street, age - 0.7, 0.9);
        sprout(shop, age - 1.0);
        sprout(inn, age - 1.0);
        top.visible = age > 1.7;
        train.group.visible = age > 1.2;
        if (start && age > 1.2) {
          start = false;
          train.arrive();
        }
        // the round
        rest -= dt;
        if (trip >= 0) {
          trip += dt;
          if (trip >= ROUND && !train.gone && doors === 0) {
            doors = 1;
            due = UP;
            gust = 0.6;
            aboard.push(...wish.splice(0, 3 - aboard.length));
            room();
            sparks.emit({
              at: train.cars[0].g.localToWorld(w.set(-0.5, 0, 1.1)).toArray(),
              n: 8,
              shape: 'puff',
              color: ['#fffaf0', '#efe6f4'],
              out: 0.8,
              up: 0.2,
              life: 0.8,
              size: 0.16,
            });
          }
          if (doors === 1 && (due -= dt) < 0) {
            if (!aboard.length) {
              trip = -1;
              rest = 1.4;
              if (next < time + 16) next = time + 16 + Math.random() * 6;
            } else if (guests.call(aboard[0])) {
              aboard.shift();
              due = aboard.length ? 1.15 : 0;
              report();
            } else {
              room();
              due = 0.4;
            }
          }
        } else {
          if (age > 3.6 && !train.gone) doors = 1;
          if (wish.length && rest <= 0 && !train.gone && age > 4) {
            depart();
            report();
          } else if (!still && time > next && age > 6) poke(false, time);
        }
        if (party < 3) {
          const p0 = party;
          party += dt;
          for (const k of [0.1, 0.5, 0.95, 1.5])
            if (p0 < k && party >= k) {
              const p = [SHOP[0] + Math.sin(k * 9) * 2.4, 6.6 + Math.cos(k * 7) * 0.7, SHOP[2] + Math.cos(k * 5) * 1.6];
              sparks.ping(p, C.gold, 1.5, 0.5);
              sparks.emit({
                at: p,
                n: 16,
                shape: 'star',
                color: [C.gold, '#ff9fb0', '#fff6e2', '#9fd8ff'],
                out: 3.4,
                up: 1.2,
                fall: 2.6,
                life: 1.4,
                size: 0.26,
              });
            }
          if (p0 < 0.1) guests.lookAll(3);
        }
        gust *= Math.exp(-dt * 0.55);
        train.update(time, dt, doors);
        guests.update(time, dt, on);
        if (train.gone && (trip < 0 || trip > 0.4) && (trail -= dt) < 0) {
          trail = 0.045;
          sparks.emit({
            at: train.tail(w).toArray(),
            shape: Math.random() < 0.7 ? 'star' : 'dot',
            color: [C.gold, '#fff6e2', '#ffb35c', '#b9b5f8'],
            out: 0.35,
            up: 0.1,
            fall: 0.35,
            life: 1.5,
            size: 0.19,
            box: 0.9,
          });
        }
        const nose = train.nose(w),
          l = U[10];
        l.at.copy(nose).y += 0;
        LAMPS.forEach(([, y, , , , p], i) => {
          if (i < 10) U[i].at.y = y + bob;
          U[i].power = p * smooth(1.2, 2.0, age) * (1 + Math.sin(time * 7 + i * 2) * 0.03);
        });
        // the cook
        busy += dt;
        if (order && order.state !== 'sits') order = null;
        while (!order && orders.length) {
          const f = orders.shift();
          if (f.state === 'sits') {
            order = f;
            busy = 0;
          }
        }
        let goal = 0.26,
          reach = 0;
        if (order) {
          const x = SEATS[order.seat].x - SHOP[0];
          goal = x;
          if (busy > 0.9) reach = Math.sin(clamp((busy - 0.9) / 0.7) * PI);
          if (busy > 1.25 && !served[order.seat]) {
            served[order.seat] = 0.001;
            const p = [SEATS[order.seat].x, BOWL.y + 0.25, BOWL.z];
            sparks.ping(p, C.gold, 0.7, 0.45);
            for (let i = 0; i < 4; i++) puff(p, 0.9);
          }
          if (busy > 1.9) order = null;
        }
        const move = goal - cx;
        cx += clamp(move, -1.9 * dt, 1.9 * dt);
        const walking = Math.abs(move) > 0.03,
          t = time;
        cook.g.position.set(cx, 0.68 + (walking ? Math.abs(Math.sin(t * 11)) * 0.05 : 0), 1.74);
        cook.trunk.rotation.z = walking ? Math.sin(t * 11) * 0.05 : Math.sin(t * 1.3) * 0.015;
        cook.trunk.rotation.x = reach * 0.16;
        cook.head.rotation.set(reach * 0.2 + (order || walking ? 0 : 0.12 + Math.sin(t * 1.7) * 0.04), order ? 0 : 0.35, 0);
        cook.arm[0].rotation.set(-reach * 0.9, 0, 0);
        cook.arm[1].rotation.set(reach ? -reach * 0.9 : -0.15 + Math.sin(t * 3.4) * 0.12, walking ? 0 : Math.cos(t * 3.4) * 0.25, 0);
        cook.look.scale.y = (t * 0.27) % 1 > 0.965 ? 0.14 : 1;
        cook.bowls.forEach((o, i) => {
          if (served[i]) served[i] += dt;
          const q = served[i] ? spring(served[i] / 0.7) : 0;
          o.visible = q > 0;
          o.scale.setScalar(Math.max(0.001, q));
          o.position.set(SEATS[i].x - SHOP[0], 0.83, 2.0);
        });
        if (age > 1.9 && (smoke -= dt) < 0) {
          smoke = 0.2;
          const i = Math.floor(Math.random() * 6);
          if (i < 4) {
            if (served[i] > 0.5) puff([SEATS[i].x, BOWL.y + 0.2 + bob, BOWL.z], 0.8);
          } else if (i === 4) puff(world(shop, 0.82, 1.3, 1.98), 1.2);
          else puff([2.3, 0.12 + bob, 3.5], 0.7, 3);
          if (Math.random() < 0.3) puff(world(shop, -0.85, 5.25, -2.45), 1.4);
        }
        // wind, wings, tails
        const near = train.gone && trip > 0 ? train.nose(w).y > 1 : false;
        cloths.forEach((o, i) => {
          o.rotation.x = 0.1 + Math.sin(t * 1.6 + i * 0.7) * 0.05 + gust * Math.sin(t * 9 + i) * 0.35;
        });
        lamps.forEach((o, i) => {
          o.rotation.z = Math.sin(t * 1.3 + i * 0.9) * 0.05 + gust * Math.sin(t * 7 + i) * 0.3;
          o.rotation.x = Math.sin(t * 1.1 + i) * 0.04;
        });
        hanging.forEach(({ g, cloth }, i) => {
          g.rotation.x = cloth
            ? Math.sin(t * 1.2 + i) * 0.035 + Math.sin(t * 2.7 + i) * 0.015 + gust * Math.sin(t * 6 + i) * 0.22
            : Math.sin(t * 1.1 + i * 1.3) * 0.03;
          if (!cloth) g.rotation.z = Math.sin(t * 1.3 + i * 0.8) * 0.04 + gust * Math.sin(t * 6.4 + i) * 0.16;
        });
        // the tree lets go of a leaf
        if (age > 2.5 && !still && (leaf -= dt) < 0) {
          leaf = 0.4 + Math.random() * 0.8;
          sparks.emit({
            at: [2.6, 4.9 + bob, -5.9],
            shape: 'petal',
            color: ['#ffc54a', '#ffe38a', '#e8a03a'],
            out: 0.35,
            up: -0.35,
            fall: 0.12,
            life: 5,
            size: 0.075,
            box: 2.2,
          });
        }
        fan.rotation.x = t * 9;
        birds.forEach((b) => {
          b.hop = near ? 1 : Math.max(0, b.hop - dt * 1.6);
          const h = b.hop ? Math.abs(Math.sin(t * 9 + b.seed)) * 0.16 * b.hop : 0,
            q = Math.floor(t * 0.55 + b.seed);
          b.g.position.y = b.y + h;
          b.g.rotation.y = veer(b.g.rotation.y, b.ry + Math.sin(q * 12.9) * 1.0, 1 - Math.exp(-dt * 12));
        });
        moths.forEach((o, i) => {
          const a = t * (1.7 + i * 0.4) + i * 2.1;
          o.position.set(6.39 + Math.cos(a) * (0.35 + i * 0.09), 2.78 + Math.sin(a * 1.7) * 0.22, -2.66 + Math.sin(a) * (0.35 + i * 0.09));
          o.rotation.set(0, -a, Math.sin(t * 30 + i) * 0.5);
        });
        {
          const h = stray.g.worldToLocal(train.nose(w));
          const a = trip >= 0 && train.gone ? clamp(Math.atan2(h.x, h.z), -1.5, 1.5) : Math.sin(t * 0.35) * 0.5;
          stray.head.rotation.y += (a - stray.head.rotation.y) * (1 - Math.exp(-dt * 6));
          stray.head.rotation.x +=
            ((trip >= 0 && train.gone ? clamp(-(h.y - 0.6) * 0.08, -0.5, 0.2) : 0) - stray.head.rotation.x) * (1 - Math.exp(-dt * 6));
          stray.head.rotation.z *= Math.exp(-dt * 5);
          stray.g.rotation.y = 0.95;
          stray.tail.rotation.set(Math.sin(t * 1.3) * 0.1, Math.sin(t * 1.9) * 0.5, 0);
        }
        // below
        const beat = t * 6.2,
          hop = Math.abs(Math.sin(beat / 2));
        dancer.trunk.position.y = hop * 0.09;
        dancer.trunk.rotation.z = Math.sin(beat / 2) * 0.13;
        dancer.head.rotation.set(0.05, Math.sin(beat / 4) * 0.4, -Math.sin(beat / 2) * 0.12);
        dancer.feet.forEach((o, i) => (o.position.y = Math.max(0, Math.sin(beat / 2 + i * PI)) * 0.06));
        notes.forEach((o, i) => {
          const q = (t * 0.32 + i / 3) % 1;
          o.position.set(2.2 + Math.sin(q * 7 + i * 2) * 0.16 + (i - 1) * 0.12, -4.62 + q * 1.15, S - 0.75 + q * 0.4);
          o.scale.setScalar(Math.max(0.001, Math.sin(q * PI) * 1.15));
          o.rotation.z = Math.sin(t * 3 + i) * 0.2;
        });
        const knead = Math.sin(t * 3.1);
        baker.trunk.rotation.x = 0.22 + Math.max(0, knead) * 0.22;
        baker.head.rotation.x = -0.05;
        baker.head.rotation.y = -0.15;
        baker.trunk.position.y = 0.02;
        duck.position.y = -6.13 + Math.sin(t * 1.7) * 0.035;
        duck.rotation.set(0, Math.sin(t * 0.5) * 0.6, Math.sin(t * 1.7 + 1) * 0.1);
        sleepers.forEach((o) => {
          const b = Math.sin(t * 1.5 + o.seed);
          o.body.scale.set(1, 1 + b * 0.06, 1);
          o.head.rotation.z = b * 0.02;
        });
        zees.forEach((o, i) => {
          const q = (t * 0.28 + i / 3) % 1,
            [s, y] = PODS[2];
          o.position.set(s - 0.2 + q * 0.45 + Math.sin(q * 6) * 0.05, y + 0.05 + q * 0.95, S + 0.12 + q * 0.2);
          o.scale.setScalar(Math.max(0.001, Math.sin(q * PI) * (0.8 + q * 0.6)));
        });
        if ((wash -= dt) < 0 && age > 2) {
          wash = 0.16;
          const p = new THREE.Vector3(2.7 + Math.random() * 0.7, -7.6, S + 0.4).applyMatrix4(faceTurn(2));
          sparks.emit({
            at: [p.x, p.y + bob, p.z],
            shape: Math.random() < 0.5 ? 'dot' : 'ring',
            color: ['#bfeaf5', '#ffffff'],
            out: 0.3,
            up: 0.1,
            fall: 1.6,
            life: 0.9,
            size: 0.1,
          });
        }
      },
    };
  },
};
export default world;
