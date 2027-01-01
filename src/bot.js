// The bot: used for the title screen, "Watch a bot play" and automated tests.
import {sin, cos, abs, PI, hypot, atan2, angd} from './util.js';
import {G} from './state.js';
import {handsNow} from './world.js';
import {near} from './combat.js';
import {inp} from './input.js';

export function bot(){
  inp.aim=null;inp.s=inp.g=inp.d=inp.j=false;const e=near(60),r=hypot(G.P.x,G.P.z);inp.mag=0;
  if(e){const dx=e.x-G.P.x,dz=e.z-G.P.z,d=hypot(dx,dz)-e.k.r;inp.dir=atan2(dx,dz);inp.mag=d>2?1:0;
    inp.s=d<4.2;inp.g=(G.P.ammo>2||G.L.endless)&&d<9&&d>1.5;
    if((e.kind==='censer'||e.k.boss)&&e.st==='wind'){inp.dir+=PI;inp.mag=1;inp.d=d<4}}
  if(G.P.hp<60&&G.embers.length){const m=G.embers.reduce((a,b)=>hypot(a.x-G.P.x,a.z-G.P.z)<hypot(b.x-G.P.x,b.z-G.P.z)?a:b);inp.dir=atan2(m.x-G.P.x,m.z-G.P.z);inp.mag=1}
  if(r>19){inp.dir=atan2(-G.P.x,-G.P.z);inp.mag=1}
  // out from under falling ice, erupting fire, and away from the hands
  for(const b of [...G.ice,...G.fires]){const dx=G.P.x-b.x,dz=G.P.z-b.z,d=hypot(dx,dz);if(d<b.r+.7&&b.t<.8){inp.dir=d>.1?atan2(dx,dz):inp.dir;if(hypot(G.P.x,G.P.z)>18)inp.dir=atan2(-G.P.x,-G.P.z);inp.mag=1;if(b.t<.3&&d<b.r)inp.d=true}}
  for(const h of handsNow()){const g=angd(atan2(G.P.x,-G.P.z),h.a)*h.dir;if(g>0&&g*r<2.8&&r>2&&r<h.reach+1){inp.dir=atan2(-cos(h.a)*h.dir,-sin(h.a)*h.dir);inp.mag=1;if(g*r<2.0)inp.j=true;if(g*r<1.4&&G.P.y<.8)inp.d=true}}
  // get out of a charge's way, and dash through shockwaves
  for(const c of G.foes)if(c.atk==='charge'&&(c.st==='wind'||c.st==='charge')){const dx=G.P.x-c.x,dz=G.P.z-c.z,d=hypot(dx,dz),off=angd(atan2(dx,dz),c.a);
    if(d<13&&abs(off)<.35){inp.dir=c.a+(off<0?-1:1)*PI/2;inp.mag=1;if(c.st==='charge'&&d<7)inp.d=true}}
  for(const w of G.waves){const d=hypot(G.P.x-w.x,G.P.z-w.z);if(d>w.r&&d-w.r<1.5){inp.dir=atan2(w.x-G.P.x,w.z-G.P.z);inp.mag=1;inp.d=true}}
}
