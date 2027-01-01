// Erupting fire craters on the Fire Clock. A glowing red-orange mark warns where each will burst.
import {sin, cos, max, PI, hypot, random, rnd} from './util.js';
import {R, spark, scrap, ring, kick} from './world.js';
import {G} from './state.js';
import {CLOCKS} from './clocks.js';
import {blast, dust, motes} from './effects.js';
import {snd} from './audio.js';
import {hit, harm} from './combat.js';

export const EMBER=[0xff7a22,0xffc23a,0xc22a14];
/* One fire crater, erupting at x, z in `t` seconds. It burns everything within `r` */
export function erupt(x,z,t=1.05,size=rnd(.95,1.3)){
  const d=hypot(x,z),k=d>R-1.5?(R-1.5)/d:1;
  G.fires.push({x:x*k,z:z*k,t,t0:t,size,r:1.95*size});
}
function burst(b){
  const {x,z,r}=b;
  ring(x,z,r*1.3,0xff8a22,.35);blast(x,z,r*.85);scrap(x,.4,z,6,EMBER,.42*b.size);spark(x,.8,z,11,0xffb03a,11,.18);dust(x,z,4,1.2);motes(x,.8,z,9,0xff6a1a,5,.8,3,.36);
  snd.boom();kick(max(0,.22-hypot(x-G.P.x,z-G.P.z)*.014));
  for(const e of G.foes){
    const dx=e.x-x,dz=e.z-z,d=hypot(dx,dz)||1;
    if(!e.dead&&d<r+e.k.r*.6&&e.y<3){e.burn=max(e.burn||0,2.2);hit(e,2,dx/d*10,dz/d*10,7,'fire')}
  }
  const dx=G.P.x-x,dz=G.P.z-z,d=hypot(dx,dz)||1;
  if(d<r&&G.P.y<2)harm(13,dx/d*14,dz/d*14);
}
export function stepFire(dt,slow){
  if(CLOCKS[G.clock].fire&&!G.over&&(G.fireT-=dt*slow)<=0){
    G.fireT=max(.38,1.38-G.toll*.072)*(G.L.inferno?.42:1)*rnd(.7,1.25);
    if(random()<.62){
      const px=G.P.x+G.P.vx*rnd(0,.85),pz=G.P.z+G.P.vz*rnd(0,.85);
      erupt(px+rnd(-2.2,2.2),pz+rnd(-2.2,2.2));
      if(G.toll>=7&&random()<.28)erupt(px+rnd(-4.2,4.2),pz+rnd(-4.2,4.2),1.2,rnd(.85,1.1));
    }else{const a=rnd(0,2*PI),r=Math.sqrt(random())*(R-2);erupt(sin(a)*r,cos(a)*r)}
  }
  for(const b of G.fires)if((b.t-=dt*slow)<=0)burst(b);
  if(G.fires.length)G.fires=G.fires.filter(b=>b.t>0);
  if(G.dashFires.length){
    for(const f of G.dashFires){
      f.t-=dt;
      if(random()<dt*10)motes(f.x+rnd(-.3,.3),.18,f.z+rnd(-.3,.3),1,0xff7a22,1.6,.35,.4,.26);
      for(const e of G.foes)if(!e.dead&&e.y<2&&hypot(e.x-f.x,e.z-f.z)<1.25+e.k.r*.4){e.burn=max(e.burn||0,2.8);e.burnT=e.burnT??.8}
    }
    G.dashFires=G.dashFires.filter(f=>f.t>0);
  }
}
