// Lets the bot play full runs in the original prototype and in the current code, with the same random
// numbers, and checks that both play out identically. Needs Google Chrome; no extra packages.
//   npm run check            (CHROME=/path/to/chrome to use another browser, SHOTS=dir to save pictures)
//
// Three kinds of run, for several seeds:
//   title  the bot on the title screen, where it can't die, through all 13 tolls (so every law)
//   watch  "Watch a bot play", with real damage, until the bot wins or is silenced
//   hands  a scripted player using the keys, mouse, touch, pause and mute, for 40 seconds
import { execFileSync, spawn } from 'node:child_process';
import { createServer as http } from 'node:http';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer as vite } from 'vite';

const root = new URL('..', import.meta.url).pathname;
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const seeds = [1, 2, 3];

// The prototype as first committed, with three.js 0.160.0 from node_modules instead of the CDN.
const first = execFileSync('git', ['rev-list', '--max-parents=0', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const original = execFileSync('git', ['show', `${first}:index.html`], { cwd: root, encoding: 'utf8' })
  .replace('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js', '/three.min.js');
const three = readFileSync(join(root, 'node_modules/three/build/three.min.js'));
const old = http((q, r) => {
  const js = q.url === '/three.min.js';
  r.setHeader('content-type', js ? 'text/javascript' : 'text/html');
  r.end(js ? three : original);
}).listen(0, '127.0.0.1');
await new Promise(ok => old.once('listening', ok));
const now = await vite({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false } });
await now.listen();
const urls = {
  original: `http://127.0.0.1:${old.address().port}/`,
  current: `http://127.0.0.1:${now.httpServer.address().port}/`,
};

// Runs in the page before the game: seeded randomness and a clock that only moves with the game.
function rig() {
  let a = 1;
  window.seed = n => { a = n; };
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  window.clock = 0;
  performance.now = () => window.clock;
  window.requestAnimationFrame = () => 0;     // the check steps the game itself
  Element.prototype.setPointerCapture = () => {};     // made-up touches can't be captured
}

// One run, a line of state per second of play.
function play(kind, seed) {
  const g = window.game, log = [];
  window.seed(seed);
  const $ = id => document.getElementById(id);
  const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
  const point = (type, on, x, y, pointerType, button = 0) => on.dispatchEvent(new PointerEvent(type,
    { clientX: x, clientY: y, pointerType, button, pointerId: pointerType === 'mouse' ? 1 : 7, bubbles: true, cancelable: true }));
  const canvas = document.querySelector('canvas');
  if (kind === 'hands') {
    const codes = ['KeyW', 'KeyD', 'KeyS', 'KeyA', 'ArrowUp', 'ArrowLeft', 'Space', 'KeyJ', 'KeyK', 'ShiftLeft'];
    $('go').click();
    for (let i = 0; i < 40 * 60; i++) {
      const n = i / 60 | 0, code = codes[n % codes.length];
      if (i % 60 === 0) {
        if (n < 20) { key('keydown', code); point('pointermove', canvas, 200 + n * 45, 150 + (n * 97) % 400, 'mouse'); point('pointerdown', canvas, 200 + n * 45, 300, 'mouse', n % 3 ? 0 : 2); }
        else { point('pointerdown', canvas, 300, 400, 'touch'); point('pointermove', canvas, 300 + 60 * Math.cos(n), 400 + 60 * Math.sin(n), 'touch'); point('pointerdown', $(['bS', 'bG', 'bD'][n % 3]), 0, 0, 'touch'); }
      }
      if (i % 60 === 45) {
        if (n < 20) { key('keyup', code); point('pointerup', canvas, 0, 0, 'mouse', n % 3 ? 0 : 2); }
        else { point('pointerup', $(['bS', 'bG', 'bD'][n % 3]), 0, 0, 'touch'); point('pointerup', canvas, 0, 0, 'touch'); }
      }
      if (i === 610 || i === 640) key('keydown', 'KeyP');
      if (i === 1510 || i === 1540) $(i === 1510 ? 'bP' : 'go').click();
      if (i === 700 || i === 760) $('bM').click();
      g.step(1 / 60 - 1e-9);
      window.clock += 1000 / 60;
      if (i % 20 === 0) g.draw();
      if (g.s.over) g.P.hp = 100;
      if (i % 60 === 59) log.push(JSON.stringify({ ...g.s, a: g.P.a, menu: $('menu').hidden, title: $('mt').textContent, sound: $('bM').textContent, pips: $('pips').innerHTML.length, law: $('ln').textContent }));
    }
    return { end: 'played by hand', log };
  }
  if (kind === 'watch') g.start(true);
  else g.toll(14);                     // on the title screen, past the last toll means a clean restart
  let end = 'time ran out', top = 0;
  for (let i = 1; i <= 13 * 15 * 60 * 4; i++) {
    g.step(1 / 60 - 1e-9);
    window.clock += 1000 / 60;
    if (i % 20 === 0) g.draw();
    const s = g.s;
    if (kind === 'watch' && s.over) { end = 'silenced at toll ' + s.toll; log.push(JSON.stringify(s)); break; }
    if (s.toll < top) { end = kind === 'watch' ? 'won' : 'through all 13'; break; }
    top = s.toll;
    if (i % 60 === 0) log.push(JSON.stringify(s));
  }
  return { end, log };
}

async function browse(url, name) {
  const profile = mkdtempSync(join(tmpdir(), 'toll-'));
  const child = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--window-size=1280,720', '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', 'about:blank']);
  try {
    const port = await new Promise((ok, no) => {
      let text = '';
      child.stderr.on('data', d => { const m = (text += d).match(/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); });
      child.once('error', no);
      child.once('exit', () => no(new Error('Chrome closed: ' + text)));
    });
    const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(ok => { ws.onopen = ok; });
    const waiting = new Map(), errors = [];
    let id = 0;
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id) waiting.get(m.id)(m);
      else if (m.method === 'Runtime.exceptionThrown') {
        const d = m.params.exceptionDetails;
        errors.push(d.exception?.description || d.text);
      }
    };
    const send = (method, params = {}) => new Promise((ok, no) => {
      waiting.set(++id, m => (m.error ? no(new Error(m.error.message)) : ok(m.result)));
      ws.send(JSON.stringify({ id, method, params }));
    });
    const run = async code => {
      const r = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(`${name}: ${r.exceptionDetails.exception?.description}`);
      return r.result.value;
    };
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `(${rig})()` });

    const results = {};
    for (const kind of ['title', 'watch', 'hands']) for (const seed of seeds) {
      await send('Page.navigate', { url });
      await run(`new Promise((ok, no) => { const t = Date.now(), i = setInterval(() => {
        if (window.game) { clearInterval(i); game.freeze(); ok(); }
        else if (Date.now() - t > 15000) no(new Error('the game did not load')) }, 20) })`);
      results[`${kind} ${seed}`] = await run(`(${play})('${kind}', ${seed})`);
      if (process.env.SHOTS && seed === 1) {
        mkdirSync(process.env.SHOTS, { recursive: true });
        await run(`document.fonts.ready.then(() => { game.toll(${kind === 'title' ? 13 : 1}); game.step(4); game.draw() })`);
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(process.env.SHOTS, `${name}-${kind}.png`), Buffer.from(shot.data, 'base64'));
      }
    }
    ws.close();
    return { results, errors };
  } finally {
    const gone = new Promise(ok => child.once('exit', ok));
    child.kill();
    await gone;
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

let bad = 0;
try {
  // Wait for both, so neither browser is left open if the other fails.
  const both = await Promise.allSettled([browse(urls.original, 'original'), browse(urls.current, 'current')]);
  for (const r of both) if (r.status === 'rejected') throw r.reason;
  const [a, b] = both.map(r => r.value);
  for (const e of [...a.errors.map(e => 'original: ' + e), ...b.errors.map(e => 'current: ' + e)]) { bad++; console.log('Page error,', e); }
  for (const key of Object.keys(a.results)) {
    const x = a.results[key], y = b.results[key], n = Math.max(x.log.length, y.log.length);
    let same = x.end === y.end;
    for (let i = 0; i < n; i++) if (x.log[i] !== y.log[i]) {
      same = false;
      console.log(`${key}: differs at ${i + 1} s\n  original ${x.log[i]}\n  current  ${y.log[i]}`);
      break;
    }
    const s = JSON.parse(y.log.at(-1));
    const full = !key.startsWith('title') || y.end === 'through all 13';
    if (!same || !full) bad++;
    console.log(`${same && full ? 'ok  ' : 'FAIL'} ${key}: ${y.end}, ${y.log.length} s, score ${s.score}, kills ${s.kills}${same ? ', same as the original' : ''}`);
  }
} catch (e) {
  bad++;
  console.log(e.message);
} finally {
  await now.close();
  old.close();
}
console.log(bad ? 'Bot check FAILED' : 'Bot check passed');
process.exit(bad ? 1 : 0);
