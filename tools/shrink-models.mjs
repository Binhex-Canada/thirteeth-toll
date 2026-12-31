// Shrinks every .glb and .gltf in models/ into public/models/, ready for the game to load.
//   npm run models
// Geometry is packed with Meshopt and pictures become WebP, 1024 pixels at most. The originals are left alone.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

const root = new URL('..', import.meta.url).pathname, from = join(root, 'models'), to = join(root, 'public/models');
const found = existsSync(from) ? readdirSync(from).filter(f => /\.(glb|gltf)$/i.test(f)) : [];
if (!found.length) console.log('No models yet. Put .glb or .gltf files in models/ and run this again.');
const size = f => (statSync(f).size / 1024).toFixed(0) + ' KB';
for (const f of found) {
  const a = join(from, f), b = join(to, basename(f, extname(f)) + '.glb');
  mkdirSync(to, { recursive: true });
  execFileSync(join(root, 'node_modules/.bin/gltf-transform'),
    ['optimize', a, b, '--compress', 'meshopt', '--texture-compress', 'webp', '--texture-size', '1024'], { stdio: ['ignore', 'ignore', 'inherit'] });
  console.log(`${f}: ${size(a)} -> ${size(b)}`);
}
