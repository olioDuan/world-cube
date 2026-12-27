# Guide

For the AI that builds the world, and for anybody who wants to look inside.

## Start

```bash
git clone https://github.com/olioDuan/world-cube.git
cd world-cube
npm install
npm run dev
```

The page shows the two worlds that come with it.

- `worlds/last-train`: press the shop and the train goes to fetch the next guest.
- `worlds/bell-the-cat`: press the cat and she opens one eye, press again and the mice run.

**To put one of them on a page**, copy `engine/` and its folder, then go to [On a page](#on-a-page).

**To make a new one**, copy the smallest world and change everything in it:

```bash
cp -r worlds/starter worlds/my-world
```

<img src="media/starter.webp" width="360" alt="A square of meadow with a tree, a lamp and a bird on it">

Open `http://localhost:5173/#my-world`. The name after `#` is the name of the folder. Look at it from all four sides, press it, and fix what is wrong before you call it done.

## What is where

```
engine/            draws any world
  mount.js         camera, mouse and touch, clock
  shapes.js        boxes, balls and rods with an ink outline
  sdf.js           soft forms that melt together or have holes
  kit.js           ready-made ground, trees, roofs, windows, lamps
  meadow.js        grass and flowers
  grain.js         what things are made of: wood, stone, metal, cloth
  look.js          light, shade and ink
  rig.js           everything that moves, in a handful of draw calls
  sparks.js        stars, puffs, petals
  pace.js          how often to draw: up to 120 times a second
worlds/            one folder for each world
main.js            the page: which worlds it shows
```

The engine knows nothing about trains or cats. A world is one object that says what to draw and how it should live.

## What makes a small world feel alive

1. **One sentence.** "A cat asleep on cheese while mice carry a bell past her." If it takes two, it is two worlds.
2. **One press, one clear answer.** Something big happens, it is over in a few seconds, and the world comes back to rest.
3. **It goes on without you.** Steam, a tail, somebody asleep. Small, slow, never all at once.
4. **Four sides.** Put something to find in each. Holes with a light inside work well.
5. **A shape you know from far away.** Check it at 200 pixels before you add details.
6. **Few colours.** One for the block, one for the hero, one warm light.

## A world

`world.js` exports one object. This is a complete one:

```js
import { THREE } from '../../engine/kit.js';

export default {
  label: 'A ball that jumps',
  height: 2,
  style: { size: 3 },
  frame: { tall: 9, wide: 9, middle: 0 },

  async build({ make, root, sparks }) {
    // draw
    const block = make((b) => b.box('earth', '#8fc25e', [6, 2, 6], [0, -1, 0]));
    const ball = new THREE.Group();
    ball.add(make((b) => b.ball('rubber', '#ff8f7a', 1, [0, 1, 0])));
    root.add(block, ball);

    // live
    let t = 1;
    return {
      moving: [ball],
      poke() {
        t = 0;
        sparks.emit({ at: [0, 2, 0], n: 10, shape: 'star', color: '#ffd45e' });
      },
      update({ dt }) {
        t = Math.min(1, t + dt);
        ball.position.y = Math.sin(t * Math.PI) * 2;
      },
    };
  },
};
```

| | |
| --- | --- |
| `label` | what screen readers say |
| `height` | how deep the block goes below the ground |
| `style` | `size` is half the width of the block. The rest is colour and light, see `PLAIN` in `engine/look.js` |
| `frame` | `tall` and `wide`: what the camera takes in. `middle`: the height it looks at |
| `build(tools)` | draws everything once and returns how it lives |

The ground lies at `y = 0`. The viewer starts at the corner between `+x` and `+z`. In side `f` of the block, 0 to 3 look along `+z`, `+x`, `-z`, `-x`.

### Draw

`build` gets `make`, `root`, `sparks`, `look`, `fine` and `still`. `make((b) => { ... })` turns a drawing into a model. Add models to `root`, or to a `THREE.Group` that you want to move.

```js
b.box(kind, colour, [w, h, d], [x, y, z])
b.ball(kind, colour, radius, [x, y, z], { s: [1, 0.8, 1] }) // s squeezes it
b.cyl(kind, colour, bottom, top, height, [x, y, z])
b.limb(kind, colour, from, to, thickness)
b.tube(kind, colour, [point, point, ...], thick, thin)
b.lathe(kind, colour, [[radius, y], ...]) // turned, like a cup
b.rock(kind, colour, radius, [x, y, z])
b.fire(colour, height, [x, y, z])
```

The kind says what a thing is made of: `'wood'` gets a grain, `'metal'` shines, `'glow'` gives light. They are all in `engine/grain.js`, and any other word gives a plain surface. Every form also takes `{ r: [x, y, z] }` to turn it and `{ ink: 0 }` to leave out its outline.

`engine/kit.js` has larger things: `strata` for ground in layers, `room` for a hole in a side, `leaves`, `bush`, `gable`, `tiles`, `windowy`, `planks`, `crate`, `lamp`, `paper` for lanterns, `eyes`, `bird`.

For soft bodies, `engine/sdf.js` has `sphere`, `egg`, `box` and `cone`. `smin(a(p), b(p), 0.3)` melts two together, `smax(a(p), -b(p), 0.1)` cuts one out of the other, and `mesh` makes a model of the result. The cat and the cheese are made this way.

### Live

`build` returns:

| | |
| --- | --- |
| `moving` | the groups in which something moves. Keep it to those: everything else stays where it is |
| `update({ time, dt, age })` | every frame. `age` is the time since the world appeared |
| `poke(byHand, time)` | somebody pressed |
| `reset(time)` | back to the start |
| `targets()` | what can be pressed above the ground: `[[model, x, y, z, radius], ...]` |
| `buttons()` | things that answer for themselves: `[{ at: [model, x, y, z, radius], press(time) }, ...]` |
| `busy()` | `true` while something is going on, so that it is drawn at full speed |
| `cast` | who can be visited, see `worlds/bell-the-cat/world.js` |

Only `moving` is needed.

`sparks.emit({ at, n, shape, color, out, up, fall, life, size })` throws a handful of `star`, `dot`, `ring`, `paper`, `petal` or `puff`. `look.lamps` holds eleven lights that fall on things, each with `at`, `color`, `power` and `reach`.

## Good to know

- **Joints.** When a body jumps, its feet go with it. Put both in one group and move the group.
- **Moving light.** The whole world floats up and down. Add `bob` from `update` to the height of a lamp, or its light stays behind.
- **Randomness.** `worker.js` draws the world away from the page, then the page runs `build` again and fills in the result. Both runs must call `make` in the same order. Use `rng(seed)` from the kit, never `Math.random()`, inside `make`.
- **Size.** The two worlds here have about 700,000 and 500,000 triangles. `fine` is larger on phones: multiply the detail of an `sdf` mesh by it.
- **Stillness.** `still` is `true` for visitors who asked for less motion. Nothing should start by itself then.

## On a page

Copy `engine/` and the folder of the world into the project, then `npm install three`.

```js
import { mount } from './engine/mount.js';
import world from './worlds/my-world/world.js';

const block = await mount(document.querySelector('#here'), world); // any element that has a height
```

The background is transparent, and nothing is drawn while the world is off the screen. `block` has `reset()`, `poke()`, `pick(name)`, `pause(on)` and `dispose()`.

With React:

```jsx
import { useEffect, useRef } from 'react';
import { mount } from './engine/mount.js';
import world from './worlds/my-world/world.js';

export function World() {
  const host = useRef(null);
  useEffect(() => {
    let gone = false, scene;
    mount(host.current, world).then((made) => (gone ? made.dispose() : (scene = made)));
    return () => {
      gone = true;
      scene?.dispose();
    };
  }, []);
  return <div ref={host} style={{ height: 480 }} />;
}
```

To draw it in a worker, so that a busy page never waits, add `{ artist: () => new Worker(new URL('./worlds/my-world/worker.js', import.meta.url), { type: 'module' }) }`.

To film it, mount it with `{ manual: true }` and call `step(1 / 30)` and `draw()` for every frame.
