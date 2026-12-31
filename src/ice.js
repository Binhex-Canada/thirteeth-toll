// Blocks of ice that fall on the frozen clock and shatter. A red mark shows where each will land.
import {sin, cos, max, PI, hypot, random, rnd} from './util.js';
import {R, spark, scrap, ring, kick} from './world.js';
import {G} from './state.js';
import {CLOCKS} from './clocks.js';
import {dust, motes} from './effects.js';
import {snd} from './audio.js';
import {hit, harm} from './combat.js';

export const FROST=[0xbfe4ff,0x9ccdf0,0xe6f7ff], HIGH=26;
/* One block, landing at x, z in `t` seconds. It hits everything within `r` */
export function drop(x,z,t=1.25,size=rnd(.85,1.25)){
  const d=hypot(x,z),k=d>R-1.5?(R-1.5)/d:1;G.ice.push({x:x*k,z:z*k,t,t0:t,size,r:1.75*size,turn:rnd(0,6)});
}
function land(b){
  const {x,z,r}=b;ring(x,z,r*1.25,0xd8f6ff,.3);scrap(x,.5,z,9,FROST,.5*b.size);spark(x,.6,z,8,0xd8f6ff,9,.16);dust(x,z,4,1.2);motes(x,.5,z,5,0xbfe8ff,3,.6,4,.3);
  snd.shatter();kick(max(0,.2-hypot(x-G.P.x,z-G.P.z)*.015));
  for(const e of G.foes){const dx=e.x-x,dz=e.z-z,d=hypot(dx,dz)||1;if(!e.dead&&d<r+e.k.r*.6&&e.y<3)hit(e,2,dx/d*11,dz/d*11,7,'ice')}
  const dx=G.P.x-x,dz=G.P.z-z,d=hypot(dx,dz)||1;if(d<r&&G.P.y<2)harm(11,dx/d*13,dz/d*13);
}
export function stepIce(dt,slow){
  if(CLOCKS[G.clock].ice&&!G.over&&(G.iceT-=dt*slow)<=0){
    G.iceT=max(.5,1.7-G.toll*.075)*(G.L.hail?.4:1)*rnd(.7,1.3);
    if(random()<.5)drop(G.P.x+G.P.vx*rnd(0,1)+rnd(-2.5,2.5),G.P.z+G.P.vz*rnd(0,1)+rnd(-2.5,2.5));     // somewhere you're heading
    else{const a=rnd(0,2*PI),r=Math.sqrt(random())*(R-2);drop(sin(a)*r,cos(a)*r)}
  }
  for(const b of G.ice)if((b.t-=dt*slow)<=0)land(b);
  if(G.ice.length)G.ice=G.ice.filter(b=>b.t>0);
}
