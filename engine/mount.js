// Puts a world into an element of the page and keeps it running while it can be seen. What is in it comes from its world.js.
import * as THREE from 'three/webgpu';
import { unpack } from './model.js';
import { ask, pack } from './draw.js';
import { createLook, forScreen, PLAIN } from './look.js';
import { createPace } from './pace.js';
import { createRig } from './rig.js';
import { createSparks } from './sparks.js';
import { alone, attend } from './awake.js';
import { clamp, lerp } from './math.js';

const LENS = 22,
  SPREAD = Math.tan((LENS * Math.PI) / 360),
  FRONT = Math.PI / 4;
// from 0 to 1 in a second and a half: too far at first, then back, then still
const REST = 1.6;
export const spring = (t) => {
  if (t <= 0 || t >= REST) return t > 0 ? 1 : 0.0001;
  const swing = Math.cos(3 * Math.PI * t) / Math.exp(5 * t);
  return Math.max(0.0001, 1 - swing);
};
// a block that comes up from below, `deep` under the ground at first
export const rise = (o, t, deep) => {
  const k = spring(t / 1.1);
  o.scale.setScalar(0.4 + 0.6 * k).setY(Math.max(0.001, k));
  o.position.y = (k - 1) * deep;
  return k;
};
// a thing that springs up out of the ground, `from` wide at first
export const sprout = (o, t, from = 0.7) => {
  const k = spring(t);
  o.visible = t > 0;
  o.scale.set(lerp(from, 1, k), Math.max(k, 0.001), lerp(from, 1, k));
  return k;
};

const TURN = Math.PI * 2,
  glide = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (2 - 2 * u) ** 3 / 2),
  closest = (a, to) => to + Math.round((a - to) / TURN) * TURN;

// The sun, and the group that carries it. Its shadows take in a ball round the middle of the block, wide enough for whatever flies about it
const WIDE = 1.7, // times the size of the block
  MIDDLE = -2.6;
function sunlight(from, size) {
  const sun = new THREE.DirectionalLight(),
    sky = new THREE.Group().add(sun, sun.target),
    { shadow } = sun,
    wide = Math.max(12.5, size * WIDE);
  sun.target.position.y = MIDDLE;
  sun.position.fromArray(from).setLength(30).add(sun.target.position);
  sun.castShadow = true;
  shadow.camera = new THREE.OrthographicCamera(-wide, wide, wide, -wide, 1, 60);
  shadow.mapSize.setScalar(2048);
  shadow.autoUpdate = false; // see frame()
  shadow.bias = -0.0014;
  shadow.normalBias = 0.04;
  return { sun, sky };
}

// host: an element with a size of its own. intro: let the block grow out of nothing. still: nothing floats and nothing happens by itself. artist: makes the block's worker, see draw.js.
// onCast({ met, waiting, shot }): who has been met, who is on the way, whom the camera is with. manual: nothing runs by itself, somebody calls step(dt) and draw(), to film it for example
export async function mount(
  host,
  world,
  {
    still = matchMedia('(prefers-reduced-motion: reduce)').matches,
    onReady,
    onCast,
    artist,
    intro = true,
    label = world.label,
    forceWebGL = false,
    manual = false,
  } = {},
) {
  const fine = matchMedia('(pointer: coarse)').matches ? 1.35 : 1,
    shapes = artist ? ask(artist, fine) : null; // phones get fewer triangles
  const style = { ...PLAIN, ...world.style },
    { height, gap = 1.6, frame: F, pitch = 0.42 } = world,
    renderer = new THREE.WebGPURenderer({ antialias: true, alpha: true, forceWebGL, powerPreference: 'low-power' });
  Object.assign(renderer, { toneMapping: THREE.NoToneMapping, outputColorSpace: THREE.LinearSRGBColorSpace }); // our materials see to it, see forScreen()
  await renderer.init();
  Object.assign(renderer.shadowMap, { enabled: true, type: THREE.PCFShadowMap });
  renderer.setClearColor(0, 0);
  const canvas = renderer.domElement;
  Object.assign(canvas.style, {
    display: 'block',
    width: '100%',
    height: '100%',
    touchAction: 'pan-y',
    outline: 'none',
    opacity: 0,
    transition: 'opacity .35s ease',
  });

  // ---- the scene
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(LENS, 1, 4, 170),
    root = new THREE.Group();
  scene.add(root);
  const { sun, sky } = sunlight(style.sun, style.size);
  scene.add(sky);
  const look = createLook(style, sun),
    { U } = look;
  let drawn = await shapes,
    nth = 0;
  const make = (draw, shadow = true, cheap = false) => unpack(look, drawn ? drawn[nth++] : pack(draw, cheap), shadow),
    sparks = createSparks(world.sparks || 260);
  scene.add(sparks.mesh);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), look.floor());
  floor.position.y = -height - gap;
  floor.renderOrder = -1;
  scene.add(floor);
  let folk = { met: [], waiting: [] };
  const send = () => onCast?.({ ...folk, shot: shot?.id ?? null }),
    tell = (f) => {
      folk = f;
      send();
    };
  const breathe = () => new Promise((r) => setTimeout(r)); // between the big pieces the page gets a turn, so that building never holds it up for long

  // ---- the eye. Either all of the block is in the picture, or one of those who live there. `shot`: { id, at(v), yaw, pitch, size, gone() }. `cut`: on the way from one to the other
  const view = { yaw: FRONT, pitch, tYaw: FRONT, tPitch: pitch, v: 0 },
    middle = new THREE.Vector3(0, F.middle, 0),
    eye = { at: middle.clone(), far: 40 },
    goal = new THREE.Vector3();
  let shot = null,
    cut = null;
  const fit = (tall, wide) => {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1;
    return Math.max(tall / 2, (wide / 2) * (h / w)) / SPREAD;
  };
  function aim(next, turn = true) {
    // turn: the eye may walk round the block; false while a hand is turning it
    if (!next && !shot) return;
    const yaw = closest(view.yaw, next ? next.yaw : FRONT + Math.round((view.yaw - FRONT) / (Math.PI / 2)) * (Math.PI / 2)),
      way = turn ? Math.abs(yaw - view.yaw) : 0;
    shot = next;
    view.v = 0;
    if (!turn) view.tPitch = Math.max(view.tPitch, pitch * 0.8);
    cut = {
      t: 0,
      long: still ? 0.001 : 0.95 + Math.min(1.1, way * 0.32),
      at: eye.at.clone(),
      far: eye.far,
      y0: view.yaw,
      y1: yaw,
      p0: view.pitch,
      p1: next ? next.pitch : pitch,
      way,
      turn,
    };
    send();
  }
  function follow(dt) {
    if (shot?.gone?.()) aim(null);
    const whole = fit(F.tall, F.wide),
      far = shot ? fit(shot.size, shot.size) : whole;
    if (shot) shot.at(goal);
    else goal.copy(middle);
    if (cut) {
      cut.t = Math.min(1, cut.t + dt / cut.long);
      const u = glide(cut.t);
      eye.at.lerpVectors(cut.at, goal, u);
      eye.far = cut.far * (far / cut.far) ** u + Math.sin(u * Math.PI) * cut.way * 2.4;
      if (cut.turn) {
        view.yaw = view.tYaw = lerp(cut.y0, cut.y1, u);
        view.pitch = view.tPitch = lerp(cut.p0, cut.p1, u);
      }
      if (cut.t >= 1) cut = null;
    } else {
      eye.at.copy(goal);
      eye.far = far;
    }
    U.ink.value = U.ink.base * clamp(eye.far / whole, 0.2, 1) ** 0.55;
    const cp = Math.cos(view.pitch);
    camera.position
      .set(Math.sin(view.yaw) * cp, Math.sin(view.pitch), Math.cos(view.yaw) * cp)
      .multiplyScalar(eye.far)
      .add(eye.at);
    camera.lookAt(eye.at);
    camera.updateMatrixWorld();
  }
  const act = await world.build({ look, make, sparks, root, fine, breathe, still, scene, tell }),
    rig = createRig(look, act.moving);
  scene.add(rig.group);
  drawn = null;
  // once the graphics card has the points of a model, the page need not keep them as well
  const loads = new Set();
  scene.traverse(({ geometry: g, material }) => {
    if (material) forScreen(material);
    if (g?.userData.lines !== undefined) for (const a of [g.index, ...Object.values(g.attributes)]) loads.add(a);
  });
  const unload = () => {
    for (const a of loads)
      if (renderer.backend.has(a)) {
        a.array = new a.array.constructor(0);
        loads.delete(a);
      }
  };
  const pick = (id) => {
    if (id === null || !act.cast || shot?.id === id) aim(null);
    else if (age > 3) {
      const next = act.cast.pick(id, time);
      if (next || shot) aim(next);
    }
  };

  // ---- the hand
  const ray = new THREE.Raycaster(),
    ball = new THREE.Sphere(),
    cube = new THREE.Box3(new THREE.Vector3(-style.size, -height, -style.size), new THREE.Vector3(style.size, 0, style.size)),
    hit = new THREE.Vector3(),
    mouse = new THREE.Vector2();
  let held = null,
    hot = false;
  const point = (e) => {
    const b = canvas.getBoundingClientRect();
    mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
    ray.setFromCamera(mouse, camera);
  };
  const over = (e) => {
    point(e);
    return ray.ray.intersectsBox(cube) || act.targets?.().some(under) || act.buttons?.().some(({ at }) => under(at));
  };
  const under = ([o, x, y, z, r]) => {
    ball.set(o.localToWorld(hit.set(x, y, z)), r);
    return ray.ray.intersectsSphere(ball);
  };
  const whom = (e) => {
    if (!act.cast) return null;
    point(e);
    let best = null,
      near = 1e9;
    for (const { id, at, r } of act.cast.spots(view.yaw)) {
      ball.set(at(hit).clone(), r);
      const p = ray.ray.intersectSphere(ball, hit),
        d = p ? p.distanceTo(camera.position) : 1e9;
      if (d < near) {
        near = d;
        best = id;
      }
    }
    return best;
  };
  const cursor = () => {
    canvas.style.cursor = hot ? 'pointer' : 'grab';
  };
  const down = (e) => {
    if (e.button) return;
    held = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now(), far: false };
    view.v = 0;
    if (e.pointerType !== 'touch') canvas.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (!held) {
      if (e.pointerType === 'touch') return;
      const now = over(e);
      if (now !== hot) {
        hot = now;
        cursor();
        if (hot) act.hover?.();
      }
      return;
    }
    const dx = e.clientX - held.x,
      dy = e.clientY - held.y;
    Object.assign(held, { x: e.clientX, y: e.clientY });
    if (!held.far && Math.hypot(e.clientX - held.x0, e.clientY - held.y0) > 6) {
      held.far = true;
      if (cut) cut.turn = false;
      aim(null, false);
    }
    if (!held.far) return;
    const k = 4.2 / Math.min(canvas.clientWidth, canvas.clientHeight);
    canvas.style.cursor = 'grabbing';
    view.tYaw -= dx * k;
    view.v = clamp(-dx * k * 60, -4, 4) * 0.4 + view.v * 0.6;
    if (e.pointerType !== 'touch') view.tPitch = clamp(view.tPitch + dy * k * 0.6, 0.12, 1.1);
  };
  const up = (e) => {
      const h = held;
      held = null;
      cursor();
      if (!h || h.far || e.type !== 'pointerup' || performance.now() - h.at > 500) return;
      const id = whom(e);
      if (id && id !== shot?.id) pick(id);
      else if (shot) aim(null);
      else if (over(e)) {
        // some things answer for themselves, the rest is a press on the world
        const thing = age > 3 && act.buttons?.().find(({ at }) => under(at));
        if (thing) thing.press(time);
        else poke(true);
      }
    },
    leave = () => {
      if (hot && !held) {
        hot = false;
        cursor();
      }
    };
  const keys = (e) => {
    const s = { ArrowLeft: 0.3, ArrowRight: -0.3 }[e.key];
    if (s) {
      if (cut) cut.turn = false;
      aim(null, false);
      view.tYaw += s;
      e.preventDefault();
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (shot) aim(null);
      else poke(true);
      e.preventDefault();
    }
  };
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'button');
  canvas.setAttribute('aria-label', label);
  cursor();
  for (const [k, f] of Object.entries({
    pointerdown: down,
    pointermove: move,
    pointerup: up,
    pointercancel: up,
    pointerleave: leave,
    keydown: keys,
  }))
    canvas.addEventListener(k, f);

  // ---- time
  let time = 40,
    age = still || !intro ? 20 : 0;
  function poke(byHand = false) {
    if (age > 3) act.poke?.(byHand, time);
  }
  function reset() {
    aim(null, false);
    act.reset?.(time, false);
    Object.assign(view, { tYaw: closest(view.yaw, FRONT), tPitch: pitch, v: 0 });
    if (!still) age = 0;
  }
  function step(dt) {
    time += dt;
    age += dt;
    if (!held) {
      view.tYaw += view.v * dt;
      view.v *= Math.exp(-dt * 3.2);
    }
    const behind = Math.exp(-dt * (age < 2.5 && !held ? 2.6 : 14)); // how much of the way is still left after dt
    view.yaw = lerp(view.tYaw, view.yaw, behind);
    view.pitch = lerp(view.tPitch, view.pitch, behind);
    const bob = still ? 0 : Math.sin(time * 0.95) * 0.17;
    root.position.y = bob;
    root.rotation.set(still ? 0 : Math.sin(time * 0.7) * 0.006, 0, still ? 0 : Math.cos(time * 0.6) * 0.007);
    sky.position.copy(root.position); // the light floats along, or the shadows would crawl
    sky.rotation.copy(root.rotation);
    U.time.value = time;
    U.grow.value = age;
    U.lift.value = bob;
    root.updateMatrixWorld();
    act.update?.({ time, dt, age, bob, still, yaw: view.yaw });
    look.light();
    sparks.update(dt);
    scene.updateMatrixWorld();
    rig.update();
    follow(dt);
  }
  const draw = () => {
    renderer.render(scene, camera);
    if (loads.size) unload();
  };

  // ---- drawn only when somebody can see it, and only as often as it takes, see pace.js
  let shown = true,
    paused = false,
    gone = false,
    ready = false,
    first = 0,
    shade = 0;
  const pace = createPace(() => resize()),
    idle = () => alone() && !act.busy?.(),
    lively = () => held || hot || cut || age < 4 || act.busy?.(),
    run = () => renderer.setAnimationLoop(ready && shown && !paused && !document.hidden && !gone && !manual && !idle() ? frame : null);
  function frame(now) {
    if (idle()) return run(); // not in the middle of something: no train is left hanging in the air
    const full = lively(),
      since = pace.due(now, full && first > 60);
    if (since === null) return;
    step(first < 2 ? 0 : since);
    // shadows take a picture of their own, so they come less often when it is quiet or the machine has enough to do
    if (first < 4 || now - shade > (pace.rung ? 55 : full ? 14 : 30)) {
      shade = now;
      sun.shadow.needsUpdate = true;
    }
    draw();
    if (++first === 3) {
      canvas.style.opacity = 1;
      onReady?.();
    }
  }
  function resize() {
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight),
      dots = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (w * h))) * pace.dots;
    renderer.setPixelRatio(Math.max(dots, 0.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    U.ink.base = style.ink * clamp(620 / Math.min(h, w), 0.9, 1.9) ** 0.8;
    if (first && !manual) {
      step(0);
      draw();
    }
  }
  const again = () => {
      pace.again();
      run();
    },
    ro = new ResizeObserver(resize),
    io = new IntersectionObserver((all) => {
      shown = all.at(-1).isIntersecting;
      again();
    }),
    rest = attend(again);
  host.append(canvas);
  ro.observe(host);
  io.observe(host);
  resize();
  document.addEventListener('visibilitychange', again);
  act.reset?.(time, still || !intro);
  if (!manual) {
    step(0);
    sun.shadow.needsUpdate = true;
    await renderer.compileAsync(scene, camera).catch(() => {});
  }
  ready = true;
  run(); // the graphics card gets its programs before the first picture, bit by bit
  return {
    reset,
    pick,
    poke: () => poke(true),
    pause(on) {
      paused = on;
      again();
    },
    step,
    draw: () => {
      sun.shadow.needsUpdate = true;
      draw();
    },
    view,
    canvas,
    dispose() {
      gone = true;
      renderer.setAnimationLoop(null);
      rest();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', again);
      scene.traverse((o) => o.geometry?.dispose());
      renderer.dispose();
      canvas.remove();
    },
  };
}
