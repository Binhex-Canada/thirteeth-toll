// The bot: used for the title screen, "Watch a bot play" and automated tests.
import {sin, cos, PI, hypot, atan2, angd} from './util.js';
import {G} from './state.js';
import {handA} from './world.js';
import {near} from './combat.js';
import {inp} from './input.js';

export function bot(){
  inp.aim=null;inp.s=inp.g=inp.d=false;const e=near(60),r=hypot(G.P.x,G.P.z);inp.mag=0;
  if(e){const dx=e.x-G.P.x,dz=e.z-G.P.z,d=hypot(dx,dz)-e.k.r;inp.dir=atan2(dx,dz);inp.mag=d>2?1:0;
    inp.s=d<4.2;inp.g=(G.P.ammo>2||G.L.endless)&&d<9&&d>1.5;
    if((e.kind==='censer'||e.kind==='abbot')&&e.st==='wind'){inp.dir+=PI;inp.mag=1;inp.d=d<4}}
  if(G.P.hp<60&&G.embers.length){const m=G.embers.reduce((a,b)=>hypot(a.x-G.P.x,a.z-G.P.z)<hypot(b.x-G.P.x,b.z-G.P.z)?a:b);inp.dir=atan2(m.x-G.P.x,m.z-G.P.z);inp.mag=1}
  if(r>19){inp.dir=atan2(-G.P.x,-G.P.z);inp.mag=1}
  const g=angd(atan2(G.P.x,-G.P.z),handA());if(g>0&&g*r<2.6&&r>2){inp.dir=atan2(cos(handA()),sin(handA()))+PI;inp.dir=atan2(-cos(handA()),-sin(handA()));inp.mag=1;inp.d=g*r<1.7}
}
