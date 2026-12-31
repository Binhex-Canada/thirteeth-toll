import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const { version, author } = JSON.parse(readFileSync(new URL('package.json', import.meta.url), 'utf8'));
const rawGoat = (process.env.VITE_GOATCOUNTER ?? 'binhex').trim();
const goatCode = rawGoat.toLowerCase() === 'off' ? '' : rawGoat;
const goatOrigin = /^[a-z0-9-]+$/i.test(goatCode) ? ` https://${goatCode}.goatcounter.com` : '';

// Relative paths, so the built game works from any folder on a web server.
export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(version.replace(/\.0$/, '')), __MAKER__: JSON.stringify(author) },     // for the About box
  plugins: [
    // Only allow the single GoatCounter endpoint in CSP when VITE_GOATCOUNTER is set at build time.
    {
      name: 'csp-telemetry',
      configureServer(server) {
        // Restart Vite automatically whenever package.json version changes while Play 13.command is open.
        server.watcher.add('package.json');
        server.watcher.on('change', file => { if (file.endsWith('package.json')) server.restart(); });
      },
      transformIndexHtml(html) {
        return goatOrigin ? html.replace("connect-src 'self'", `connect-src 'self'${goatOrigin}`) : html;
      },
    },
    // Lets people install the finished game as an app, and play it with no connection. Only the build has it, so
    // `npm run dev` always shows the latest code. A new version takes over once every window of the old one is
    // closed, never in the middle of a run.
    VitePWA({
      registerType: 'prompt',
      injectRegister: 'script-defer',
      manifest: {
        name: 'The Thirteenth Toll',
        short_name: '13',
        description: 'Fight clockwork knights on a giant clock face. Every toll of the bell changes the rules.',
        display: 'fullscreen',
        background_color: '#2a0f1f',
        theme_color: '#2a0f1f',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,woff2,png,glb,webp,mp3,ogg,m4a,wav}'],
        maximumFileSizeToCacheInBytes: 30 * 1024 * 1024,
      },
    }),
  ],
});
