// Puts the current state on screen. Changes nothing the game plays by.
import * as T from 'three';
import {sin, abs, min, max, PI, hypot, atan2, rnd} from './util.js';
import {G} from './state.js';
import {ren, scene, cam, GL, BL, clouds, hand, V, I, rings, handA} from './world.js';
import {KIND} from './enemies.js';
import {hero, cape, legL, legR, gun, sword, blade, arc} from './hero.js';

const white=new T.Color(1,1,1),hot=new T.Color(3,3,3),warn=new T.Color(2.1,1.1,.7),cs=new T.Color(GL),cg=new T.Color(BL),ce=new T.Color(0xff6a4d);
const camP=new T.Vector3(0,14,22),look=new T.Vector3();
export function draw(dt){
  hero.position.set(G.P.x,G.P.y,G.P.z);hero.rotation.y=G.P.a;hero.visible=!G.over&&!(G.P.inv>0&&G.P.dash<=0&&G.P.inv<.45&&(G.time*24|0)%2);
  const mv=min(1,hypot(G.P.vx,G.P.vz)/8);legL.rotation.x=sin(G.P.walk)*.9*mv;legR.rotation.x=-legL.rotation.x;cape.rotation.x=.12+mv*.55+(G.P.dash>0?.6:0)+sin(G.time*9)*.06;hero.rotation.x=0;
  gun.rotation.x=G.P.gT>.1?-min(.9,(G.P.gT-.1)*3.4):.5;blade.scale.setScalar(1);sword.scale.set(1,1,G.L.giant?2:1);
  if(G.P.sw>0){const p=1-G.P.sw/G.P.swT,e=1-(1-p)**3,sg=G.P.swN===1?-1:1,span=G.P.swN===2?2*PI:2.9,a=G.P.swN===2?e*span:sg*(1.45-e*span);sword.rotation.set(.05,a,0);
    arc.visible=true;const s=4.2*(G.P.swN===2?1.1:1)*(G.L.giant?1.9:1);arc.position.set(G.P.x,G.P.y+1.25,G.P.z);const back=G.P.swN===0?1:-1;arc.scale.set(s,-s*back,s);arc.material.opacity=min(1,G.P.sw/G.P.swT*2);
    arc.rotation.set(-PI/2,0,G.P.a+a-PI/2+1.9*back);
  }else{arc.visible=false;sword.rotation.set(.55,.5,0)}
  for(const e of G.foes){
    const k=e.k,w=e.st==='wind',p=w?1-e.t/k.wind:0,bob=e.y===0&&e.v?abs(sin(G.time*9+e.id*9))*.16:0,col=e.flash>0?hot:w&&(G.time*(e.kind==='censer'?22:12)|0)%2?warn:white,sq=w&&e.kind==='censer'?1+p*.45:1;
    const roll=e.y===0&&e.v?sin(G.time*9+e.id*9)*.08:0;
    k.b.put(e.x,e.y+bob,e.z,e.lean,e.a,roll,sq,sq,sq,col);
    const ax=w?-p*1.5:e.sw>0?.9:e.kind==='arbalest'?0:-.35;k.a.put(e.x,e.y+bob+k.armY*(e.lean?1:1),e.z,(e.kind==='arbalest'?(w?-.1*p:0):ax)+e.lean,e.a,roll,1,1,1,col);
  }
  for(const s of G.sparks){const z=s.s*min(1,s.t*4);I.spark.put(s.x,s.y,s.z,s.t*9,s.t*7,0,z,z,z,s.col)}
  for(const s of G.junk){const z=s.s*min(1,s.t*3);I.junk.put(s.x,s.y,s.z,s.r,s.r*.7,0,z,z*.6,z*1.3,s.col)}
  for(const b of G.bolts){const a=atan2(b.vx,b.vz);b.wave?I.bolt.put(b.x,b.y,b.z,0,a,0,G.L.giant?2.6:1.7,.12,.4,cg):I.bolt.put(b.x,b.y,b.z,0,a,0,.24,.24,.8,b.good?cg:cs)}
  for(const m of G.embers){const z=min(1,m.t);I.ember.put(m.x,.9+sin(G.time*5+m.x)*.2,m.z,0,G.time*3,0,z,z*1.4,z,ce)}
  for(const b of G.beams){const dx=b.x2-b.x,dy=b.y2-b.y,dz=b.z2-b.z,l=hypot(dx,dy,dz)||1,w=b.w*b.t/b.t0;I.beam.put((b.x+b.x2)/2,(b.y+b.y2)/2,(b.z+b.z2)/2,-Math.asin(dy/l),atan2(dx,dz),0,w,w,l,b.col)}
  for(const k in I)I[k].end();for(const k in KIND){KIND[k].b.end();KIND[k].a.end()}
  for(const m of rings)if(m.t>0){m.t-=dt;const p=1-max(0,m.t)/m.t0;m.scale.setScalar(max(.01,m.r*(1-(1-p)**2)));m.material.opacity=(1-p)*.9;m.visible=m.t>0}
  hand.rotation.y=-handA();clouds.forEach((c,i)=>c.position.x+=sin(G.time*.1+i)*.004);
  const tall=cam.aspect<.8?1.4:1,f=1-Math.exp(-6*dt);
  look.lerp(V.set(G.P.x*.92,0,G.P.z*.92-(cam.aspect<.8?-1.5:0)),f);camP.set(look.x,15*tall,look.z+11.5*tall);
  const s=G.shake*G.shake*.7;cam.position.set(camP.x+rnd(-s,s),camP.y+rnd(-s,s),camP.z+rnd(-s,s));cam.lookAt(look.x,0,look.z-1);
  ren.render(scene,cam);
}
