# The Thirteenth Toll

A 3D hack and slash arena game made with Three.js. You fight clockwork knights on a giant floating clock
face, and every toll of the bell changes the rules. Survive to the thirteenth.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

    npm install
    npm run dev        # play at the address it prints; reloads as you edit
    npm run build      # make the finished game in dist/
    npm run preview    # play the finished build
    npm run check      # test: see below

Opening `index.html` straight from disk doesn't work; use one of the commands above.

## Controls

| | Keyboard and mouse | Touch |
|---|---|---|
| Move | WASD or arrow keys | Drag on the left of the screen |
| Aim | Mouse | Automatic |
| Sword | Left click or J | Sword |
| Gun | Right click or K | Gun |
| Dash | Space or left Shift | Dash |
| Pause | P or Esc | Pause |

- Hold an attack to keep attacking.
- Sword hits load your gun, and swat bolts back.
- Gun kills drop embers that heal you.
- Dash through the great clock hand, or ride out the hit.

## Test switches

In the browser console, `game` has:

| | |
|---|---|
| `game.freeze()` | Stop the live loop (reload the page to restart it) |
| `game.step(s, dt)` | Play `s` seconds of the game at once, `dt` seconds a step (1/60 if left out) |
| `game.draw()` | Draw one frame |
| `game.start(bot)` | Start a run: `true` for the bot, `false` for you |
| `game.bot(on)` | Hand the controls to the bot, or take them back |
| `game.toll(n)` | Jump to toll `n` |
| `game.s`, `game.P` | The state of the run, and the hero |

`npm run check` uses them to play full bot runs, and a scripted player's controls, in both the original
prototype (the first commit) and the current code. It uses the same random numbers in both and fails if they
ever differ, so it will also fail after a deliberate gameplay change. It needs Google Chrome and takes about
a minute.

## Code

| `src/` | |
|---|---|
| `main.js` | The main loop and the test switches |
| `state.js` | The run in progress (`G`), shared by the other modules |
| `world.js` | Renderer, lights, the clock face and its hand, effects |
| `draw.js` | Puts the current state on screen |
| `enemies.js` | Enemy models, arrival and behaviour |
| `hero.js` | The hero's model and movement |
| `combat.js` | Hits, sword, gun, bolts, bombs and embers |
| `laws.js` | The laws, and the bell that changes them |
| `input.js` | Keyboard, mouse and touch |
| `bot.js` | The bot |
| `audio.js` | Synthesised sound |
| `ui.js` | HUD, menus and pausing |
| `util.js` | Small maths helpers |
