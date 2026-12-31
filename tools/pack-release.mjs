import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const out = join(homedir(), 'Downloads', `thirteenth-toll-${version}.zip`);

rmSync(out, { force: true });
// Zip the contents of dist/ (including dotfiles like .htaccess) at the archive root so cPanel Extract drops them straight into place.
execFileSync('zip', ['-r', '-q', out, '.'], { cwd: new URL('../dist', import.meta.url), stdio: 'inherit' });
console.log(`Packed ${out}`);
