// The main loop: one step of the game, one frame, and the test switches.
import {max, clamp} from './util.js';
import {G, tune} from './state.js';
import {coarser, stepEffects, warmUp} from './world.js';
import {stepFoes} from './enemies.js';
import {stepHero} from './hero.js';
import {reset, nextToll, stepShift} from './laws.js';
import {stepIce} from './ice.js';
import {stepFire} from './fire.js';
import {CLOCKS} from './clocks.js';
import {stepShots} from './combat.js';
import {draw} from './draw.js';
import {hud, start} from './ui.js';
import {typing} from './input.js';
import {stepMusic} from './audio.js';

function step(dt){
  G.time+=dt;if(G.stop>0){G.stop-=dt;dt*=.06}
  if(G.shift){stepShift(dt);stepEffects(dt,32);G.shake=max(0,G.shake-dt*2.4);return}
  G.tt-=dt;if(G.tt<=0&&!G.over){nextToll();if(G.shift)return}if(!G.running)return;
  if(!G.over)stepHero(dt);
  const g=G.L.moon?8:32,slow=(G.L.slow?.5:1)*(CLOCKS[G.clock].pace||1)*tune.foeSpeed;
  stepFoes(dt,g,slow);stepShots(dt,slow);stepIce(dt,slow);stepFire(dt,slow);stepEffects(dt,g);
  G.comboT-=dt;if(G.comboT<=0)G.combo=0;G.shake=max(0,G.shake-dt*2.4);
}

reset();warmUp();
/* T opens the tuning panel, loaded only when it's wanted */
let panel=null;
addEventListener('keydown',async e=>{if(e.code!=='KeyT'||e.repeat||e.metaKey||e.ctrlKey||typing(e))return;panel??=await import('./panel.js');panel.toggle()});
let prev=performance.now(),slowF=0,auto=true;
function frame(n){
  if(auto)requestAnimationFrame(frame);const raw=(n-prev)/1000,dt=clamp(raw,0,.034);prev=n;
  if(raw>.022&&raw<.2)slowF++;else slowF=max(0,slowF-1);if(slowF>45){slowF=0;coarser()}
  if(!G.paused)step(dt);draw(G.paused?0:dt);hud();stepMusic();panel?.tick();
}
requestAnimationFrame(frame);
/* Test switches: freeze the loop, step it by hand, let the bot take the seat */
window.game={freeze(){auto=false},step(s,dt=1/60){for(let t=0;t<s;t+=dt)if(!G.paused)step(dt)},draw(){draw(1/60);hud()},start,bot(b){G.botOn=b},toll(n){G.toll=n-1;nextToll()},
  clock(n){if(CLOCKS[n]){G.clock=n;reset()}},get s(){return{clock:G.clock,toll:G.toll,score:G.score,kills:G.kills,hp:G.P.hp|0,foes:G.foes.length,attract:G.attract,over:G.over,x:G.P.x,z:G.P.z,ammo:G.P.ammo,law:Object.keys(G.L)}},get P(){return G.P},tune};
