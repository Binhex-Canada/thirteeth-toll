# <img src="public/icon-192.png" width="56" alt="" align="top"> The Thirteenth Toll

A 3D hack and slash arena game made with Three.js. You fight clockwork knights on a giant floating clock
face, and every toll of the bell changes the rules. Survive to the thirteenth, and the clock breaks and drops you
on to the next.

<p>
  <img src="docs/title.jpg" width="32%" alt="Title screen">
  <img src="docs/brass-clock.jpg" width="32%" alt="The Brass Clock">
  <img src="docs/frozen-clock.jpg" width="32%" alt="The Frozen Clock">
</p>

## Play it (no install needed)

Download **`The-Thirteenth-Toll-v0.1.3.1-offline.zip`** from [Releases](../../releases/latest), unzip it, and
double-click **`index.html`**. Everything (code, styles, and fonts) is packed into that single HTML
file, so it opens and plays straight from your computer in any modern browser on Mac, Windows, or Linux.

## Run or build from source

If you cloned or downloaded the **source repository** instead of the release zip, don't double-click `index.html`
directly—browsers block unbundled JavaScript modules (`src/*.js`) when opened from disk (`file://`), so you'll only
see a blank page. Start the local server instead:

- **macOS shortcut:** Double-click `Play 13.command` (starts the local server and opens the game in your browser; close the Terminal window to stop).
- **Command line** (requires [Node.js](https://nodejs.org) 22.12 or newer):

      npm install
      npm run dev        # start local dev server with live reload
      npm run build      # build the web bundle into dist/
      npm run pack       # build and zip dist/ into ~/Downloads for web hosting
      npm run offline    # build the single-file offline HTML zip into ~/Downloads
      npm run preview    # serve the production dist/ build locally
      npm run check      # run automated bot & input tests in Chrome
      npm run models     # shrink 3D models (see models/README.md)

## Controls

| | Keyboard and mouse | Touch |
|---|---|---|
| Move | WASD or arrow keys | Drag on the left of the screen |
| Aim | Mouse | Automatic |
| Sword | Left click or J | Sword |
| Gun | Right click or K | Gun |
| Jump | Space | Jump |
| Dash | Shift | Dash |
| Pause | P or Esc | Pause |
| Tuning panel | T | |

- Hold an attack to keep attacking.
- Sword hits load your gun, and swat bolts back.
- Gun kills drop embers that heal you.
- Jump over the great clock hand and shockwaves, or dash through trouble.

## Clocks

Thirteen tolls of 15 seconds each, then the floor breaks. You land on the next clock with full health and your score.
Once you've reached a clock you can start from it on the title screen.

| | |
|---|---|
| 1. The Brass Clock | One hand sweeps round. The boss is the abbot |
| 2. The Frozen Clock | The floor slides. A second, shorter hand turns the other way. Blocks of ice fall on the red marks and shatter, hurting anyone under them, enemies too. New laws: Hailstorm, Deep freeze, Quick hands. The boss is the abbess |
| 3. The Fire Clock | Two faster counter-rotating hands. Your sword burns with flame, erupting magma craters burst on the red marks, dashing leaves a blazing ember trail, and killing a burning enemy loads +1 shot into your gun. New laws: Inferno, Scorched edge, Wildfire. The boss is the Ashen Archon |

To add another, add it to the list in `src/clocks.js`.

## Enemies

Red marks on the floor show where an attack will land, and fill up as it gets close.

| | From toll | Attacks |
|---|---|---|
| Squire | 1 | Sword swipe; from toll 3, leaps at you |
| Arbalest | 2 | Aimed bolt; from toll 4, a fan of three |
| Censer | 2 | Weaves in and explodes |
| Lancer | 3 | Charges in a straight line, right off the edge if you dodge there |
| Warden | 4 | Shield blocks hits from the front until it breaks; shoves you back |
| Ringer | 5 | Keeps its distance and rings out shockwaves: dash through them |
| Skater | 1, frozen clock only | Circles you at speed, then cuts straight through |
| Cinder | 1, fire clock only | Fast twin-blade obsidian knight that leaps at you |
| Pyromancer | 2, fire clock only | Calls erupting magma craters beneath you |
| Ashen Archon | 4, 7, 10, 13, fire clock | Flame slam, a ring of erupting craters, shockwaves, a ring of bolts |
| Abbess | 4, 7, 10, 13, frozen clock | Staff slam, a ring of falling ice, a ring of bolts |
| Abbot | 4, 7, 10, 13 | Hammer slam, shockwave, a ring of bolts; faster below half health |

On the frozen clock the others arrive two tolls sooner. From toll 5 a few are gilded: bigger, tougher, and worth three times the points.

## Tuning panel

T opens sliders for run speed, dash, damage, enemy numbers and speed, and the picture, with a live frame-rate
counter (click it for milliseconds a frame). Changes last until you reload. `Copy my changes` copies them; to keep
one, change its number in `tune` in `src/state.js`.

`Soft shading` more than doubles the drawing time, so it starts off. With `Cut back if slow` on, a machine that
can't keep up loses the shading first, then the glow, then some sharpness.

## Sounds

Every sound is generated. To use a recording instead, or add music, drop a file in `src/sounds/`: the names are in
the README there.

## Install it, and play offline

The finished build (`npm run build`) can be installed as an app from the browser, and after one visit it plays with
no connection. It has to be on an `https` site, or on your own machine with `npm run preview`. The version from
`Play 13.command` is for working on, so it doesn't have this. A new version appears once every window of the old one is closed.

## Saving

The browser keeps your best score and the furthest clock you've reached, in local storage. Clearing its cookies and
site data erases them, and the menu says so. A run in progress isn't saved.

## Telemetry (optional)

`src/telemetry.js` supports privacy-first, cookieless play counts via [GoatCounter](https://www.goatcounter.com)
(free for personal sites). It is **off by default** and makes no network requests unless you build with
`VITE_GOATCOUNTER=<your-site-code>` (e.g., set as a build environment variable on Cloudflare Pages, Netlify, or
Vercel). When enabled, it only allows that single domain in the CSP, never runs on `localhost`, respects Do Not
Track / Global Privacy Control, and records anonymous play milestones (`/play`, run starts, clock clears, wins, and
where runs end).

## About box

The About button on the title and pause screens shows the version and maker, taken from `version` and `author` in
`package.json`.

## Test switches

In the browser console, `game` has:

| | |
|---|---|
| `game.freeze()` | Stop the live loop (reload the page to restart it) |
| `game.step(s, dt)` | Play `s` seconds of the game at once, `dt` seconds a step (1/60 if left out) |
| `game.draw()` | Draw one frame |
| `game.start(bot)` | Start a run: `true` for the bot, `false` for you |
| `game.bot(on)` | Hand the controls to the bot, or take them back |
| `game.clock(n)` | Start again on clock `n` |
| `game.toll(n)` | Jump to toll `n`; 14 breaks the clock |
| `game.tune` | The numbers the tuning panel changes |
| `game.s`, `game.P` | The state of the run, and the hero |

`npm run check` uses them to play full bot runs and try a scripted player's controls. It fails on any error,
a run that gets stuck, or a bot that never beats the first clock. It needs Google Chrome and takes about a minute.

## Code

| `src/` | |
|---|---|
| `main.js` | The main loop and the test switches |
| `state.js` | The run in progress (`G`) and the tuning numbers (`tune`), shared by the other modules |
| `world.js` | Renderer, glow, outlines, lights, the clock face and its hand, sparks and scrap |
| `effects.js` | Smoke, fire and magic, with three.quarks |
| `panel.js` | The tuning panel |
| `draw.js` | Puts the current state on screen |
| `enemies.js` | Enemy models, arrival and behaviour |
| `hero.js` | The hero's model and movement |
| `combat.js` | Hits, sword, gun, bolts, bombs and embers |
| `clocks.js` | The clocks: how each looks and what's different on it |
| `ice.js` | Falling blocks of ice |
| `laws.js` | The laws, the bell that changes them, and the fall between clocks |
| `input.js` | Keyboard, mouse and touch |
| `bot.js` | The bot |
| `audio.js` | Generated sound, and recordings with howler.js |
| `ui.js` | HUD, menus and pausing |
| `telemetry.js` | Optional cookieless play counts (GoatCounter) |
| `util.js` | Small maths helpers |

Three.js is locked at 0.188.0 and postprocessing at 6.39.7.

## License

Released under the [MIT License](LICENSE). Bundled runtime libraries (`three`, `three.quarks`, `howler`) are MIT-licensed, and the bundled fonts (`Pirata One`, `Saira Condensed`) are licensed under the SIL Open Font License 1.1 (`src/fonts/`).
