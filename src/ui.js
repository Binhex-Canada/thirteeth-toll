// The HUD, the menus and their buttons, and starting, pausing and finishing a run.
import {$, max, clamp} from './util.js';
import {G} from './state.js';
import {audio, toggleMute} from './audio.js';
import {reset} from './laws.js';
import {mult} from './combat.js';

const pips=$('pips');pips.innerHTML='<i></i>'.repeat(6);let hudKey='';
export function hud(){
  const k=[G.P.hp|0,G.P.ammo,G.score,mult(),G.L.endless].join();$('hurt').style.opacity=max(0,$('hurt').style.opacity-.05);if(k===hudKey)return;hudKey=k;
  $('hp').style.transform=`scaleX(${clamp(G.P.hp/100,0,1)})`;[...pips.children].forEach((p,i)=>p.className=i<G.P.ammo||G.L.endless?'on':'');$('sc').textContent=G.score.toLocaleString('en');$('mu').textContent=mult()>1?'×'+mult():'';
}

/* ---------- menus ---------- */
let best=0;try{best=+localStorage.getItem('toll-best')||0}catch{}
export function start(b){G.attract=false;G.botOn=b;audio();$('menu').hidden=true;$('hud').hidden=false;G.paused=false;reset();document.activeElement?.blur()}
function menu(t,p,go){$('mt').textContent=t;$('mp').textContent=p;$('how').hidden=true;$('go').textContent=go;$('menu').hidden=false;$('hud').hidden=true}
export function finish(){
  if(!G.botOn&&G.score>best){best=G.score;try{localStorage.setItem('toll-best',best)}catch{}}
  const who=G.botOn?'The bot':'You',s=`${who} scored ${G.score.toLocaleString('en')} and broke ${G.kills} machines. Best: ${best.toLocaleString('en')}.`;
  menu(G.won?'The bell is yours':'Silenced at toll '+G.toll,s,G.won?'Ring it again':'Try again');G.attract=true;G.botOn=true;reset();
}
export function pause(){if(G.attract||G.over)return;if(G.paused){$('menu').hidden=true;$('hud').hidden=false;G.paused=false;return}G.paused=true;menu('Paused','Toll '+G.toll+' of 13. Score '+G.score.toLocaleString('en')+'.','Keep fighting')}
$('go').onclick=()=>G.paused?pause():start(false);$('bot').onclick=()=>start(true);$('bP').onclick=pause;
$('bM').onclick=()=>{$('bM').textContent=toggleMute()?'Unmute':'Mute'};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!G.paused&&!G.attract)pause()});
