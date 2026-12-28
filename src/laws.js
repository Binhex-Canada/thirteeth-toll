// The laws, and the bell that changes them: thirteen tolls make a run.
import {$, sin, cos, PI, random} from './util.js';
import {TOLL, G} from './state.js';
import {BL, mark, ring} from './world.js';
import {spawn} from './enemies.js';
import {snd} from './audio.js';
import {finish} from './ui.js';

const LAWS={giant:['Giant steel','Your sword is twice as long'],moon:['Moon weight','Whatever you launch floats'],powder:['Powder hour','Everything you kill explodes'],endless:['Endless shot','Your gun never runs dry'],
  chain:['Chained lightning','Gunshots leap between enemies'],civil:['Civil war','They have turned on each other'],slow:['Cold oil','They slow down, but more arrive'],wave:['Flying edge','Every swing throws a blade']};
const shuffle=a=>{for(let i=a.length;i;){const j=random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};

export function reset(){
  G.P={x:0,z:8,y:0,vx:0,vz:0,vy:0,kx:0,kz:0,a:PI,hp:100,ammo:3,sw:0,swT:0,swN:0,gT:0,dT:0,dash:0,inv:1,chainT:0,walk:0,hitSet:null,falling:false};
  G.foes=[];G.bolts=[];G.embers=[];G.sparks=[];G.junk=[];G.beams=[];G.booms=[];G.score=G.kills=G.combo=G.comboT=0;G.lastHow='';G.spawnT=.3;G.stop=0;G.shake=0;G.won=G.over=false;G.toll=0;G.tt=0;
  const k=Object.keys(LAWS);G.order=[...shuffle([...k]),...shuffle([...k]).slice(0,4)];nextToll();
}
export function nextToll(){
  G.toll++;G.tt=TOLL;G.L={};
  if(G.toll===14&&G.attract){reset();return}
  if(G.toll===14){G.won=true;finish();return}
  const all=G.toll%13===0,ids=all?Object.keys(LAWS):[G.order[(G.toll-1)%12]];
  ids.forEach(k=>G.L[k]=true);
  const [n,d]=all?['Every law at once','Outlive this and the bell is yours']:LAWS[ids[0]];
  $('ln').textContent=n;$('lt').textContent=d;
  if(!G.attract){const b=$('ban');b.children[0].textContent=n;b.children[1].textContent='Toll '+G.toll+' of 13. '+d+'.';b.classList.remove('go');void b.offsetWidth;b.classList.add('go')}
  snd.bell();ring(0,0,26,BL,.9);
  if([4,7,10,13].includes(G.toll))spawn('abbot');
  const a=G.toll/13*2*PI;mark.position.set(sin(a)*20.15,.03,-cos(a)*20.15);
}
