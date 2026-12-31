// Builds a single self-contained `The Thirteenth Toll.html` (JS + CSS + fonts + favicon inlined)
// that anyone can double-click straight from disk (`file://`) offline with no server or install,
// and packs it with LICENSE.txt into ~/Downloads/The-Thirteenth-Toll-v<version>-offline.zip.

import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';

const root = new URL('..', import.meta.url).pathname;
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const { version, author } = pkg;
const tmpOut = join(root, 'dist-offline');

rmSync(tmpOut, { recursive: true, force: true });

await build({
  root,
  configFile: false,
  base: './',
  logLevel: 'warn',
  define: {
    __VERSION__: JSON.stringify(version.replace(/\.0$/, '')),
    __MAKER__: JSON.stringify(author),
    'import.meta.env.VITE_GOATCOUNTER': JSON.stringify('off'),
  },
  build: {
    outDir: tmpOut,
    emptyOutDir: true,
    assetsInlineLimit: 200_000, // inline .woff2 fonts & icons as data: URIs
    cssCodeSplit: false,
    rolldownOptions: {
      output: {
        codeSplitting: false,
      },
    },
  },
});

let html = readFileSync(join(tmpOut, 'index.html'), 'utf8');
const assetsDir = join(tmpOut, 'assets');
const files = readdirSync(assetsDir);
const jsFile = files.find(f => f.endsWith('.js'));
const cssFiles = files.filter(f => f.endsWith('.css'));

if (!jsFile) throw new Error('Expected single bundled JS file in dist-offline/assets');
const jsCode = readFileSync(join(assetsDir, jsFile), 'utf8').replace(/<\/script/gi, '<\\/script');

// Inline any extracted CSS (including @font-face data: URIs)
for (const cssFile of cssFiles) {
  const cssCode = readFileSync(join(assetsDir, cssFile), 'utf8');
  html = html.replace(
    new RegExp(`<link[^>]+href=["'][^"']*${cssFile.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`, 'i'),
    () => `<style>${cssCode}</style>`,
  );
}

// Inline the SVG favicon as a data: URI and drop external .ico / apple-touch-icon links so file:// never 404s
const favSvg = readFileSync(join(root, 'public', 'favicon.svg'), 'utf8');
const favData = `data:image/svg+xml;base64,${Buffer.from(favSvg).toString('base64')}`;
html = html
  .replace(/<link rel="icon"[^>]*favicon\.svg[^>]*>/i, `<link rel="icon" type="image/svg+xml" href="${favData}">`)
  .replace(/<link rel="icon"[^>]*favicon\.ico[^>]*>\s*/i, '')
  .replace(/<link rel="apple-touch-icon"[^>]*>\s*/i, '');

// Lock CSP for a self-contained offline file (no network allowed at all, inline module/styles/data-URIs allowed)
html = html.replace(
  /<meta http-equiv="Content-Security-Policy"[^>]*>/i,
  `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; base-uri 'none'">`,
);

// Replace external <script type="module" ... src="..."> with inline <script type="module">
html = html.replace(
  /<script type="module"[^>]*src=["'][^"']+["'][^>]*><\/script>/i,
  () => `<script type="module">\n${jsCode}\n</script>`,
);

const stageDir = join(tmpOut, 'package');
mkdirSync(stageDir, { recursive: true });
const outHtmlPath = join(stageDir, 'The Thirteenth Toll.html');
writeFileSync(outHtmlPath, html, 'utf8');
writeFileSync(join(stageDir, 'LICENSE.txt'), readFileSync(join(root, 'public', 'LICENSE.txt'), 'utf8'), 'utf8');

const zipOut = process.env.OFFLINE_ZIP || join(homedir(), 'Downloads', `The-Thirteenth-Toll-v${version}-offline.zip`);
rmSync(zipOut, { force: true });
execFileSync('zip', ['-r', '-q', zipOut, 'The Thirteenth Toll.html', 'LICENSE.txt'], { cwd: stageDir, stdio: 'inherit' });

console.log(`Built standalone HTML (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB) -> ${zipOut}`);
