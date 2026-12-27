// The page. It shows the worlds named here side by side; an address that ends in #starter shows that folder alone.
import { mount } from './engine/mount.js';

const show = location.hash ? [location.hash.slice(1)] : ['last-train', 'bell-the-cat'];

const worlds = import.meta.glob('./worlds/*/world.js', { import: 'default' });
const workers = import.meta.glob('./worlds/*/worker.js', { import: 'default', query: '?worker' });

const hosts = show.map(() => document.body.appendChild(document.createElement('div')));
for (const [i, name] of show.entries()) {
  const world = await worlds[`./worlds/${name}/world.js`]();
  const Artist = await workers[`./worlds/${name}/worker.js`]?.();
  await mount(hosts[i], world, { artist: Artist && (() => new Artist()) });
}

addEventListener('hashchange', () => location.reload());
