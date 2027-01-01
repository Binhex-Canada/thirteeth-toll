// The HUD, the menus and their buttons, and starting, pausing and finishing a run.
import {$, max, clamp} from './util.js';
import {G} from './state.js';
import {audio, toggleMute} from './audio.js';
import {reset} from './laws.js';
import {CLOCKS} from './clocks.js';
import {mult} from './combat.js';
import {track} from './telemetry.js';

const pips=$('pips');pips.innerHTML='<i></i>'.repeat(6);let hudKey='';
export function hud(){
  const k=[G.P.hp|0,G.P.ammo,G.score,mult(),G.L.endless].join();$('hurt').style.opacity=max(0,$('hurt').style.opacity-.05);if(k===hudKey)return;hudKey=k;
  $('hp').style.transform=`scaleX(${clamp(G.P.hp/100,0,1)})`;[...pips.children].forEach((p,i)=>p.className=i<G.P.ammo||G.L.endless?'on':'');$('sc').textContent=G.score.toLocaleString('en');$('mu').textContent=mult()>1?'×'+mult():'';
}

/* ---------- menus ---------- */
let best=0;try{const v=Number(localStorage.getItem('toll-best'));if(Number.isFinite(v)&&v>=0)best=Math.floor(v)}catch{}
/* The furthest clock you've reached, so you can start from it */
let far=1;try{const v=Number(localStorage.getItem('toll-clock'));if(Number.isFinite(v))far=clamp(Math.floor(v),1,CLOCKS.length-1)}catch{}
export function reached(){if(G.botOn||G.clock<=far)return;far=G.clock;try{localStorage.setItem('toll-clock',far)}catch{}}
let next=1;     // the clock the big button starts
function choices(){const other=next<far?next+1:1;$('alt').hidden=far<2;$('alt').textContent='Start on '+CLOCKS[other].name;$('alt').onclick=()=>start(false,other)}
export function start(b,clock=1){G.clock=clock;G.attract=false;G.botOn=b;audio();$('menu').hidden=true;$('hud').hidden=false;G.paused=false;reset();document.activeElement?.blur();if(!b)track(`/event/start-clock-${clock}`,`Start Clock ${clock}`)}
function menu(t,p,go){$('mt').textContent=t;$('mp').textContent=p;$('how').hidden=true;$('go').textContent=go;choices();if(G.paused)$('alt').hidden=true;$('menu').hidden=false;$('hud').hidden=true}
export function finish(){
  if(!G.botOn&&G.score>best){best=G.score;try{localStorage.setItem('toll-best',best)}catch{}}
  if(!G.botOn)track(G.won?'/event/win':`/event/end-c${G.clock}-t${G.toll}`,G.won?'Won':`Ended Clock ${G.clock} Toll ${G.toll}`);
  const who=G.botOn?'The bot':'You',s=`${who} scored ${G.score.toLocaleString('en')} and broke ${G.kills} machines. Best: ${best.toLocaleString('en')}.`;
  next=G.won?1:G.clock;
  menu(G.won?'The bell is yours':`Silenced at toll ${G.toll} of ${CLOCKS[G.clock].name}`,s,G.won?'Ring it again':'Try again');G.attract=true;G.botOn=true;reset();
}
export function pause(){if(G.attract||G.over)return;if(G.paused){$('menu').hidden=true;$('hud').hidden=false;G.paused=false;return}G.paused=true;menu('Paused',`${CLOCKS[G.clock].name}, toll ${G.toll} of 13. Score `+G.score.toLocaleString('en')+'.','Keep fighting')}
$('go').onclick=()=>G.paused?pause():start(false,next);$('bot').onclick=()=>start(true,next);choices();$('bP').onclick=pause;
$('bM').onclick=()=>{$('bM').textContent=toggleMute()?'Unmute':'Mute'};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!G.paused&&!G.attract)pause()});

/* About: the version and maker come from package.json */
$('abv').textContent='Version '+__VERSION__;$('abm').textContent='Made by '+__MAKER__;
const outClose=d=>{d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}};
$('ab').onclick=()=>$('about').showModal();$('abx').onclick=()=>$('about').close();outClose($('about'));
$('abl').onclick=()=>{$('about').close();$('lic').showModal()};$('licx').onclick=()=>$('lic').close();outClose($('lic'));
