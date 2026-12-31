// Lets the bot play full runs, and a scripted player try the controls, and fails on any error or a run that
// gets stuck. Runs repeat exactly: the random numbers are seeded. Needs Google Chrome; no extra packages.
//   npm run check            (CHROME=/path/to/chrome to use another browser, SHOTS=dir to save pictures)
//
// Three kinds of run, for several seeds:
//   title   the bot on the title screen, where it can't die, through all 13 tolls (so every law)
//   frozen  the same on the second clock
//   watch   "Watch a bot play", with real damage, through both clocks until the bot wins or is silenced
//   hands   a scripted player using the keys, mouse, touch, pause and mute, for 40 seconds; seed 3 on the ice
// Then the parts that load when they're wanted: the tuning panel, the soft shading, and the boss's outline.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer as vite } from 'vite';

const root = new URL('..', import.meta.url).pathname;
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const isCI = !!process.env.CI;
const seeds = isCI ? [1] : [1, 2, 3];

const now = await vite({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false } });
await now.listen();
const url = `http://127.0.0.1:${now.httpServer.address().port}/`;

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
function play(kind, seed, drawEvery = 20) {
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
    if (seed === 3) g.clock(2);
    for (let i = 0; i < 40 * 60; i++) {
      const n = i / 60 | 0, code = codes[n % codes.length];
      if (i % 60 === 0) {
        if (n < 20) { key('keydown', code); point('pointermove', canvas, 200 + n * 45, 150 + (n * 97) % 400, 'mouse'); point('pointerdown', canvas, 200 + n * 45, 300, 'mouse', n % 3 ? 0 : 2); }
        else { point('pointerdown', canvas, 300, 400, 'touch'); point('pointermove', canvas, 300 + 60 * Math.cos(n), 400 + 60 * Math.sin(n), 'touch'); point('pointerdown', $(['bS', 'bG', 'bD', 'bJ'][n % 4]), 0, 0, 'touch'); }
      }
      if (i % 60 === 45) {
        if (n < 20) { key('keyup', code); point('pointerup', canvas, 0, 0, 'mouse', n % 3 ? 0 : 2); }
        else { point('pointerup', $(['bS', 'bG', 'bD', 'bJ'][n % 4]), 0, 0, 'touch'); point('pointerup', canvas, 0, 0, 'touch'); }
      }
      if (i === 610 || i === 640) key('keydown', 'KeyP');
      if (i === 1510 || i === 1540) $(i === 1510 ? 'bP' : 'go').click();
      if (i === 700 || i === 760) $('bM').click();
      g.step(1 / 60 - 1e-9);
      window.clock += 1000 / 60;
      if (i % drawEvery === 0) g.draw();
      if (g.s.over) g.P.hp = 100;
      if (i % 60 === 59) log.push(JSON.stringify({ ...g.s, a: g.P.a, menu: $('menu').hidden, title: $('mt').textContent, sound: $('bM').textContent, pips: $('pips').innerHTML.length, law: $('ln').textContent }));
    }
    return { end: 'played by hand', log };
  }
  if (kind === 'watch') g.start(true);
  else g.clock(kind === 'frozen' ? 2 : 1);
  let end = 'time ran out', top = 0;
  for (let i = 1; i <= 2 * 13 * 15 * 60 * 4; i++) {
    g.step(1 / 60 - 1e-9);
    window.clock += 1000 / 60;
    if (i % drawEvery === 0) g.draw();
    const s = g.s;
    if (kind === 'watch' && s.over) { end = `silenced at toll ${s.toll} of clock ${s.clock}`; log.push(JSON.stringify(s)); break; }
    const far = (s.clock - 1) * 13 + s.toll;
    if (far < top) { end = kind === 'watch' ? 'won' : 'through all 13'; break; }
    top = far;
    if (i % 60 === 0) log.push(JSON.stringify(s));
  }
  return { end, log };
}

// The tuning panel, and every extra in the picture, on and off again
async function extras() {
  const g = window.game, until = async f => { for (let i = 0; i < 200; i++) { if (f()) return; await new Promise(ok => setTimeout(ok, 25)); } throw new Error('gave up waiting for ' + f); };
  const key = on => on.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyT', bubbles: true }));
  const shown = () => { const p = document.querySelector('.lil-gui.root'); return !!p && getComputedStyle(p).display !== 'none'; };
  const $ = id => document.getElementById(id);
  $('ab').click();
  if (!$('about').open || !/^Version \d/.test($('abv').textContent) || !/^Made by \w/.test($('abm').textContent)) throw new Error('the About box is wrong');
  $('abx').click();
  g.start(true); g.toll(4); g.step(2);      // toll 4 brings a boss
  key(document.body); await until(shown);
  const usual = { ...g.tune };
  Object.assign(g.tune, { shade: true, foes: 1.5, foeSpeed: 2 });
  for (let i = 0; i < 20; i++) { g.step(.1); g.draw(); await new Promise(ok => setTimeout(ok, 25)); }
  Object.assign(g.tune, { shade: false, glow: 0, outline: false });
  g.step(.5); g.draw();
  [...document.querySelectorAll('.lil-gui button')].find(b => b.textContent === 'Back to normal').click();
  for (const k in usual) if (g.tune[k] !== usual[k]) throw new Error('Back to normal left ' + k + ' at ' + g.tune[k]);
  key(document.body); await until(() => !shown());
  g.step(1); g.draw();
}

async function browse(url, kind) {
  const profile = mkdtempSync(join(tmpdir(), 'toll-'));
  const ciFlags = isCI ? ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [];
  const winSize = isCI ? '--window-size=640,360' : '--window-size=1280,720';
  const child = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    winSize, '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', ...ciFlags, 'about:blank']);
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
      if (r.exceptionDetails) throw new Error(`${kind}: ${r.exceptionDetails.exception?.description}`);
      return r.result.value;
    };
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `(${rig})()` });

    const results = {};
    for (const seed of seeds) {
      await send('Page.navigate', { url });
      await run(`new Promise((ok, no) => { const t = Date.now(), i = setInterval(() => {
        if (window.game) { clearInterval(i); game.freeze(); ok(); }
        else if (Date.now() - t > 15000) no(new Error('the game did not load')) }, 20) })`);
      results[`${kind} ${seed}`] = await run(`(${play})('${kind}', ${seed}, ${isCI ? 300 : 20})`);
      if (process.env.SHOTS && seed === 1) {
        mkdirSync(process.env.SHOTS, { recursive: true });
        await run(`document.fonts.ready.then(() => { game.toll(${kind === 'hands' ? 1 : 13}); game.step(4); game.draw() })`);
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(process.env.SHOTS, `game-${kind}.png`), Buffer.from(shot.data, 'base64'));
      }
    }
    if (kind === 'title') {
      await run(`(${extras})()`);
      console.log('ok   extras: the About box, the tuning panel, soft shading and outlines');
    }
    ws.close();
    return { results, errors };
  } finally {
    const gone = new Promise(ok => child.once('exit', ok));
    child.kill();
    await gone;
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); } catch {}
  }
}

let bad = 0;
try {
  // One browser for each kind (parallel on local GPU, sequential on 2-core CI SwiftShader)
  const kinds = ['title', 'frozen', 'watch', 'hands'];
  const runs = [];
  if (isCI) { for (const k of kinds) runs.push(await browse(url, k)); }
  else runs.push(...await Promise.all(kinds.map(k => browse(url, k))));
  const results = Object.assign({}, ...runs.map(r => r.results)), errors = runs.flatMap(r => r.errors);
  for (const e of errors) { bad++; console.log('Page error,', e); }
  let wins = 0, falls = 0;
  for (const [key, { end, log }] of Object.entries(results)) {
    const s = JSON.parse(log.at(-1)), ok = end !== 'time ran out' && Number.isFinite(s.x) && Number.isFinite(s.score);
    if (end === 'won') wins++;
    if (end === 'won' || /clock 2/.test(end)) falls++;
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${key}: ${end}, ${log.length} s, score ${s.score}, kills ${s.kills}`);
  }
  if (!falls) { bad++; console.log(`FAIL the bot didn't beat the first clock in any of its ${seeds.length} runs`); }
  console.log(`The bot won ${wins} of ${seeds.length} full runs`);
} catch (e) {
  bad++;
  console.log(e.message);
} finally {
  await now.close();
}
console.log(bad ? 'Bot check FAILED' : 'Bot check passed');
process.exit(bad ? 1 : 0);
