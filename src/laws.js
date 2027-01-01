// The laws, the bell that changes them, and the fall from one clock to the next: thirteen tolls to a clock.
import {$, sin, cos, max, PI, random, rnd} from './util.js';
import {TOLL, G} from './state.js';
import {CLOCKS} from './clocks.js';
import {BL, IV, BR, RD, mark, ring, dress, scrap, spark, kick} from './world.js';
import {spawn} from './enemies.js';
import {halo, calmDown, blast, dust} from './effects.js';
import {snd} from './audio.js';
import {finish, reached} from './ui.js';
import {stepHero} from './hero.js';
import {FROST} from './ice.js';
import {track} from './telemetry.js';

const LAWS={giant:['Giant steel','Your sword is twice as long'],moon:['Moon weight','Whatever you launch floats'],powder:['Powder hour','Everything you kill explodes'],endless:['Endless shot','Your gun never runs dry'],
  chain:['Chained lightning','Gunshots leap between enemies'],civil:['Civil war','They have turned on each other'],slow:['Cold oil','They slow down, but more arrive'],wave:['Flying edge','Every swing throws a blade'],
  hail:['Hailstorm','Far more ice falls'],freeze:['Deep freeze','Your sword freezes them. Hit them again for double'],quick:['Quick hands','The clock hands turn twice as fast'],
  inferno:['Inferno','Far more fire erupts'],scorch:['Scorched edge','Your flame sword burns twice as fast'],wildfire:['Wildfire','Burning enemies explode into flame']};
const shuffle=a=>{for(let i=a.length;i;){const j=random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const more=()=>G.clock<CLOCKS.length-1;

export function reset(){
  G.P={x:0,z:8,y:0,vx:0,vz:0,vy:0,kx:0,kz:0,a:PI,hp:100,ammo:3,sw:0,swT:0,swN:0,gT:0,dT:0,dash:0,inv:1,chainT:0,walk:0,hitSet:null,falling:false};
  G.sparks=[];G.junk=[];G.score=G.kills=G.combo=G.comboT=0;G.lastHow='';G.stop=0;G.shake=0;G.won=G.over=false;calmDown();
  arrive();nextToll();
}
/* An empty clock, before its first toll */
function arrive(){
  G.shift=0;G.foes=[];G.bolts=[];G.embers=[];G.beams=[];G.booms=[];G.waves=[];G.ice=[];G.fires=[];G.dashFires=[];G.spawnT=.3;G.iceT=3;G.fireT=2.4;G.toll=0;G.tt=0;G.L={};
  const k=CLOCKS[G.clock].laws;G.order=[...shuffle([...k]),...shuffle([...k])].slice(0,12);dress();
}
export function nextToll(){
  G.toll++;G.tt=TOLL;G.L={};
  if(G.toll===14&&G.attract){reset();return}
  if(G.toll===14){if(more())breakClock();else{G.won=true;finish()}return}
  const all=G.toll%13===0,ids=all?CLOCKS[G.clock].laws:[G.order[(G.toll-1)%12]];
  ids.forEach(k=>G.L[k]=true);
  const [n,d]=all?['Every law at once',more()?'Outlive this and the clock breaks':'Outlive this and the bell is yours']:LAWS[ids[0]];
  $('ln').textContent=n;$('lt').textContent=d;banner(n,'Toll '+G.toll+' of 13. '+d+'.');
  snd.bell();ring(0,0,26,BL,.9);halo(20.5,52,BL);
  if([4,7,10,13].includes(G.toll))spawn(CLOCKS[G.clock].boss);
  const a=G.toll/13*2*PI;mark.position.set(sin(a)*20.15,.03,-cos(a)*20.15);
}
function banner(h,p){if(G.attract)return;const b=$('ban');b.children[0].textContent=h;b.children[1].textContent=p;b.classList.remove('go');void b.offsetWidth;b.classList.add('go')}

/* ---------- from one clock to the next ---------- */
/* Seconds after the clock breaks: you fall, everything goes white, you land on the next, and the bell rings */
export const FALL=.55, SWAP=1.7, READY=4.6;
function breakClock(){
  if(!G.botOn)track(`/event/clear-clock-${G.clock}`,`Cleared Clock ${G.clock}`);
  G.shift=1e-6;G.tt=0;G.toll=13;G.L={};$('ln').textContent=$('lt').textContent='';
  for(const e of G.foes)scrap(e.x,e.y+.8,e.z,4,[IV,BR,RD],.5);G.foes=[];G.bolts=[];G.booms=[];G.waves=[];G.embers=[];G.beams=[];G.ice=[];G.fires=[];G.dashFires=[];
  G.P.kx=G.P.kz=G.P.sw=G.P.dash=0;G.P.inv=9;
  banner('The clock breaks','');snd.bell();snd.boom();blast(0,0,7);halo(12,40,BL);kick(1,.12);
}
export function stepShift(dt){
  const was=G.shift,P=G.P;G.shift+=dt;const now=G.shift,past=t=>was<t&&now>=t;
  if(now<SWAP){if(now>FALL){P.falling=true;P.y-=(now-FALL)*34*dt}else if(random()<dt*14)scrap(rnd(-14,14),0,rnd(-14,14),2,[0x633a54,BR],.6);kick(dt*2);return}
  if(past(SWAP)){
    G.clock++;arrive();G.shift=now;calmDown();G.junk=[];G.sparks=[];
    Object.assign(P,{x:0,z:8,y:20,vx:0,vz:0,vy:0,kx:0,kz:0,a:PI,hp:100,inv:9,falling:false});
    reached();const c=CLOCKS[G.clock];$('ln').textContent=c.name;banner(c.name,c.tip+'.');
  }
  const up=P.y>0;stepHero(dt);
  if(up&&P.y<=0){ring(P.x,P.z,5,0xd8f6ff,.4);scrap(P.x,0,P.z,8,FROST,.35);spark(P.x,.4,P.z,14,BL,9);dust(P.x,P.z,9,1.5);kick(.5);snd.shatter()}
  if(now>=READY){G.shift=0;P.inv=1;nextToll()}
}
/* How white the screen is */
export const whiteness=()=>G.shift<=0?0:G.shift<SWAP?max(0,1-(SWAP-G.shift)/.5):max(0,1-(G.shift-SWAP)/.6);
