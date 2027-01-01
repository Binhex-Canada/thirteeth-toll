// The hero: the model, moving, dashing and falling off the edge.
import * as T from 'three';
import {sin, cos, max, PI, hypot, clamp, angd} from './util.js';
import {G, tune} from './state.js';
import {CLOCKS} from './clocks.js';
import {R, scene, merge, box, cyl, cone, lam, BR, DK, IV, RD, BL, spark, handHit} from './world.js';
import {motes, dust} from './effects.js';
import {snd} from './audio.js';
import {harm, slash, swing, shoot} from './combat.js';
import {inp, readInput} from './input.js';

export const hero=new T.Group(),mesh=(p,y=0)=>{const m=new T.Mesh(merge(p),lam);m.castShadow=true;m.position.y=y;hero.add(m);return m};
scene.add(hero);
mesh([[box(.82,.9,.54),DK,[0,1.4,0]],[box(.6,.5,.12),0x5a2a3e,[0,1.55,.26]],[box(.16,.62,.08),BR,[0,1.5,.33]],[box(.86,.1,.14),BR,[0,1.46,.24],[0,0,.52]],[box(.92,.18,.62),BR,[0,.95,0]],[box(.24,.24,.1),[BL,1.1],[0,.95,.32]],
  [box(.24,.5,.1),RD,[-.26,.68,.28],[.12,0,0]],[box(.24,.5,.1),RD,[.26,.68,.28],[.12,0,0]],[box(.28,.07,.11),BR,[-.26,.46,.31],[.12,0,0]],[box(.28,.07,.11),BR,[.26,.46,.31],[.12,0,0]],[cyl(.27,.3,.5,8),IV,[0,2.08,0]],[cyl(.5,.56,.2,8),RD,[0,1.84,-.02]],[cyl(.55,.58,.08,8),BR,[0,1.74,-.02]],
  [cone(.46,.85,7),RD,[0,2.4,-.1],[-.28,0,0]],[cone(.2,.5,5),0xa82218,[0,2.72,-.32],[-.9,0,0]],[box(.42,.09,.1),[BL,2.2],[0,2.08,.27]],[box(.46,.05,.12),BR,[0,2.16,.28]],
  [new T.SphereGeometry(.32,7,5),BR,[.55,1.72,0]],[cyl(.34,.36,.07,8),0x8a5526,[.55,1.56,0],[0,0,-.2]],[cone(.12,.36,5),BR,[.7,1.98,0],[0,0,-.5]],[new T.SphereGeometry(.28,7,5),RD,[-.55,1.72,0]],[cyl(.3,.32,.06,8),BR,[-.55,1.58,0],[0,0,.2]],[box(.2,.5,.22),DK,[-.56,1.42,.06]]]);
export const cape=mesh([[box(.86,.62,.09),RD,[0,-.3,-.12],[.1,0,0]],[box(.9,.08,.11),BR,[0,-.02,-.08],[.1,0,0]],[box(1.02,.6,.09),0xc22c1c,[0,-.84,-.2],[.16,0,0]],[box(.34,.5,.08),0xa82218,[-.36,-1.34,-.3],[.2,0,.06]],[box(.34,.62,.08),0xb42619,[0,-1.38,-.3],[.2,0,0]],[box(.34,.46,.08),0xa82218,[.36,-1.32,-.3],[.2,0,-.06]]],1.95);
const leg=x=>mesh([[box(.28,.5,.32),0x35182a,[x,-.24,0]],[box(.3,.12,.1),BR,[x,-.45,.16]],[box(.3,.36,.36),DK,[x,-.62,.01]],[box(.32,.14,.5),BR,[x,-.83,.07]]],.9);
export const legL=leg(-.22), legR=leg(.22);
export const gun=mesh([[box(.22,.24,.7),DK,[-.55,0,.3]],[cyl(.14,.14,.9,8),BR,[-.55,.05,.95],[PI/2,0,0]],[box(.06,.09,.55),[BL,1.5],[-.55,.19,.95]],[cyl(.18,.18,.1,8),0x8a5526,[-.55,.05,.75],[PI/2,0,0]],[cyl(.18,.18,.1,8),0x8a5526,[-.55,.05,1.12],[PI/2,0,0]],[cyl(.3,.15,.35,8),BR,[-.55,.05,1.5],[PI/2,0,0]],[cyl(.17,.17,.02,8),[0xff8a3a,1.8],[-.55,.05,1.69],[PI/2,0,0]]],1.5);
export const sword=new T.Group();sword.position.set(.3,1.35,0);hero.add(sword);
sword.add(new T.Mesh(merge([[box(.16,.16,.6),DK,[.25,0,.3]],[box(.24,.24,.16),BR,[.25,0,0]],[new T.SphereGeometry(.14,6,5),BR,[.25,0,-.12]],[box(.78,.16,.16),BR,[.25,0,.65]],[cone(.1,.22,4),BR,[.66,0,.65],[0,0,-PI/2]],[cone(.1,.22,4),BR,[-.16,0,.65],[0,0,PI/2]],[box(.2,.24,.24),[BL,1.6],[.25,0,.65]]]),lam));
export const blade=new T.Mesh(merge([[box(.07,.32,2.3),0xffffff,[.25,0,1.85]],[box(.1,.1,2.2),[0xffffff,1.6],[.25,0,1.85]],[cone(.2,.5,4),0xffffff,[.25,0,3.2],[PI/2,0,0]]],0),new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(BL).multiplyScalar(1.35)}));sword.add(blade);
const arcG=new T.RingGeometry(.45,1,30,1,0,1.9);{const c=[];for(let j=0;j<2;j++)for(let i=0;i<=30;i++){const f=(i/30)**2*(j?1:.15);c.push(.2*f,.6*f,.9*f)}arcG.setAttribute('color',new T.Float32BufferAttribute(c,3))}
export const arc=new T.Mesh(arcG,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,fog:false}));arc.visible=false;scene.add(arc);

/* ---------- moving ---------- */
function jump(){
  if(G.P.y>.02||G.P.falling)return;G.P.vy=tune.jump;G.P.y=.02;snd.jump();dust(G.P.x,G.P.z,4,.9);
}
function dash(){
  if(G.P.dT>0||G.P.falling)return;G.P.dash=tune.dashTime;G.P.dT=tune.dashWait;G.P.inv=max(G.P.inv,.3);const a=inp.mag>.2?inp.dir:G.P.a;G.P.da=a;snd.dash();spark(G.P.x,.8,G.P.z,8,BL,5);dust(G.P.x,G.P.z,3,.8);
  G.P.kx=G.P.kz=0;G.P.vx=sin(a)*tune.run;G.P.vz=cos(a)*tune.run; // shakes off any push, and comes out running
}
export function stepHero(dt){
  readInput();for(const k of['gT','dT','dash','inv','chainT'])G.P[k]-=dt;
  if(inp.j)jump();if(inp.d)dash();if(inp.g)shoot();if(inp.s)slash();
  if(G.P.sw>0){swing();G.P.sw-=dt}
  const sp=G.P.sw>0?tune.swing:tune.run,tx=G.P.falling?0:sin(inp.dir)*inp.mag*sp,tz=G.P.falling?0:cos(inp.dir)*inp.mag*sp,ice=CLOCKS[G.clock].slip*tune.slip,f=1-Math.exp(-(inp.mag>.1?tune.accel*(1-.6*ice):tune.stop*(1-.88*ice))*dt);G.P.vx+=(tx-G.P.vx)*f;G.P.vz+=(tz-G.P.vz)*f;
  if(G.P.dash>0){G.P.x+=sin(G.P.da)*tune.dash*dt;G.P.z+=cos(G.P.da)*tune.dash*dt;const fl=CLOCKS[G.clock].fire;spark(G.P.x,1,G.P.z,1,fl?0xff7a22:BL,1,.3);motes(G.P.x,1.1,G.P.z,1,fl?0xff8a22:BL,.6,.4,.3,.5);if(fl&&(G.P.dfT=(G.P.dfT||0)-dt)<=0){G.P.dfT=.045;G.dashFires.push({x:G.P.x,z:G.P.z,t:1.5})}}else{G.P.x+=G.P.vx*dt;G.P.z+=G.P.vz*dt}
  G.P.x+=G.P.kx*dt;G.P.z+=G.P.kz*dt;const d=Math.exp(-8*dt);G.P.kx*=d;G.P.kz*=d;
  if(G.P.sw<=0&&G.P.gT<.1){if(inp.mag>.1)G.P.a+=clamp(angd(inp.dir,G.P.a),-16*dt,16*dt);else if(inp.aim!==null)G.P.a=inp.aim}
  G.P.walk+=hypot(G.P.vx,G.P.vz)*dt*1.5;
  const r=hypot(G.P.x,G.P.z),wasAir=G.P.y>.2;if(!G.P.falling&&r>R-.6&&hypot(G.P.kx,G.P.kz)<9){G.P.x*=(R-.6)/r;G.P.z*=(R-.6)/r}
  if(G.P.y>0||r>R+.2||G.P.falling){G.P.vy-=(G.L.moon?14:32)*dt;G.P.y+=G.P.vy*dt;if(r>R+.2&&G.P.y<-.4)G.P.falling=true;if(G.P.y<=0&&!G.P.falling&&r<=R+.2){G.P.y=0;G.P.vy=0;if(wasAir)dust(G.P.x,G.P.z,3,.7)}}
  if(G.P.y<-12){Object.assign(G.P,{x:0,z:4,y:9,vy:0,kx:0,kz:0,falling:false});harm(20,0,0,true);G.P.inv=1.6}
  const h=G.P.inv<=0&&G.P.dash<=0&&handHit(G.P);if(h){const [x,z]=h.shove(13,3);harm(10,x-G.P.x*.5,z-G.P.z*.5);G.P.vy=9;G.P.y=.02}
}
