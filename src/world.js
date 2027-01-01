// The scene: renderer, camera, lights, the clock face, the great hand, and the effects drawn over it all.
import * as T from 'three';
import {EffectComposer, RenderPass, EffectPass, BloomEffect, OutlineEffect, ChromaticAberrationEffect, VignetteEffect, NormalPass, SSAOEffect, OverrideMaterialManager} from 'postprocessing';
import {sin, cos, abs, min, max, PI, hypot, atan2, rnd, angd, live} from './util.js';
import {TOLL, G, tune} from './state.js';
import {CLOCKS} from './clocks.js';

OverrideMaterialManager.workaroundEnabled=true; // keeps outlines & SSAO accurate on InstancedMesh knights/bosses
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
export const R=24;
export const ren=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',stencil:false,depth:false});
ren.outputColorSpace=T.SRGBColorSpace;
document.body.prepend(ren.domElement);
let dpr=min(devicePixelRatio||1,2);
/* Turn the extras off, then lower the resolution, on a machine that can't keep up */
export function coarser(){if(!tune.auto)return;if(tune.shade){tune.shade=false;return}if(composer.multisampling>0){composer.multisampling=0;return}if(tune.glow){tune.glow=0;return}if(dpr>.8){dpr=max(.8,dpr*.8);size()}}
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;
export const scene=new T.Scene(); scene.background=new T.Color(); scene.fog=new T.Fog(0,26,86);
export const cam=new T.PerspectiveCamera(50,1,.1,160);
const air=new T.HemisphereLight();scene.add(air);
const sun=new T.DirectionalLight(); sun.position.set(-16,26,-10); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:70}); sun.shadow.bias=-.002;
scene.add(sun);

/* Merged postprocessing pipeline (pmndrs/postprocessing): Bloom + Outline + Impact Chromatic Aberration + Vignette in one combined EffectPass */
const composer=new EffectComposer(ren,{frameBufferType:T.HalfFloatType,multisampling:2});
composer.addPass(new RenderPass(scene,cam));
const glow=new BloomEffect({mipmapBlur:true,luminanceThreshold:1.18,luminanceSmoothing:.08,intensity:.5,radius:.68});
/* An outline round every mesh in `stars` that has something to draw */
export const stars=[];
const outline=new OutlineEffect(scene,cam,{edgeStrength:3.4,visibleEdgeColor:0xffc648,hiddenEdgeColor:0x7a3a14,blur:true,xRay:true,resolutionScale:.75});
const chroma=new ChromaticAberrationEffect({offset:new T.Vector2(0,0),radialModulation:true,modulationOffset:.2});
const vignette=new VignetteEffect({offset:.44,darkness:.32});

/* Soft shading where things touch: built only if switched on in the tuning panel */
let normalPass=null,shadePass=null;
function ensureShade(){
  if(shadePass)return;
  normalPass=new NormalPass(scene,cam,{resolutionScale:.5});
  const ssao=new SSAOEffect(cam,normalPass.texture,{samples:11,rings:7,luminanceInfluence:.55,radius:.12,intensity:1.6,resolutionScale:.5});
  shadePass=new EffectPass(cam,ssao);
  composer.addPass(normalPass,1);composer.addPass(shadePass,2);
}
const fxPass=new EffectPass(cam,glow,outline,chroma,vignette);
composer.addPass(fxPass);

export function present(){
  glow.intensity=tune.glow;
  outline.selection.set(tune.outline?stars.filter(m=>m.count):[]);
  const ca=calm?0:(G.shake||0)*.0028;chroma.offset.set(ca,ca*.5);
  const low=G.P&&!G.attract?max(0,1-G.P.hp/45)*.22:0;vignette.darkness=.32+low;
  if(tune.shade)ensureShade();
  if(normalPass){normalPass.enabled=tune.shade;shadePass.enabled=tune.shade}
  composer.render();
}
/* Draw one frame with the outline on, so its shaders are ready before the first boss */
export function warmUp(){outline.selection.set(stars);composer.render()}
/* About as many pixels as a 2560x1440 screen at most: beyond that it only gets slower */
function size(){const w=innerWidth,h=innerHeight;dpr=min(dpr,max(1,Math.sqrt(3.7e6/(w*h))));ren.setPixelRatio(dpr);composer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',()=>{size();present()}); size();

/* Merge simple shapes into one vertex-coloured geometry: [geometry,colour,[x,y,z],[rx,ry,rz]].
   A colour is a hex number, or [hex,brightness] for something that glows. `shade` darkens it toward the ground. */
export function merge(parts,shade=.34){
  const P=[],N=[],C=[],c=new T.Color(),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();let lit=[];
  parts.forEach(([g0,col,p=[0,0,0],r=[0,0,0]],i)=>{
    const g=g0.index?g0.toNonIndexed():g0.clone(),bright=Array.isArray(col)?col[1]:0;
    g.applyMatrix4(m.compose(new T.Vector3(...p),q.setFromEuler(e.set(...r)),new T.Vector3(1,1,1))); g.computeVertexNormals();
    P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);
    c.set(bright?col[0]:col).multiplyScalar(bright||.97+(i*37%7)*.012);
    for(let i=0;i<g.attributes.position.count;i++){C.push(c.r,c.g,c.b);lit.push(!!bright)}
  });
  if(shade){let lo=1e9,hi=-1e9;for(let i=1;i<P.length;i+=3){lo=min(lo,P[i]);hi=max(hi,P[i])}
    lit.forEach((on,i)=>{if(on)return;const f=1-shade*(1-(P[i*3+1]-lo)/(hi-lo||1))**1.5-(N[i*3+1]<-.5?.12:0);for(let k=0;k<3;k++)C[i*3+k]*=f})}
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  return g;
}
/* A box with its edges cut off, so they catch the light */
export function box(x,y,z,cut=min(.09,min(x,y,z)*.2)){
  const h=[x/2,y/2,z/2],P=[];
  const at=(s,f)=>s.map((v,i)=>v*(h[i]-(i===f?0:cut)));          // the corner `s`, on the face across axis f
  const face=(...v)=>{for(let i=2;i<v.length;i++){let [a,b,c]=[v[0],v[i-1],v[i]];
    const u=b.map((n,k)=>n-a[k]),w=c.map((n,k)=>n-a[k]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    if(n[0]*(a[0]+b[0]+c[0])+n[1]*(a[1]+b[1]+c[1])+n[2]*(a[2]+b[2]+c[2])<0)[b,c]=[c,b];P.push(...a,...b,...c)}};
  const set=(f,a,b,c)=>{const s=[];s[f]=a;s[(f+1)%3]=b;s[(f+2)%3]=c;return s};
  for(let f=0;f<3;f++){
    for(const a of[-1,1])face(...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([b,c])=>at(set(f,a,b,c),f)));                    // sides
    for(const b of[-1,1])for(const c of[-1,1]){const g=(f+1)%3,k=(f+2)%3,lo=set(f,-1,b,c),hi=set(f,1,b,c);face(at(lo,g),at(hi,g),at(hi,k),at(lo,k))}   // edges
  }
  for(const a of[-1,1])for(const b of[-1,1])for(const c of[-1,1])face(...[0,1,2].map(f=>at([a,b,c],f)));                // corners
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();return g;
}
export const cyl=(a,b,h,n=8)=>new T.CylinderGeometry(a,b,h,n), cone=(r,h,n=6)=>new T.ConeGeometry(r,h,n);
/* Painted matt, with a bright edge where the sky wraps round it */
export const lam=new T.MeshLambertMaterial({vertexColors:true});
const edge={value:new T.Vector3()};
lam.onBeforeCompile=s=>{s.uniforms.edgeLight=edge;s.fragmentShader='uniform vec3 edgeLight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
  `float edge=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.5)*smoothstep(-.4,.6,normal.y);
  outgoingLight+=edgeLight*edge*.3;
  #include <opaque_fragment>`)};
export const BR=0xd99a45,DK=0x3a1a2b,IV=0xf3e4cf,RD=0xd8321f,ST=0x7d6673,GL=0xffd84a,BL=0xc4f6ff;

/* ---------- world: the clock face ---------- */
const DIAL=2048;
const cv=document.createElement('canvas'); cv.width=cv.height=DIAL;
const dial=new T.CanvasTexture(cv); dial.colorSpace=T.SRGBColorSpace; dial.anisotropy=8;
const ROM=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII'];
function drawDial(){
  const D=CLOCKS[G.clock].dial;
  const x=cv.getContext('2d'),c=512;let n=7;const some=()=>(n=n*16807%2147483647)/2147483647;     // its own dice, so it never disturbs the game's
  x.setTransform(DIAL/1024,0,0,DIAL/1024,0,0);x.fillStyle=D.base;x.fillRect(0,0,1024,1024);
  for(let k=0;k<9;k++)for(let i=0,n=10+k*7;i<n;i++){ // paving: worn slabs, lit along one edge
    const g=.9/(k*57+20),a=i/n*2*PI+g,b=(i+1)/n*2*PI-g,r0=k*57+1,r1=r0+54,m=(a+b)/2,s=(i*37+k*71)%5;
    const slab=(d,col)=>{x.fillStyle=col;x.beginPath();x.arc(c,c,r1-d,a+d/r1,b-d/r1);x.arc(c,c,r0+d,b-d/(r0+9),a+d/(r0+9),true);x.fill()};
    slab(0,cos(m+2.2)*(i%2?1:.8)>0?D.edge[0]:D.edge[1]);slab(1.7,D.slab[s]);
    x.save();x.clip();
    for(let j=0;j<5;j++){const r=r0+some()*54,t=a+some()*(b-a);x.fillStyle=D.stain[j%2?0:1];x.beginPath();x.arc(c+cos(t)*r,c+sin(t)*r,3+some()*14,0,7);x.fill()}
    if((i*13+k*7)%9===0){let r=r0+some()*50,t=a+some()*(b-a);x.strokeStyle=D.crack;x.lineWidth=1.1;x.beginPath();x.moveTo(c+cos(t)*r,c+sin(t)*r);for(let j=0;j<5;j++){r+=(some()-.5)*22;t+=(some()-.35)*12/(r+30);x.lineTo(c+cos(t)*r,c+sin(t)*r)}x.stroke()}
    x.restore();
  }
  // brass inlay: a dark groove, the metal, then a thin highlight
  const inlay=(w,path)=>{for(const [d,col,o] of[[w+4,D.groove,0],[w,D.inlay,0],[max(.8,w*.3),D.shine,-w*.22]]){x.save();x.translate(o,o);x.lineWidth=d;x.strokeStyle=col;x.beginPath();path();x.stroke();x.restore()}};
  for(const [r,w] of [[504,14],[404,5],[250,4],[236,2],[92,8]])inlay(w,()=>x.arc(c,c,r,0,7));
  for(let i=0;i<65;i++){const a=i/65*2*PI,r=i%5?474:462;inlay(i%5?2:6,()=>{x.moveTo(c+cos(a)*486,c+sin(a)*486);x.lineTo(c+cos(a)*r,c+sin(a)*r)})}
  x.lineJoin='round';
  for(let i=0;i<13;i++){const a=i/13*2*PI;x.fillStyle=D.star[i%2?0:1];x.beginPath();x.moveTo(c+cos(a)*92,c+sin(a)*92);x.lineTo(c+cos(a+.24)*236,c+sin(a+.24)*236);x.lineTo(c+cos(a+.48)*92,c+sin(a+.48)*92);x.fill();
    inlay(3,()=>{x.moveTo(c+cos(a)*92,c+sin(a)*92);x.lineTo(c+cos(a+.24)*236,c+sin(a+.24)*236);x.lineTo(c+cos(a+.48)*92,c+sin(a+.48)*92)})}
  x.textAlign='center';x.textBaseline='middle';x.lineWidth=1;x.font='74px "Pirata One",Georgia,serif';
  for(let i=0;i<13;i++){x.save();x.translate(c,c);x.rotate((i+1)/13*2*PI);x.lineWidth=7;x.strokeStyle=D.groove;x.strokeText(ROM[i],0,-430);x.fillStyle=D.num[0];x.fillText(ROM[i],-1,-431.2);x.fillStyle=D.num[1];x.fillText(ROM[i],.6,-429.4);x.restore()}
  dial.needsUpdate=true;
}
document.fonts?.load('74px "Pirata One"').then(drawDial).catch(()=>{});
const paving=new T.MeshLambertMaterial({map:dial,side:T.DoubleSide});
const floor=new T.Mesh(new T.CircleGeometry(R,72),paving);floor.rotation.x=-PI/2;floor.receiveShadow=true;scene.add(floor);
const domeG=new T.SphereGeometry(140,32,24);domeG.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(domeG.attributes.position.count*3),3));
scene.add(new T.Mesh(domeG,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false})));
export const clouds=[];
for(let i=0;i<14;i++){const m=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial());const a=i/14*2*PI;m.position.set(cos(a)*rnd(30,52),rnd(-19,-12),sin(a)*rnd(30,52));m.scale.set(rnd(8,14),rnd(2,4),rnd(6,10));scene.add(m);clouds.push(m)}

/* A clock's island, the spires round it, and its hands, which point along -z at angle 0 */
function build(c){
  const at=(i,r,y)=>{const a=(i+1)/13*2*PI;return[sin(a)*r,y,-cos(a)*r]}, frozen=c.slip>0;
  const island=new T.Mesh(merge([[cyl(R+.5,R-1,1.6,52),c.metal,[0,-.85,0]],[cyl(R-2,R-9,5,26),c.dark,[0,-4,0]],[cyl(R-9,2,16,13),c.under,[0,-14,0]],[new T.CircleGeometry(R-.6,40).rotateX(-PI/2),c.dark,[0,-.03,0]],
    ...[...Array(65)].map((_,i)=>{const a=(i+.5)/65*2*PI;return[box(1.1,.8,.9),c.metal,[sin(a)*(R+.55),-.6,cos(a)*(R+.55)],[0,a,0]]}),                 // cogs round the rim
    ...[...Array(13)].flatMap((_,i)=>[[cyl(.2,.32,.8,6),c.dark,at(i,R+.1,.3)],[cyl(.3,.24,.14,6),c.metal,at(i,R+.1,.72)],[new T.OctahedronGeometry(.24),[c.lamp,2.6],at(i,R+.1,1.05)]]),   // a lamp at each hour
    ...(frozen?[...Array(39)].flatMap((_,i)=>{const h=1+(i*7%5)*.45,a=i/3-.5;return i%3===1?[]:[[cone(.34,h,5),[0xbfe6ff,.8],at(a,R+.35,h/2-.2),[.12*(i%5-2),i,.1*(i%3-1)]],[cone(.4,h*1.8,5),[0xa4d4f4,.7],at(a,R+.6,-1-h*.9),[PI,0,0]]]}):[]),   // icicles, up and down
    ...(c.fire?[...Array(26)].flatMap((_,i)=>{const h=1.2+(i*5%4)*.55,a=i/2-.25;return i%2?[]:[[cone(.46,h,5),[0x2a0c0c,.9],at(a,R+.35,h/2-.2),[.12*(i%3-1),i,.1*(i%5-2)]],[cone(.18,h*.55,4),[0xff7a22,2.2],at(a,R+.38,h*.65-.1)]]}):[]),   // volcanic ember spikes
  ],0),lam);
  const p=[];
  for(let i=0;i<46;i++){ // spires rising out of the haze
    const a=i/46*2*PI+rnd(-.06,.06),r=rnd(34,66),h=rnd(-14,1),w=rnd(1.6,3.8),x=cos(a)*r,z=sin(a)*r;
    p.push([box(w*2,40,w*2),c.spire[i%3],[x,h-20,z],[0,a,0]],[cone(w*1.5,w*4,4),i%4?c.roof:c.metal,[x,h+w*2,z],[0,a+PI/4,0]],[cyl(w*1.25,w*1.25,.6,4),c.metal,[x,h-3,z],[0,a+PI/4,0]]);
    for(let k=0;k<4;k++)p.push([cone(w*.35,w*1.6,4),c.metal,[x+cos(a+k*PI/2+.8)*w*1.3,h+w*.7,z+sin(a+k*PI/2+.8)*w*1.3]]);
    p.push([box(w*.6,w*1.5,w*2.06),[c.window,1.5],[x,h-7,z],[0,a,0]]);
  }
  const spires=new T.Mesh(merge(p,0),lam);
  const [brass,trim,lit]=c.hand, hands=c.hands.map(({dir,reach},i)=>{
    const g=new T.Group(),k=reach/21.4,y=i*.32,m=new T.Mesh(merge([[box(.7,.5,17*k),brass,[0,.55,-9*k]],[cone(1.3,4,4),brass,[0,.55,-21.5*k+2],[-PI/2,PI/4,0]],[box(.26,.2,16.6*k),[lit,1.35],[0,.86,-9*k]],...[-4,-7,-10,-13,-16].filter(z=>z>-17*k).map(z=>[box(1,.34,.5),trim,[0,.6,z]]),
      [cyl(1.5,1.9,.5,13),brass,[0,.25,0]],[cyl(1.15,1.3,.3,13),trim,[0,.5,0]],[cyl(.7,.8,.5,13),[lit,1.35],[0,.55,0]]]),lam);m.castShadow=true;m.position.y=y;g.add(m);
    // light on the floor just ahead of the hand, so you can see it coming
    const n=16,f=new T.RingGeometry(2,reach-.9,n,1,PI/2-.34,.34).rotateX(-PI/2),q=[];for(let j=0;j<2;j++)for(let i=0;i<=n;i++){const b=(i/n)**2*.5;q.push(...c.ray.map(v=>v*b))}
    f.setAttribute('color',new T.Float32BufferAttribute(q,3));const l=new T.Mesh(f,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));l.position.y=.035;l.scale.x=dir;g.add(l);
    return g});
  const all=[island,spires,...hands];all.forEach(o=>{o.visible=false;scene.add(o)});return{island,spires,hands,all};
}
const SETS=CLOCKS.map(c=>c&&build(c));
/* Change the whole scene to clock G.clock */
let worn=0;
export function dress(){
  if(worn===G.clock)return;worn=G.clock;const c=CLOCKS[worn];
  SETS.forEach((s,i)=>s?.all.forEach(o=>o.visible=i===worn));
  scene.background.set(c.sky);scene.fog.color.set(c.sky);air.color.set(c.light[0]);air.groundColor.set(c.light[1]);air.intensity=c.light[2];sun.color.set(c.sun[0]);sun.intensity=c.sun[1];edge.value.set(...c.edge);
  const [top,mid,low]=c.dome.map(v=>new T.Color(v)),k=new T.Color(),p=domeG.attributes.position,q=domeG.attributes.color;
  for(let i=0;i<p.count;i++){const y=p.getY(i)/140;k.copy(mid).lerp(y>0?top:low,min(1,abs(y)*1.5));q.setXYZ(i,k.r,k.g,k.b)}q.needsUpdate=true;   // bright at the horizon
  clouds.forEach((m,i)=>m.material.color.set(c.cloud[i%2]));drawDial();
}
export const turnHands=()=>handsNow().forEach((h,i)=>SETS[worn].hands[i].rotation.y=-h.a);

/* The floor in 26 pieces, for when a clock breaks */
const shards=[];
for(const [r0,r1] of[[.01,12],[12,R]])for(let i=0;i<13;i++){
  const a=(i+.5)/13*2*PI,m=(r0+r1)/2,g=new T.RingGeometry(r0,r1,6,1,i/13*2*PI,2*PI/13),p=g.attributes.position;
  for(let j=0;j<p.count;j++)g.attributes.uv.setXY(j,p.getX(j)/R/2+.5,p.getY(j)/R/2+.5);
  g.rotateX(-PI/2);const x=cos(a)*m,z=-sin(a)*m;g.translate(-x,0,-z);
  const o=new T.Mesh(g,paving);o.visible=false;scene.add(o);shards.push({o,x,z,wait:rnd(0,.35)+(r0>1?.25:0),rx:rnd(-1.6,1.6),rz:rnd(-1.6,1.6),v:rnd(.5,2)});
}
/* The clock `t` seconds after it starts to break; 0 puts it back together */
let broken=false;
export function crumble(t){
  if(!t&&!broken)return;broken=t>0;floor.visible=!t;const s=SETS[worn],sink=max(0,t-.35)**2*9;
  s.island.position.y=-sink;for(const h of s.hands){h.position.y=-sink*.8;h.rotation.z=sink*.02}
  for(const p of shards){const u=max(0,t-p.wait);p.o.visible=broken;p.o.position.set(p.x*(1+u*.12*p.v),-u*u*13,p.z*(1+u*.12*p.v));p.o.rotation.set(p.rx*u,0,p.rz*u)}
}
export const mark=new T.Mesh(new T.RingGeometry(2,2.35,32),new T.MeshBasicMaterial({color:BL}));mark.rotation.x=-PI/2;mark.position.y=.03;scene.add(mark);

/* ---------- instanced pools ---------- */
export const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),V=new T.Vector3(),S=new T.Vector3(),K=new T.Color();
export function inst(geo,mat,n,shadow){
  const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.castShadow=!!shadow;m.count=0;m.setColorAt(0,K.set(0xffffff));scene.add(m);
  return{n,m,i:0,put(x,y,z,rx,ry,rz,sx,sy,sz,col){if(this.i>=n)return;m.setMatrixAt(this.i,M.compose(V.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S.set(sx,sy,sz)));if(col)m.setColorAt(this.i,col);this.i++},
    end(){m.count=this.i;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;this.i=0}};
}
const warnMat=new T.MeshBasicMaterial({transparent:true,opacity:.26,depthWrite:false}),warnMat2=new T.MeshBasicMaterial({transparent:true,opacity:.75,depthWrite:false});
const waveMat=new T.MeshBasicMaterial({transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
export const basic=new T.MeshBasicMaterial(), I={
  spark:inst(box(1,1,1),basic,360), junk:inst(box(1,1,1),new T.MeshLambertMaterial(),200,true),
  beam:inst(box(1,1,1),basic,90), bolt:inst(new T.OctahedronGeometry(1),basic,160), ember:inst(new T.OctahedronGeometry(.32),basic,60),
  // warnings on the floor, and the shockwaves that cross it
  lane:inst(new T.PlaneGeometry(1,1).rotateX(-PI/2),warnMat,40), disc:inst(new T.CircleGeometry(1,40).rotateX(-PI/2),warnMat,50),
  ice:inst(merge([[box(1.7,1.9,1.7,.28),0xbfe4ff],[box(1.2,1.2,1.2,.2),0xe6f7ff,[.3,.55,.2],[.4,.5,.2]],[box(.9,1.1,.9,.2),0x9ccdf0,[-.5,-.5,.45],[.3,.2,.6]]],.2),lam,40,true),
  rim:inst(new T.RingGeometry(.93,1,48).rotateX(-PI/2),warnMat2,50), wave:inst(new T.CylinderGeometry(1,1,1,56,1,true),waveMat,16),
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

/* ---------- the clock hands ---------- */
/* Each hand of this clock: its angle, which way it turns (1 is clockwise) and how far it reaches */
export function handsNow(){const t=(G.toll-1+(1-G.tt/TOLL))*2*PI*(G.L.quick?2:1);return CLOCKS[G.clock].hands.map(h=>({...h,a:t*h.dir*(h.sp||1)}))}
/* The hand touching `o`, if one is. `push` is the way it shoves, `out` along it */
export function handHit(o){
  const r=hypot(o.x,o.z);if(r<2||o.y>1||o.y<-.5)return null;
  const h=handsNow().find(h=>r<h.reach&&abs(angd(atan2(o.x,-o.z),h.a))*r<tune.hand);if(!h)return null;
  const c=cos(h.a),s=sin(h.a);return{shove:(push,out)=>[c*h.dir*push+s*out,s*h.dir*push-c*out]};
}
dress();
