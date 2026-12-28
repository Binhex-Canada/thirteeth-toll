// The hero: the model, moving, dashing and falling off the edge.
import * as T from 'three';
import {sin, cos, max, PI, hypot, clamp, angd} from './util.js';
import {G} from './state.js';
import {R, scene, merge, box, cyl, cone, lam, BR, DK, IV, RD, BL, spark, handA, handHit} from './world.js';
import {snd} from './audio.js';
import {harm, slash, swing, shoot} from './combat.js';
import {inp, readInput} from './input.js';

export const hero=new T.Group(),mesh=(p,y=0)=>{const m=new T.Mesh(merge(p),lam);m.castShadow=true;m.position.y=y;hero.add(m);return m};
scene.add(hero);
mesh([[box(.85,.95,.55),DK,[0,1.35,0]],[box(.9,.2,.6),BR,[0,.95,0]],[cyl(.27,.3,.5,8),IV,[0,2.08,0]],[cone(.46,.85,7),RD,[0,2.4,-.1],[-.28,0,0]],[box(.42,.1,.1),BL,[0,2.08,.27]],[new T.SphereGeometry(.32,6,4),BR,[.55,1.72,0]],[new T.SphereGeometry(.28,6,4),RD,[-.55,1.72,0]]]);
export const cape=mesh([[cone(.75,1.7,5),RD,[0,-.75,-.12]]],1.95), legL=mesh([[box(.28,.9,.34),0x241019,[-.22,-.42,0]]],.9), legR=mesh([[box(.28,.9,.34),0x241019,[.22,-.42,0]]],.9);
export const gun=mesh([[box(.2,.2,.7),DK,[-.55,0,.3]],[cyl(.13,.13,.9,7),BR,[-.55,.05,.95],[PI/2,0,0]],[cyl(.3,.15,.35,8),BR,[-.55,.05,1.5],[PI/2,0,0]]],1.5);
export const sword=new T.Group();sword.position.set(.3,1.35,0);hero.add(sword);
sword.add(new T.Mesh(merge([[box(.18,.18,.6),DK,[.25,0,.3]],[box(.7,.14,.14),BR,[.25,0,.65]]]),lam));
export const blade=new T.Mesh(merge([[box(.1,.3,2.3),0xffffff,[.25,0,1.85]],[cone(.2,.5,4),0xffffff,[.25,0,3.2],[PI/2,0,0]]]),new T.MeshBasicMaterial({color:BL}));sword.add(blade);
const arcG=new T.RingGeometry(.45,1,30,1,0,1.9);{const c=[];for(let j=0;j<2;j++)for(let i=0;i<=30;i++){const f=(i/30)**2*(j?1:.15);c.push(.2*f,.6*f,.9*f)}arcG.setAttribute('color',new T.Float32BufferAttribute(c,3))}
export const arc=new T.Mesh(arcG,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,fog:false}));arc.visible=false;scene.add(arc);

/* ---------- moving ---------- */
function dash(){
  if(G.P.dT>0||G.P.falling)return;G.P.dash=.17;G.P.dT=.65;G.P.inv=max(G.P.inv,.3);const a=inp.mag>.2?inp.dir:G.P.a;G.P.da=a;snd.dash();spark(G.P.x,.8,G.P.z,8,BL,5);
}
export function stepHero(dt){
  readInput();for(const k of['gT','dT','dash','inv','chainT'])G.P[k]-=dt;
  if(inp.d)dash();if(inp.g)shoot();if(inp.s)slash();
  if(G.P.sw>0){swing();G.P.sw-=dt}
  const sp=G.P.sw>0?4.5:9,tx=G.P.falling?0:sin(inp.dir)*inp.mag*sp,tz=G.P.falling?0:cos(inp.dir)*inp.mag*sp,f=1-Math.exp(-14*dt);G.P.vx+=(tx-G.P.vx)*f;G.P.vz+=(tz-G.P.vz)*f;
  if(G.P.dash>0){G.P.x+=sin(G.P.da)*30*dt;G.P.z+=cos(G.P.da)*30*dt;spark(G.P.x,1,G.P.z,1,BL,1,.3)}else{G.P.x+=G.P.vx*dt;G.P.z+=G.P.vz*dt}
  G.P.x+=G.P.kx*dt;G.P.z+=G.P.kz*dt;const d=Math.exp(-8*dt);G.P.kx*=d;G.P.kz*=d;
  if(G.P.sw<=0&&G.P.gT<.1){if(inp.mag>.1)G.P.a+=clamp(angd(inp.dir,G.P.a),-16*dt,16*dt);else if(inp.aim!==null)G.P.a=inp.aim}
  G.P.walk+=hypot(G.P.vx,G.P.vz)*dt*1.5;
  const r=hypot(G.P.x,G.P.z);if(!G.P.falling&&r>R-.6&&hypot(G.P.kx,G.P.kz)<9){G.P.x*=(R-.6)/r;G.P.z*=(R-.6)/r}
  if(G.P.y>0||r>R+.2||G.P.falling){G.P.vy-=(G.L.moon?14:32)*dt;G.P.y+=G.P.vy*dt;if(r>R+.2&&G.P.y<-.4)G.P.falling=true;if(G.P.y<=0&&!G.P.falling&&r<=R+.2){G.P.y=0;G.P.vy=0}}
  if(G.P.y<-12){Object.assign(G.P,{x:0,z:4,y:9,vy:0,kx:0,kz:0,falling:false});harm(20,0,0,true);G.P.inv=1.6}
  if(G.P.inv<=0&&G.P.dash<=0&&handHit(G.P)){const a=handA();harm(10,cos(a)*13+sin(a)*3-G.P.x*.5,sin(a)*13-cos(a)*3-G.P.z*.5);G.P.vy=9;G.P.y=.02}
}
