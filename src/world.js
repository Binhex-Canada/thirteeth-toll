// The scene: renderer, camera, lights, the clock face, the great hand, and the effects drawn over it all.
import * as T from 'three';
import {sin, cos, abs, min, max, PI, hypot, atan2, rnd, angd, live} from './util.js';
import {TOLL, G} from './state.js';

const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
export const R=24, SKY=0xe2875a;
export const ren=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
document.body.prepend(ren.domElement);
let dpr=min(devicePixelRatio||1,2);
/* Render at lower resolution on a machine that can't keep up */
export function coarser(){if(dpr>.8){dpr=max(.8,dpr*.8);size()}}
ren.shadowMap.enabled=true;
export const scene=new T.Scene(); scene.background=new T.Color(SKY); scene.fog=new T.Fog(SKY,26,86);
export const cam=new T.PerspectiveCamera(50,1,.1,160);
scene.add(new T.HemisphereLight(0xffd9b8,0x5a2440,1.7));
const sun=new T.DirectionalLight(0xffe3b5,2.6); sun.position.set(-16,26,-10); sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:70}); sun.shadow.bias=-.002;
scene.add(sun);
function size(){const w=innerWidth,h=innerHeight;ren.setPixelRatio(dpr);ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',()=>{size();ren.render(scene,cam)}); size();

/* Merge simple shapes into one vertex-coloured geometry: [geometry,colour,[x,y,z],[rx,ry,rz]] */
export function merge(parts){
  const P=[],N=[],C=[],c=new T.Color(),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();
  for(const [g0,col,p=[0,0,0],r=[0,0,0]] of parts){
    const g=g0.index?g0.toNonIndexed():g0.clone();
    g.applyMatrix4(m.compose(new T.Vector3(...p),q.setFromEuler(e.set(...r)),new T.Vector3(1,1,1))); g.computeVertexNormals();
    P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array); c.set(col);
    for(let i=0;i<g.attributes.position.count;i++)C.push(c.r,c.g,c.b);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  return g;
}
export const box=(x,y,z)=>new T.BoxGeometry(x,y,z), cyl=(a,b,h,n=8)=>new T.CylinderGeometry(a,b,h,n), cone=(r,h,n=6)=>new T.ConeGeometry(r,h,n);
export const lam=new T.MeshLambertMaterial({vertexColors:true});
export const BR=0xd99a45,DK=0x3a1a2b,IV=0xf3e4cf,RD=0xd8321f,ST=0x7d6673,GL=0xffd84a,BL=0xc4f6ff;

/* ---------- world: the clock face ---------- */
const cv=document.createElement('canvas'); cv.width=cv.height=1024;
const dial=new T.CanvasTexture(cv); dial.colorSpace=T.SRGBColorSpace; dial.anisotropy=4;
const ROM=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII'];
function drawDial(){
  const x=cv.getContext('2d'),c=512; x.fillStyle='#57304a';x.fillRect(0,0,1024,1024);
  for(let k=0;k<9;k++)for(let i=0,n=10+k*7;i<n;i++){ // paving
    const a=i/n*2*PI,b=(i+1)/n*2*PI,r0=k*57,r1=r0+55,s=(i*37+k*71)%5;
    x.fillStyle=['#5b334d','#633a54','#522b45','#694059','#5e3650'][s];
    x.beginPath();x.arc(c,c,r1,a+.006,b-.006);x.arc(c,c,r0,b-.006,a+.006,true);x.fill();
  }
  x.strokeStyle='#d99a45';
  for(const [r,w] of [[504,14],[404,5],[250,4],[236,2],[92,8]]){x.lineWidth=w;x.beginPath();x.arc(c,c,r,0,7);x.stroke()}
  for(let i=0;i<65;i++){const a=i/65*2*PI;x.lineWidth=i%5?2:6;x.beginPath();x.moveTo(c+cos(a)*486,c+sin(a)*486);x.lineTo(c+cos(a)*(i%5?474:462),c+sin(a)*(i%5?474:462));x.stroke()}
  x.fillStyle='#e8b466';x.textAlign='center';x.textBaseline='middle';x.font='74px "Pirata One",Georgia,serif';
  for(let i=0;i<13;i++){x.save();x.translate(c,c);x.rotate((i+1)/13*2*PI);x.fillText(ROM[i],0,-430);x.restore()}
  x.lineWidth=3;for(let i=0;i<13;i++){const a=i/13*2*PI;x.beginPath();x.moveTo(c+cos(a)*92,c+sin(a)*92);x.lineTo(c+cos(a+.24)*236,c+sin(a+.24)*236);x.lineTo(c+cos(a+.48)*92,c+sin(a+.48)*92);x.stroke()}
  dial.needsUpdate=true;
}
drawDial(); document.fonts?.load('74px "Pirata One"').then(drawDial).catch(()=>{});
const floor=new T.Mesh(new T.CircleGeometry(R,72),new T.MeshLambertMaterial({map:dial}));floor.rotation.x=-PI/2;floor.receiveShadow=true;scene.add(floor);
scene.add(new T.Mesh(merge([[cyl(R+.5,R-1,1.6,52),BR,[0,-.85,0]],[cyl(R-2,R-9,5,26),DK,[0,-4,0]],[cyl(R-9,2,16,13),0x4a2238,[0,-14,0]]]),lam));
{ // spires rising out of the haze
  const p=[];
  for(let i=0;i<46;i++){
    const a=i/46*2*PI+rnd(-.06,.06),r=rnd(34,66),h=rnd(-14,1),w=rnd(1.6,3.8),x=cos(a)*r,z=sin(a)*r,col=[0x6b3449,0x7c3d4b,0x5a2a42][i%3];
    p.push([box(w*2,40,w*2),col,[x,h-20,z],[0,a,0]],[cone(w*1.5,w*4,4),i%4?0x8c4a4c:BR,[x,h+w*2,z],[0,a+PI/4,0]],[cyl(w*1.25,w*1.25,.6,4),BR,[x,h-3,z],[0,a+PI/4,0]]);
    for(let k=0;k<4;k++)p.push([cone(w*.35,w*1.6,4),BR,[x+cos(a+k*PI/2+.8)*w*1.3,h+w*.7,z+sin(a+k*PI/2+.8)*w*1.3]]);
    p.push([box(w*.6,w*1.5,w*2.06),GL,[x,h-7,z],[0,a,0]]);
  }
  scene.add(new T.Mesh(merge(p),lam));
}
export const clouds=[];
for(let i=0;i<14;i++){const m=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:i%2?0xeea072:0xf4b588}));const a=i/14*2*PI;m.position.set(cos(a)*rnd(30,52),rnd(-19,-12),sin(a)*rnd(30,52));m.scale.set(rnd(8,14),rnd(2,4),rnd(6,10));scene.add(m);clouds.push(m)}
export const hand=new T.Group();scene.add(hand); // points along -z at angle 0
{const m=new T.Mesh(merge([[box(.7,.5,17),BR,[0,.55,-9]],[cone(1.3,4,4),BR,[0,.55,-19.5],[-PI/2,PI/4,0]],[box(.26,.2,16.6),0xfff0b8,[0,.86,-9]],[cyl(1.5,1.9,.5,13),BR,[0,.25,0]],[cyl(.8,.8,.5,13),0xfff0b8,[0,.5,0]]]),lam);m.castShadow=true;hand.add(m)}
export const mark=new T.Mesh(new T.RingGeometry(2,2.35,32),new T.MeshBasicMaterial({color:BL}));mark.rotation.x=-PI/2;mark.position.y=.03;scene.add(mark);

/* ---------- instanced pools ---------- */
export const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),V=new T.Vector3(),S=new T.Vector3(),K=new T.Color();
export function inst(geo,mat,n,shadow){
  const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.castShadow=!!shadow;m.count=0;m.setColorAt(0,K.set(0xffffff));scene.add(m);
  return{n,m,i:0,put(x,y,z,rx,ry,rz,sx,sy,sz,col){if(this.i>=n)return;m.setMatrixAt(this.i,M.compose(V.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S.set(sx,sy,sz)));if(col)m.setColorAt(this.i,col);this.i++},
    end(){m.count=this.i;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;this.i=0}};
}
export const basic=new T.MeshBasicMaterial(), I={
  spark:inst(box(1,1,1),basic,360), junk:inst(box(1,1,1),new T.MeshLambertMaterial(),200,true),
  beam:inst(box(1,1,1),basic,90), bolt:inst(new T.OctahedronGeometry(1),basic,120), ember:inst(new T.OctahedronGeometry(.32),basic,60),
};

/* ---------- effects ---------- */
export const rings=[...Array(12)].map(()=>{const m=new T.Mesh(new T.RingGeometry(.8,1,36),new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-PI/2;m.visible=false;m.t=0;scene.add(m);return m});

export const spark=(x,y,z,n,col,v=9,s=.16)=>{for(let i=0;i<n&&G.sparks.length<350;i++){const a=rnd(0,2*PI),u=rnd(.2,1)*v;G.sparks.push({x,y,z,vx:cos(a)*u,vy:rnd(0,1)*v,vz:sin(a)*u,t:rnd(.2,.55),s,col:new T.Color(col)})}};
export const scrap=(x,y,z,n,cols,s=.35,kx=0,kz=0)=>{for(let i=0;i<n;i++){if(G.junk.length>190)G.junk.shift();G.junk.push({x,y:y+rnd(0,1),z,vx:rnd(-6,6)+kx*.5,vy:rnd(3,11),vz:rnd(-6,6)+kz*.5,r:rnd(0,6),w:rnd(-12,12),t:rnd(1.2,2.4),s:s*rnd(.5,1.2),col:new T.Color(cols[i%cols.length])})}};
export const beam=(x,y,z,x2,y2,z2,col,w=.1,t=.14)=>G.beams.push({x,y,z,x2,y2,z2,col:new T.Color(col),w,t,t0:t});
export function ring(x,z,r,col,t=.35){const m=rings.find(m=>m.t<=0);if(!m)return;m.t=m.t0=t;m.r=r;m.position.set(x,.12,z);m.material.color.set(col);m.visible=true}
export const kick=(s,h=0)=>{if(!calm)G.shake=min(1,G.shake+s);G.stop=max(G.stop,h)};
export function stepEffects(dt,g){
  for(const s of G.sparks){s.t-=dt;s.vy-=14*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt}G.sparks=live(G.sparks);
  for(const s of G.junk){s.t-=dt;s.vy-=g*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.r+=s.w*dt;if(s.y<.15&&s.y>-1&&hypot(s.x,s.z)<R){s.y=.15;s.vy=abs(s.vy)*.4;s.vx*=.7;s.vz*=.7;s.w*=.6}}G.junk=live(G.junk);
  for(const b of G.beams)b.t-=dt;G.beams=live(G.beams);
}

/* ---------- the great clock hand ---------- */
export const handA=()=>(G.toll-1+(1-G.tt/TOLL))*2*PI;
export function handHit(o){const r=hypot(o.x,o.z);if(r<2||r>21.4||o.y>1||o.y<-.5)return false;return abs(angd(atan2(o.x,-o.z),handA()))*r<.75}
