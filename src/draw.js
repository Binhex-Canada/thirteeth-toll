// Puts the current state on screen. Changes nothing the game plays by.
import * as T from 'three';
import {$, sin, cos, abs, min, max, PI, hypot, atan2, rnd} from './util.js';
import {G} from './state.js';
import {CLOCKS} from './clocks.js';
import {present, cam, GL, BL, clouds, V, I, rings, turnHands, crumble} from './world.js';
import {SWAP, whiteness} from './laws.js';
import {HIGH} from './ice.js';
import {KIND} from './enemies.js';
import {motes, often, stepParticles} from './effects.js';
import {hero, cape, legL, legR, gun, sword, blade, arc} from './hero.js';

let veil=0;const white=new T.Color(1,1,1),hot=new T.Color(3,3,3),warn=new T.Color(2.1,1.1,.7),cs=new T.Color(GL).multiplyScalar(1.7),cg=new T.Color(BL).multiplyScalar(1.6),ce=new T.Color(0xff6a4d).multiplyScalar(2);
const camP=new T.Vector3(0,14,22),look=new T.Vector3();
const tint=new T.Color(),cw=new T.Color(0xff9a3c).multiplyScalar(1.5),danger=new T.Color(0xff3a22).multiplyScalar(1.3),frost=new T.Color(1.1,2.1,3),blaze=new T.Color(1.85,.95,.45),fireDisc=new T.Color(0xff6a1a).multiplyScalar(1.6),bladeIce=new T.Color(BL).multiplyScalar(1.35),bladeFire=new T.Color(0xff7a22).multiplyScalar(1.9),arcIce=new T.Color(0xffffff),arcFire=new T.Color(0xff9a3c).multiplyScalar(1.3);
/* Shows on the floor where an attack will land, filling up as it gets close */
function warning(e,p){
  const s=sin(e.a),c=cos(e.a),disc=(x,z,r)=>{I.disc.put(x,.045,z,0,0,0,r*p,1,r*p,danger);I.rim.put(x,.05,z,0,0,0,r,1,r,danger)};
  if(e.atk==='slam')disc(e.x+s*3,e.z+c*3,4.6);
  else if(e.atk==='leap')disc(e.tx,e.tz,2.1);
  else if(e.atk==='burst')disc(e.x,e.z,3.7);
  else if(e.atk==='toll')I.rim.put(e.x,.05,e.z,0,0,0,3-2*p,1,3-2*p,cw);
  else if(e.atk==='charge')for(const [w,l] of[[1.9,12],[1.9,12*p]])I.lane.put(e.x+s*(l/2+.6),l===12?.04:.045,e.z+c*(l/2+.6),0,e.a,0,w,1,l,danger);
  else if(e.atk==='shot'||e.atk==='fan')for(const o of e.atk==='fan'?[-.3,0,.3]:[0])I.lane.put(e.x+sin(e.a+o)*5.6,.04,e.z+cos(e.a+o)*5.6,0,e.a+o,0,.14+.1*p,1,8,danger);
}
export function draw(dt){
  hero.position.set(G.P.x,G.P.y,G.P.z);hero.rotation.y=G.P.a;hero.visible=!G.over&&!(G.P.inv>0&&G.P.dash<=0&&G.P.inv<.45&&(G.time*24|0)%2);
  const mv=min(1,hypot(G.P.vx,G.P.vz)/8);legL.rotation.x=sin(G.P.walk)*.9*mv;legR.rotation.x=-legL.rotation.x;cape.rotation.x=.12+mv*.55+(G.P.dash>0?.6:0)+sin(G.time*9)*.06;hero.rotation.x=0;
  gun.rotation.x=G.P.gT>.1?-min(.9,(G.P.gT-.1)*3.4):.5;blade.scale.setScalar(1);sword.scale.set(1,1,G.L.giant?2:1);
  const flaming=!!CLOCKS[G.clock].flameSword;blade.material.color.copy(flaming?bladeFire:bladeIce);arc.material.color.copy(flaming?arcFire:arcIce);
  if(flaming&&often(14,dt))motes(G.P.x+sin(G.P.a)*1.6,G.P.y+1.4,G.P.z+cos(G.P.a)*1.6,1,0xff7a22,1.8,.4,.6,.28);
  if(G.P.sw>0){const p=1-G.P.sw/G.P.swT,e=1-(1-p)**3,sg=G.P.swN===1?-1:1,span=G.P.swN===2?2*PI:2.9,a=G.P.swN===2?e*span:sg*(1.45-e*span);sword.rotation.set(.05,a,0);
    if(flaming&&often(45,dt))motes(G.P.x+sin(G.P.a+a)*2.6,G.P.y+1.3,G.P.z+cos(G.P.a+a)*2.6,1,0xffa838,2.2,.4,1.2,.36);
    arc.visible=true;const s=4.2*(G.P.swN===2?1.1:1)*(G.L.giant?1.9:1);arc.position.set(G.P.x,G.P.y+1.25,G.P.z);const back=G.P.swN===0?1:-1;arc.scale.set(s,-s*back,s);arc.material.opacity=min(1,G.P.sw/G.P.swT*2);
    arc.rotation.set(-PI/2,0,G.P.a+a-PI/2+1.9*back);
  }else{arc.visible=false;sword.rotation.set(.55,.5,0)}
  for(const e of G.foes){
    const k=e.k,m=e.gilt||e.k.boss?k.star:k.pool,w=e.st==='wind',p=w?1-e.t/e.t0:0,go=e.y===0&&e.v,step=e.walk,bob=go?abs(sin(step))*.12:0,z=e.size,rush=e.st==='charge',daze=e.st==='daze';
    const col=e.flash>0?hot:e.st==='ice'?frost:e.burn>0?tint.copy(e.paint).multiply(blaze):w&&(G.time*(e.atk==='burst'?22:12)|0)%2?tint.copy(e.paint).multiply(warn):e.paint,sq=z*(w&&e.atk==='burst'?1+p*.45:1),sy=sq*(w&&e.atk==='leap'?1-p*.25:1);
    const roll=(go?sin(step)*.06:0)+(daze?sin(G.time*11)*.12:0),tip=e.lean+(rush?.32:go?.05:0)+(w&&e.atk==='charge'?-.16*p:0)+(daze?.14:0),y=e.y+bob;
    m.b.put(e.x,y,e.z,tip,e.a,roll,sq,sy,sq,col);
    let ax=-.35;
    if(e.kind==='arbalest')ax=w?-.1*p:0;else if(e.kind==='lancer')ax=w||rush?0:-.9;else if(e.st==='leap')ax=-2;else if(w)ax=-p*(e.atk==='toll'?1.9:1.5);else if(e.sw>0)ax=.9;
    m.a.put(e.x,y+k.armY*sy,e.z,ax+tip,e.a+(w&&e.atk==='volley'?sin(G.time*30)*.1:0),roll,z,z,z,col);
    if(m.l){const [out,up]=k.hip,s=sin(e.a),c=cos(e.a);for(const h of[-1,1])m.l.put(e.x+c*out*z*h,e.y+up*sy,e.z-s*out*z*h,e.lean+(go?sin(step+(h>0?PI:0))*.75:e.y>0?.5*h:0),e.a,0,z,z,z,col)}
    if(m.p&&e.shield>0){const f=(w?.95+p*-.25:e.sw>0?1.7:.95)*z,s=.8+.2*min(1,e.shield/k.shield);m.p.put(e.x+sin(e.a)*f-cos(e.a)*.25,y+1.25*z,e.z+cos(e.a)*f+sin(e.a)*.25,tip+(4-e.shield)*.05,e.a,roll,z*s,z,z,col)}
    if(w&&!G.over)warning(e,p);
    if(e.gilt&&often(5,dt))motes(e.x,e.y+1.4,e.z,1,GL,1.2,.9,.3,.3);
    if(e.burn>0&&often(8,dt))motes(e.x,e.y+1.1,e.z,1,0xff7a22,2.4,.5,.6,.3);
  }
  for(const b of G.ice){const p=1-b.t/b.t0,y=HIGH*(1-p*p)+b.size;I.disc.put(b.x,.045,b.z,0,0,0,b.r*p,1,b.r*p,danger);I.rim.put(b.x,.05,b.z,0,0,0,b.r,1,b.r,danger);
    if(hypot(b.x-cam.position.x,y-cam.position.y,b.z-cam.position.z)>5)I.ice.put(b.x,y,b.z,p*1.5+b.turn,b.turn,p,b.size,b.size,b.size,white)}     // but not right in front of the camera
  for(const b of G.fires){const p=1-b.t/b.t0;I.disc.put(b.x,.045,b.z,0,0,0,b.r*p,1,b.r*p,fireDisc);I.rim.put(b.x,.05,b.z,0,0,0,b.r,1,b.r,cw);
    if(often(10+18*p,dt))motes(b.x+rnd(-b.r*.5,b.r*.5),.2,b.z+rnd(-b.r*.5,b.r*.5),1,0xff8a22,2+3*p,.3,.5,.26)}
  for(const w of G.waves){const f=min(1,(w.far-w.r)/3);I.wave.put(w.x,.35*f,w.z,0,0,0,w.r,.8*f+.05,w.r,cw);I.rim.put(w.x,.07,w.z,0,0,0,w.r,1,w.r,cw)}
  for(const s of G.sparks){const z=s.s*min(1,s.t*4);I.spark.put(s.x,s.y,s.z,s.t*9,s.t*7,0,z,z,z,s.col)}
  for(const s of G.junk){const z=s.s*min(1,s.t*3);I.junk.put(s.x,s.y,s.z,s.r,s.r*.7,0,z,z*.6,z*1.3,s.col)}
  for(const b of G.bolts){const a=atan2(b.vx,b.vz);b.wave?I.bolt.put(b.x,b.y,b.z,0,a,0,G.L.giant?2.6:1.7,.12,.4,cg):I.bolt.put(b.x,b.y,b.z,0,a,0,.24,.24,.8,b.good?cg:cs)}
  for(const m of G.embers){if(often(4,dt))motes(m.x,1,m.z,1,0xff7a4a,1.8,.2,.3,.28);const z=min(1,m.t);I.ember.put(m.x,.9+sin(G.time*5+m.x)*.2,m.z,0,G.time*3,0,z,z*1.4,z,ce)}
  for(const b of G.beams){const dx=b.x2-b.x,dy=b.y2-b.y,dz=b.z2-b.z,l=hypot(dx,dy,dz)||1,w=b.w*b.t/b.t0;I.beam.put((b.x+b.x2)/2,(b.y+b.y2)/2,(b.z+b.z2)/2,-Math.asin(dy/l),atan2(dx,dz),0,w,w,l,b.col)}
  for(const k in I)I[k].end();for(const k in KIND)for(const set of new Set([KIND[k].pool,KIND[k].star]))for(const p in set)set[p].end();
  for(const m of rings)if(m.t>0){m.t-=dt;const p=1-max(0,m.t)/m.t0;m.scale.setScalar(max(.01,m.r*(1-(1-p)**2)));m.material.opacity=(1-p)*.9;m.visible=m.t>0}
  turnHands();crumble(G.shift<SWAP?G.shift:0);const pale=whiteness();if(pale!==veil)$('veil').style.opacity=veil=pale;clouds.forEach((c,i)=>c.position.x+=sin(G.time*.1+i)*.004);
  const tall=cam.aspect<.8?1.4:1,f=1-Math.exp(-9*dt);
  look.lerp(V.set(G.P.x*.92,0,G.P.z*.92-(cam.aspect<.8?-1.5:0)),f);camP.set(look.x,15*tall,look.z+11.5*tall);
  const s=G.shake*G.shake*.7;cam.position.set(camP.x+rnd(-s,s),camP.y+rnd(-s,s),camP.z+rnd(-s,s));cam.lookAt(look.x,0,look.z-1);
  stepParticles(dt);present();
}
