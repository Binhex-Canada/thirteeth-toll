// Smoke, fire and magic, drawn with three.quarks. Only for looks: nothing here changes how the game plays.
import * as T from 'three';
import {BatchedRenderer, ParticleSystem, RenderMode, PointEmitter, ColorOverLife, SizeOverLife, Gradient, PiecewiseBezier, Bezier, ConstantValue} from 'three.quarks';
import {sin, cos, PI, random, rnd} from './util.js';
import {scene} from './world.js';
import {G} from './state.js';
import {CLOCKS} from './clocks.js';

/* The pictures: a lumpy puff, and a soft point of light */
function picture(n,draw){
  const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n/2);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
const blob=(x,cx,cy,r,a)=>{const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(.55,`rgba(255,255,255,${a*.7})`);g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,2*cx+2*r,2*cy+2*r)};
const puffPic=picture(128,(x,c)=>{blob(x,c,c,38,.8);for(let i=0;i<9;i++){const a=i/9*2*PI;blob(x,c+cos(a)*26,c+sin(a)*26,20+i%3*6,.6)}});
const dotPic=picture(64,(x,c)=>{blob(x,c,c,30,.35);blob(x,c,c,11,1)});

const all=new BatchedRenderer();scene.add(all);
const curve=(a,b,c,d)=>new PiecewiseBezier([[new Bezier(a,b,c,d),0]]);
/* `fade` lists [colour, moment] and [opacity, moment] over a particle's life, from 0 to 1 */
function system(map,blending,size,colours,fade,most){
  const s=new ParticleSystem({looping:true,duration:1,worldSpace:true,shape:new PointEmitter(),renderMode:RenderMode.BillBoard,
    emissionOverTime:new ConstantValue(0),
    material:new T.MeshBasicMaterial({map,blending,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false}),
    behaviors:[new SizeOverLife(size),new ColorOverLife(new Gradient(colours.map(([c,t])=>[new T.Vector3(...new T.Color(c).toArray()),t]),fade))]});
  s.most=most;scene.add(s.emitter);all.addSystem(s);return s;
}
const W=0xffffff;
const smoke=system(puffPic,T.NormalBlending,curve(.45,.9,1.1,1.25),[[W,0],[0xe6d4d4,.4],[0xb79aa6,1]],[[0,0],[.95,.08],[.75,.45],[0,1]],220),
      fire=system(puffPic,T.AdditiveBlending,curve(.4,1,1,.5),[[0xffe0a0,0],[0xff8a30,.35],[0xb02410,1]],[[1,0],[.8,.4],[0,1]],160),
      mote=system(dotPic,T.AdditiveBlending,curve(1,1,.7,0),[[W,0],[W,1]],[[0,0],[1,.12],[.8,.6],[0,1]],320);

const at=new T.Matrix4(),tint=new T.Color();
/* `n` new particles at a point. `each` gives a particle its speed; colour is times `bright`, so it can glow */
function puff(s,n,x,y,z,life,size,col,bright,each){
  for(let i=0;i<n&&s.particleNum<s.most;i++){
    s.spawn(1,s.emissionState,at.makeTranslation(x,y,z));const p=s.particles[s.particleNum-1];
    p.life=life*rnd(.7,1.2);p.rotation=rnd(0,2*PI);p.startSize.setScalar(size*rnd(.7,1.25));p.size.copy(p.startSize);
    tint.set(col).multiplyScalar(bright);p.startColor.set(tint.r,tint.g,tint.b,1);p.color.set(tint.r,tint.g,tint.b,0);p.velocity.set(0,0,0);each(p);
  }
}
const out=(p,v,up,r=0)=>{const a=rnd(0,2*PI),u=rnd(.3,1);p.velocity.set(cos(a)*u*v,rnd(.3,1)*up,sin(a)*u*v);p.position.x+=cos(a)*u*r;p.position.z+=sin(a)*u*r};

/* A bang `r` across: a ball of fire, then smoke that hangs and drifts up */
export function blast(x,z,r){
  puff(fire,7,x,.9,z,.32,r*.62,0xffc070,1.5,p=>out(p,r*2,r*.9,r*.15));
  puff(smoke,7,x,.8,z,1.15,r*.66,0xf0c0a4,1,p=>out(p,r*.85,2.4,r*.3));
  puff(mote,9,x,1,z,.8,.42,0xffa040,3,p=>out(p,r*2.4,7));
}
/* Smoke and flame out of the gun */
export function muzzle(x,z,a){
  puff(fire,3,x,1.5,z,.12,1.1,0xffd080,1.6,p=>p.velocity.set(sin(a)*9,.4,cos(a)*9));
  puff(smoke,4,x,1.5,z,.55,.95,0xf4dccb,1,p=>p.velocity.set(sin(a)*rnd(2,6)+rnd(-.8,.8),rnd(.6,1.6),cos(a)*rnd(2,6)+rnd(-.8,.8)));
}
/* Dust kicked up off the floor */
export const dust=(x,z,n=5,size=1)=>puff(smoke,n,x,.25,z,.6,size,CLOCKS[G.clock].dust,1,p=>out(p,3.4*size,.9,.4));
/* Motes of light: `up` how fast they rise, `r` how far from the point they start */
export const motes=(x,y,z,n,col,up=2.5,r=.6,v=1,size=.36)=>puff(mote,n,x,y,z,.75,size,col,2.2,p=>out(p,v,up,r));
/* A circle of light rising off the floor, for the bell */
export function halo(r,n,col){for(let i=0;i<n;i++){const a=i/n*2*PI;puff(mote,1,sin(a)*r,.2,cos(a)*r,1.3,.6,col,2.4,p=>p.velocity.set(rnd(-.3,.3),rnd(1.5,4),rnd(-.3,.3)))}}
/* About `n` a second, for things that trail light the whole time they're about */
export const often=(n,dt)=>random()<n*dt;

export const stepParticles=dt=>all.update(dt);
export const calmDown=()=>{for(const s of[smoke,fire,mote])s.particleNum=0};
