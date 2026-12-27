// The smallest world there is: a piece of meadow, a tree, a lamp and a bird. Copy this folder and change everything.
import { sprout } from '../../engine/mount.js';
import { THREE, strata, bush, leaves, lamp, bird, at } from '../../engine/kit.js';

const S = 3.6,
  H = 2.6; // half the width, and how deep it goes. The ground lies at y = 0; the viewer starts at the corner between +x and +z

export default {
  label: 'A small meadow with a bird on a lamp. Press to make it jump.',
  style: { size: S, key: '#fff6e6', tint: '#a99ccb' }, // light and shade. Everything you can set is in engine/look.js, under PLAIN
  height: H,
  frame: { tall: 10.4, wide: 10.8, middle: 0.5 }, // how much the camera takes in, and the height it looks at

  async build({ look, make, sparks, root, fine }) {
    // ---- what stands still. make() turns a drawing into a model; b has box, ball, cyl, limb, tube, lathe, rock ...
    // The first word says what a thing is made of: 'wood' gets a grain, 'metal' shines. The list is in engine/grain.js
    const earth = make((b) => {
      const layers = [
        ['#8fc25e', '#a5d06c', 0.16],
        ['#b9794f', '#a96a48', 0.55],
        ['#8a5a52', '#7a4e4d'],
      ];
      const { geo, paint } = strata({ H, half: S, layers, d: 0.12 * fine });
      b.add(geo, 'earth', '#fff', { paint });
    });
    const garden = make((b) => {
      b.limb('wood', '#8a5f47', [-1.9, 0, -0.3], [-1.8, 1.7, -0.3], 0.22, 0.14);
      leaves(b, [-1.8, 2.6, -0.3], [1.35, 1.2, 1.3], 460, 0.17, ['#3f7040', '#558f44', '#79b04e', '#a8cc62']);
      bush(b, 0.6, 0, -2.6, 1.7);
      for (const [x, z, r] of [
        [-0.6, 2.4, 0.3],
        [0, 2.7, 0.18],
        [2.7, 0.9, 0.24],
      ])
        b.rock('stone', '#b9b0c4', r, [x, r * 0.5, z]);
      b.cyl('metal', '#54566e', 0.16, 0.12, 0.16, [1.7, 0.08, -0.8]);
      b.limb('metal', '#54566e', [1.7, 0.1, -0.8], [1.7, 1.9, -0.8], 0.06);
      lamp(b, [1.7, 2.1, -0.8], '#fff0b8', 2.2, 1.6);
    });

    // ---- what moves: anything in a group that is listed under `moving` below
    const top = new THREE.Group(),
      guest = make((b) => bird(b, at(0, 0, 0, 0, 1.9), '#ff8f7a'));
    guest.position.set(1.7, 2.33, -0.8);
    guest.rotation.y = Math.PI / 4;
    top.add(guest);
    root.add(earth, garden, top);

    // ---- light that falls on things: up to eleven lamps
    const glow = look.lamps[0];
    glow.at.set(1.7, 2.1, -0.8);
    glow.color.set('#ffc46a');
    glow.reach = 3.4;

    // ---- what happens
    let jump = 9; // seconds since the last jump
    return {
      moving: [top],
      targets: () => [
        [garden, -1.8, 2.6, -0.3, 1.4],
        [guest, 0, 0.4, 0, 0.9],
      ], // what can be pressed besides the block: [model, x, y, z, radius]
      poke() {
        if (jump < 1) return;
        jump = 0;
        sparks.emit({
          at: [1.7, 3.1, -0.8],
          n: 12,
          shape: 'star',
          color: ['#ffd45e', '#fff6e2'],
          out: 1.6,
          up: 0.8,
          fall: 2.4,
          life: 0.8,
          size: 0.16,
        });
      },
      reset() {
        jump = 9;
      },
      update({ time, dt, age, bob }) {
        sprout(earth, age); // out of nothing, one after the other
        sprout(garden, age - 0.5);
        sprout(guest, age - 1.1);
        jump += dt;
        const u = Math.min(jump, 1);
        guest.position.y = 2.33 + Math.sin(u * Math.PI) * 1.3;
        guest.rotation.y = Math.PI / 4 + Math.sin(time * 0.7) * 0.5 + u * Math.PI * 2;
        glow.at.y = 2.1 + bob;
        glow.power = Math.min(age / 2, 0.8);
      },
    };
  },
};
