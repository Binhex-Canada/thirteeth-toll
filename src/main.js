// The main loop: one step of the game, one frame, and the test switches.
import {max, clamp} from './util.js';
import {G} from './state.js';
import {coarser, stepEffects} from './world.js';
import {stepFoes} from './enemies.js';
import {stepHero} from './hero.js';
import {reset, nextToll} from './laws.js';
import {stepShots} from './combat.js';
import {draw} from './draw.js';
import {hud, start} from './ui.js';

function step(dt){
  G.time+=dt;if(G.stop>0){G.stop-=dt;dt*=.06}
  G.tt-=dt;if(G.tt<=0&&!G.over)nextToll();if(!G.running)return;
  if(!G.over)stepHero(dt);
  const g=G.L.moon?8:32,slow=G.L.slow?.5:1;
  stepFoes(dt,g,slow);stepShots(dt,slow);stepEffects(dt,g);
  G.comboT-=dt;if(G.comboT<=0)G.combo=0;G.shake=max(0,G.shake-dt*2.4);
}

reset();
let prev=performance.now(),slowF=0,auto=true;
function frame(n){
  if(auto)requestAnimationFrame(frame);const raw=(n-prev)/1000,dt=clamp(raw,0,.034);prev=n;
  if(raw>.026&&raw<.2)slowF++;else slowF=max(0,slowF-1);if(slowF>90){slowF=0;coarser()}
  if(!G.paused)step(dt);draw(G.paused?0:dt);hud();
}
requestAnimationFrame(frame);
/* Test switches: freeze the loop, step it by hand, let the bot take the seat */
window.game={freeze(){auto=false},step(s,dt=1/60){for(let t=0;t<s;t+=dt)if(!G.paused)step(dt)},draw(){draw(1/60);hud()},start,bot(b){G.botOn=b},toll(n){G.toll=n-1;nextToll()},get s(){return{toll:G.toll,score:G.score,kills:G.kills,hp:G.P.hp|0,foes:G.foes.length,attract:G.attract,over:G.over,x:G.P.x,z:G.P.z,ammo:G.P.ammo,law:Object.keys(G.L)}},get P(){return G.P}};
