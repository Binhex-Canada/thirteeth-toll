// The clockwork: what each kind is made of, how it arrives, and what it does.
import * as T from 'three';
import {sin, cos, abs, min, max, PI, hypot, atan2, random, rnd, clamp, angd} from './util.js';
import {G} from './state.js';
import {R, merge, box, cyl, cone, lam, BR, DK, IV, RD, GL, inst, scrap, ring, kick, handA, handHit} from './world.js';
import {snd} from './audio.js';
import {hit, kill, harm} from './combat.js';

/* Enemy models, all facing +z */
export const KIND={
  squire:{hp:2,sp:4.6,r:.75,pts:10,wind:.5,reach:2.5,dmg:8,geo:[
    [box(1,1,.7),IV,[0,1.25,0]],[box(1.06,.7,.2),RD,[0,.85,.3]],[cyl(.36,.42,.7,8),IV,[0,2.1,0]],[box(.6,.12,.2),GL,[0,2.12,.33]],[cone(.12,.7,4),RD,[0,2.75,-.05]],
    [new T.SphereGeometry(.36,6,4),BR,[-.65,1.65,0]],[new T.SphereGeometry(.36,6,4),BR,[.65,1.65,0]],[box(.34,.75,.4),DK,[-.28,.38,0]],[box(.34,.75,.4),DK,[.28,.38,0]],[cyl(.5,.5,.12,6),RD,[-.85,1.2,.3],[PI/2,0,0]]],
    arm:[[box(.2,.2,.9),DK,[.7,0,.4]],[box(.12,.34,2),0xffa24a,[.7,.05,1.7]],[box(.5,.16,.14),BR,[.7,0,.75]]],armY:1.4},
  arbalest:{hp:2,sp:3.6,r:.7,pts:15,wind:.75,reach:12,dmg:7,geo:[
    [cone(.8,1.9,7),0x7a2a4a,[0,.95,0]],[cyl(.3,.4,.6,7),IV,[0,2,0]],[cone(.5,.9,7),0x7a2a4a,[0,2.55,-.05],[-.2,0,0]],[box(.4,.14,.2),GL,[0,2.02,.3]],[cyl(.22,.22,.9,6),BR,[0,1.5,-.5]]],
    arm:[[box(.22,.22,1.6),DK,[.3,0,.7]],[box(1.8,.12,.2),BR,[.3,.05,1.3]],[box(.12,.12,1),GL,[.3,.18,.9]]],armY:1.45},
  censer:{hp:1,sp:7.4,r:.8,pts:15,wind:.55,reach:2.2,dmg:16,geo:[
    [new T.IcosahedronGeometry(.85,0),BR,[0,1,0]],[cyl(.95,.95,.22,9),RD,[0,1,0]],[box(.5,.5,.2),GL,[0,1.1,.75]],[cyl(.12,.12,.6,5),DK,[0,1.95,0]],[box(.22,.4,.3),DK,[-.4,.2,0]],[box(.22,.4,.3),DK,[.4,.2,0]]],
    arm:[[cone(.2,.6,5),GL,[0,1.25,0]]],armY:1},
  abbot:{hp:26,sp:2.7,r:2,pts:250,wind:.95,reach:5.2,dmg:18,geo:[
    [cyl(1.3,1.9,3.2,8),IV,[0,2.4,0]],[box(1.5,2.9,.4),RD,[0,2.2,1.5]],[cyl(1.1,1.7,1.5,8),BR,[0,4.7,0]],[box(1.4,.28,.3),GL,[0,4.6,1.35]],[cone(.9,1.8,4),IV,[0,6.2,0],[0,PI/4,0]],
    [new T.SphereGeometry(1,7,5),BR,[-1.9,3.7,0]],[new T.SphereGeometry(1,7,5),BR,[1.9,3.7,0]],[box(.9,1,1.1),DK,[-.9,.5,0]],[box(.9,1,1.1),DK,[.9,.5,0]]],
    arm:[[box(.5,.5,3),DK,[1.9,0,1.4]],[cyl(.8,1.4,2.2,9),BR,[1.9,0,3.3]],[box(.5,.5,2),DK,[-1.9,-.6,.8]]],armY:3.5}};
for(const k in KIND){KIND[k].b=inst(merge(KIND[k].geo),lam,k==='abbot'?4:60,true);KIND[k].a=inst(merge(KIND[k].arm),lam,k==='abbot'?4:60,true)}

/* ---------- behaviour ---------- */
export function spawn(kind){
  const k=KIND[kind];let a=rnd(0,2*PI),r=rnd(6,20);if(hypot(sin(a)*r-G.P.x,cos(a)*r-G.P.z)<6)a+=PI;
  G.foes.push({kind,k,id:random(),x:sin(a)*r,z:cos(a)*r,y:16,vy:-6,kx:0,kz:0,a:0,hp:k.hp,st:'walk',t:rnd(.2,1),flash:0,spin:0,lean:0,handT:0});
}
/* `g` is gravity, `slow` how fast they act */
export function stepFoes(dt,g,slow){
  // spawning
  G.spawnT-=dt;const want=min(38,(7+G.toll*2.2)*(G.L.slow?1.5:1));
  if(G.spawnT<=0&&G.foes.length<want){G.spawnT=max(.1,.5-G.toll*.035);const r=random();spawn(r<.58||G.toll<2?'squire':r<.8?'arbalest':'censer')}
  // foes
  for(const e of G.foes){
    e.flash-=dt;e.handT-=dt;const big=e.kind==='abbot';
    const air=e.y>0||hypot(e.x,e.z)>R;
    if(air){e.vy-=(e.vy>0?g:max(g,G.L.moon?8:32))*dt;e.y+=e.vy*dt;e.lean+=e.spin*dt;
      if(e.y<=0&&hypot(e.x,e.z)<=R&&e.y>-1.5){if(e.vy<-14){ring(e.x,e.z,big?5:1.8,big?RD:0xffd9b0,.3);if(big)kick(.6)}e.y=0;e.vy=0;e.lean=e.spin=0}
      if(e.y<-14)kill(e,'edge')}
    e.x+=e.kx*dt;e.z+=e.kz*dt;const f=Math.exp(-(e.y>0?1.6:7)*dt);e.kx*=f;e.kz*=f;
    if(e.handT<=0&&handHit(e)){const a=handA();e.handT=.6;hit(e,big?3:1,cos(a)*17+sin(a)*7,sin(a)*17-cos(a)*7,9,'clock')}
    if(e.dead||e.y>0||e.y<0)continue;
    let q=G.P,dead=G.over;
    if(G.L.civil&&e.id<.65){let bd=1e9;for(const o of G.foes)if(o!==e&&!o.dead&&o.y<3){const d=hypot(o.x-e.x,o.z-e.z);if(d<bd){bd=d;q=o;dead=false}}}
    const dx=q.x-e.x,dz=q.z-e.z,d=hypot(dx,dz)||1,ta=atan2(dx,dz),k=e.k;
    if(e.st==='walk'){
      e.a+=clamp(angd(ta,e.a),-7*dt,7*dt);e.t-=dt*slow;
      let v=k.sp*slow;if(e.kind==='arbalest')v*=d>10?1:d<6?-1:0;if(d<k.reach*.75&&e.kind!=='arbalest'||dead)v=0;
      e.x+=sin(e.a)*v*dt;e.z+=cos(e.a)*v*dt;e.v=v;
      if(!dead&&e.t<=0&&d-(q.k?.r||0)<k.reach){e.st='wind';e.t=k.wind}
    }else if(e.st==='wind'){
      e.v=0;e.t-=dt*slow;if(e.kind!=='abbot')e.a+=clamp(angd(ta,e.a),-3*dt,3*dt);
      if(e.t<=0){
        e.st='walk';e.t=rnd(.7,1.5);e.sw=.25;
        if(e.kind==='arbalest')G.bolts.push({x:e.x+sin(e.a)*1.6,z:e.z+cos(e.a)*1.6,y:1.4,vx:sin(e.a)*13,vz:cos(e.a)*13,t:3,good:false,by:e,d:1});
        else if(e.kind==='censer'){kill(e,'self');G.booms.push({x:e.x,z:e.z,r:3.7,t:0,d:3,hurt:k.dmg})}
        else if(big){const x=e.x+sin(e.a)*3,z=e.z+cos(e.a)*3;ring(x,z,5,RD,.45);kick(.5);snd.boom();scrap(x,0,z,6,[0x633a54],.4);if(hypot(G.P.x-x,G.P.z-z)<4.6&&G.P.y<1.5)harm(k.dmg,sin(e.a)*18,cos(e.a)*18);G.foes.forEach(o=>{if(o!==e&&hypot(o.x-x,o.z-z)<4.6)hit(o,1,(o.x-x)*4,(o.z-z)*4,9,'blast')})}
        else{if(hypot(G.P.x-e.x,G.P.z-e.z)<k.reach+.4&&G.P.y<1.5&&abs(angd(atan2(G.P.x-e.x,G.P.z-e.z),e.a))<1)harm(k.dmg,sin(e.a)*8,cos(e.a)*8);if(G.L.civil)for(const o of G.foes)if(o!==e&&hypot(o.x-e.x,o.z-e.z)<k.reach+o.k.r&&abs(angd(atan2(o.x-e.x,o.z-e.z),e.a))<1)hit(o,1,sin(e.a)*9,cos(e.a)*9,5,'traitor')}
      }}
    e.sw=(e.sw||0)-dt;
    const r=hypot(e.x,e.z);if(r>R-.8&&hypot(e.kx,e.kz)<6){e.x*=(R-.8)/r;e.z*=(R-.8)/r}
  }
  for(let i=0;i<G.foes.length;i++)for(let j=i+1;j<G.foes.length;j++){const a=G.foes[i],b=G.foes[j];if(a.y>1||b.y>1||a.y<0||b.y<0)continue;const dx=b.x-a.x,dz=b.z-a.z,m=a.k.r+b.k.r,d2=dx*dx+dz*dz;if(d2<m*m&&d2>0){const d=Math.sqrt(d2),p=(m-d)/2/d,wa=a.kind==='abbot'?0:1,wb=b.kind==='abbot'?0:1;a.x-=dx*p*wa;a.z-=dz*p*wa;b.x+=dx*p*wb;b.z+=dz*p*wb}}
}
