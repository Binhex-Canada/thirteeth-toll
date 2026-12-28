import * as T from 'three';

/* ---------- setup ---------- */
const $=id=>document.getElementById(id), {sin,cos,abs,min,max,PI,hypot,atan2,random}=Math;
const rnd=(a,b)=>a+random()*(b-a), clamp=(v,a,b)=>max(a,min(b,v)), angd=(a,b)=>atan2(sin(a-b),cos(a-b));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R=24, TOLL=15, SKY=0xe2875a;
const ren=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
document.body.prepend(ren.domElement);
let dpr=min(devicePixelRatio||1,2);
ren.shadowMap.enabled=true;
const scene=new T.Scene(); scene.background=new T.Color(SKY); scene.fog=new T.Fog(SKY,26,86);
const cam=new T.PerspectiveCamera(50,1,.1,160);
scene.add(new T.HemisphereLight(0xffd9b8,0x5a2440,1.7));
const sun=new T.DirectionalLight(0xffe3b5,2.6); sun.position.set(-16,26,-10); sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:70}); sun.shadow.bias=-.002;
scene.add(sun);
function size(){const w=innerWidth,h=innerHeight;ren.setPixelRatio(dpr);ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',()=>{size();ren.render(scene,cam)}); size();

/* Merge simple shapes into one vertex-coloured geometry: [geometry,colour,[x,y,z],[rx,ry,rz]] */
function merge(parts){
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
const box=(x,y,z)=>new T.BoxGeometry(x,y,z), cyl=(a,b,h,n=8)=>new T.CylinderGeometry(a,b,h,n), cone=(r,h,n=6)=>new T.ConeGeometry(r,h,n);
const lam=new T.MeshLambertMaterial({vertexColors:true});
const BR=0xd99a45,DK=0x3a1a2b,IV=0xf3e4cf,RD=0xd8321f,ST=0x7d6673,GL=0xffd84a,BL=0xc4f6ff;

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
const clouds=[];
for(let i=0;i<14;i++){const m=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:i%2?0xeea072:0xf4b588}));const a=i/14*2*PI;m.position.set(cos(a)*rnd(30,52),rnd(-19,-12),sin(a)*rnd(30,52));m.scale.set(rnd(8,14),rnd(2,4),rnd(6,10));scene.add(m);clouds.push(m)}
const hand=new T.Group();scene.add(hand); // points along -z at angle 0
{const m=new T.Mesh(merge([[box(.7,.5,17),BR,[0,.55,-9]],[cone(1.3,4,4),BR,[0,.55,-19.5],[-PI/2,PI/4,0]],[box(.26,.2,16.6),0xfff0b8,[0,.86,-9]],[cyl(1.5,1.9,.5,13),BR,[0,.25,0]],[cyl(.8,.8,.5,13),0xfff0b8,[0,.5,0]]]),lam);m.castShadow=true;hand.add(m)}
const mark=new T.Mesh(new T.RingGeometry(2,2.35,32),new T.MeshBasicMaterial({color:BL}));mark.rotation.x=-PI/2;mark.position.y=.03;scene.add(mark);

/* ---------- instanced pools ---------- */
const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),V=new T.Vector3(),S=new T.Vector3(),K=new T.Color();
function inst(geo,mat,n,shadow){
  const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.castShadow=!!shadow;m.count=0;m.setColorAt(0,K.set(0xffffff));scene.add(m);
  return{n,m,i:0,put(x,y,z,rx,ry,rz,sx,sy,sz,col){if(this.i>=n)return;m.setMatrixAt(this.i,M.compose(V.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S.set(sx,sy,sz)));if(col)m.setColorAt(this.i,col);this.i++},
    end(){m.count=this.i;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;this.i=0}};
}
const basic=new T.MeshBasicMaterial(), I={
  spark:inst(box(1,1,1),basic,360), junk:inst(box(1,1,1),new T.MeshLambertMaterial(),200,true),
  beam:inst(box(1,1,1),basic,90), bolt:inst(new T.OctahedronGeometry(1),basic,120), ember:inst(new T.OctahedronGeometry(.32),basic,60),
};
/* Enemy models, all facing +z */
const KIND={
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

/* ---------- hero ---------- */
const hero=new T.Group(),mesh=(p,y=0)=>{const m=new T.Mesh(merge(p),lam);m.castShadow=true;m.position.y=y;hero.add(m);return m};
scene.add(hero);
mesh([[box(.85,.95,.55),DK,[0,1.35,0]],[box(.9,.2,.6),BR,[0,.95,0]],[cyl(.27,.3,.5,8),IV,[0,2.08,0]],[cone(.46,.85,7),RD,[0,2.4,-.1],[-.28,0,0]],[box(.42,.1,.1),BL,[0,2.08,.27]],[new T.SphereGeometry(.32,6,4),BR,[.55,1.72,0]],[new T.SphereGeometry(.28,6,4),RD,[-.55,1.72,0]]]);
const cape=mesh([[cone(.75,1.7,5),RD,[0,-.75,-.12]]],1.95), legL=mesh([[box(.28,.9,.34),0x241019,[-.22,-.42,0]]],.9), legR=mesh([[box(.28,.9,.34),0x241019,[.22,-.42,0]]],.9);
const gun=mesh([[box(.2,.2,.7),DK,[-.55,0,.3]],[cyl(.13,.13,.9,7),BR,[-.55,.05,.95],[PI/2,0,0]],[cyl(.3,.15,.35,8),BR,[-.55,.05,1.5],[PI/2,0,0]]],1.5);
const sword=new T.Group();sword.position.set(.3,1.35,0);hero.add(sword);
sword.add(new T.Mesh(merge([[box(.18,.18,.6),DK,[.25,0,.3]],[box(.7,.14,.14),BR,[.25,0,.65]]]),lam));
const blade=new T.Mesh(merge([[box(.1,.3,2.3),0xffffff,[.25,0,1.85]],[cone(.2,.5,4),0xffffff,[.25,0,3.2],[PI/2,0,0]]]),new T.MeshBasicMaterial({color:BL}));sword.add(blade);
const arcG=new T.RingGeometry(.45,1,30,1,0,1.9);{const c=[];for(let j=0;j<2;j++)for(let i=0;i<=30;i++){const f=(i/30)**2*(j?1:.15);c.push(.2*f,.6*f,.9*f)}arcG.setAttribute('color',new T.Float32BufferAttribute(c,3))}
const arc=new T.Mesh(arcG,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,fog:false}));arc.visible=false;scene.add(arc);
const rings=[...Array(12)].map(()=>{const m=new T.Mesh(new T.RingGeometry(.8,1,36),new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-PI/2;m.visible=false;m.t=0;scene.add(m);return m});

/* ---------- sound ---------- */
let ac=null,out=null,mute=false,noise;
function audio(){if(ac){ac.resume();return}try{ac=new(window.AudioContext||webkitAudioContext)();out=ac.createGain();out.gain.value=mute?0:.5;out.connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=random()*2-1}catch{ac=null}}
function tone(f,f2,t,v,type='sine',at=0){if(!ac||attract)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(max(20,f2),n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(g).connect(out);o.start(n);o.stop(n+t)}
function hiss(f,f2,t,v,q=1){if(!ac||attract)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime;s.buffer=noise;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,n);b.frequency.exponentialRampToValueAtTime(f2,n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);s.connect(b).connect(g).connect(out);s.start(n,random()*.4);s.stop(n+t)}
const last={},once=(k,ms,f)=>{const n=performance.now();if(n-(last[k]||0)>ms){last[k]=n;f()}};
const snd={slash:()=>hiss(1200,4200,.16,.5,2),clang:()=>once('c',40,()=>{tone(rnd(900,1300),500,.12,.16,'square');hiss(3000,900,.08,.4)}),gun:()=>{hiss(900,80,.35,1.3,.6);tone(160,35,.3,.8,'triangle')},boom:()=>once('b',60,()=>{hiss(400,50,.5,1.3,.6);tone(90,25,.5,.8)}),
  hurt:()=>tone(220,70,.25,.5,'sawtooth'),heal:()=>once('h',50,()=>tone(700,1200,.12,.12)),dash:()=>hiss(500,2200,.2,.35),dry:()=>tone(300,200,.06,.15,'square'),swat:()=>tone(1500,2400,.15,.2,'triangle'),
  bell:()=>[[1,.5,4],[2,.3,3],[2.4,.28,2.6],[3,.18,2],[4.5,.12,1.2],[5.33,.08,.8]].forEach(([m,v,t])=>tone(98*m,97*m,t,v))};

/* ---------- laws ---------- */
const LAWS={giant:['Giant steel','Your sword is twice as long'],moon:['Moon weight','Whatever you launch floats'],powder:['Powder hour','Everything you kill explodes'],endless:['Endless shot','Your gun never runs dry'],
  chain:['Chained lightning','Gunshots leap between enemies'],civil:['Civil war','They have turned on each other'],slow:['Cold oil','They slow down, but more arrive'],wave:['Flying edge','Every swing throws a blade']};
const shuffle=a=>{for(let i=a.length;i;){const j=random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- state ---------- */
let P,foes,bolts,embers,sparks,junk,beams,booms,L,order,toll,tt,score,kills,combo,comboT,lastHow,spawnT,stop,shake,time=0,attract=true,botOn=true,running=true,paused=false,over=false,won=false;
function reset(){
  P={x:0,z:8,y:0,vx:0,vz:0,vy:0,kx:0,kz:0,a:PI,hp:100,ammo:3,sw:0,swT:0,swN:0,gT:0,dT:0,dash:0,inv:1,chainT:0,walk:0,hitSet:null,falling:false};
  foes=[];bolts=[];embers=[];sparks=[];junk=[];beams=[];booms=[];score=kills=combo=comboT=0;lastHow='';spawnT=.3;stop=0;shake=0;won=over=false;toll=0;tt=0;
  const k=Object.keys(LAWS);order=[...shuffle([...k]),...shuffle([...k]).slice(0,4)];nextToll();
}
function nextToll(){
  toll++;tt=TOLL;L={};
  if(toll===14&&attract){reset();return}
  if(toll===14){won=true;finish();return}
  const all=toll%13===0,ids=all?Object.keys(LAWS):[order[(toll-1)%12]];
  ids.forEach(k=>L[k]=true);
  const [n,d]=all?['Every law at once','Outlive this and the bell is yours']:LAWS[ids[0]];
  $('ln').textContent=n;$('lt').textContent=d;
  if(!attract){const b=$('ban');b.children[0].textContent=n;b.children[1].textContent='Toll '+toll+' of 13. '+d+'.';b.classList.remove('go');void b.offsetWidth;b.classList.add('go')}
  snd.bell();ring(0,0,26,BL,.9);
  if([4,7,10,13].includes(toll))spawn('abbot');
  const a=toll/13*2*PI;mark.position.set(sin(a)*20.15,.03,-cos(a)*20.15);
}

/* ---------- effects ---------- */
const spark=(x,y,z,n,col,v=9,s=.16)=>{for(let i=0;i<n&&sparks.length<350;i++){const a=rnd(0,2*PI),u=rnd(.2,1)*v;sparks.push({x,y,z,vx:cos(a)*u,vy:rnd(0,1)*v,vz:sin(a)*u,t:rnd(.2,.55),s,col:new T.Color(col)})}};
const scrap=(x,y,z,n,cols,s=.35,kx=0,kz=0)=>{for(let i=0;i<n;i++){if(junk.length>190)junk.shift();junk.push({x,y:y+rnd(0,1),z,vx:rnd(-6,6)+kx*.5,vy:rnd(3,11),vz:rnd(-6,6)+kz*.5,r:rnd(0,6),w:rnd(-12,12),t:rnd(1.2,2.4),s:s*rnd(.5,1.2),col:new T.Color(cols[i%cols.length])})}};
const beam=(x,y,z,x2,y2,z2,col,w=.1,t=.14)=>beams.push({x,y,z,x2,y2,z2,col:new T.Color(col),w,t,t0:t});
function ring(x,z,r,col,t=.35){const m=rings.find(m=>m.t<=0);if(!m)return;m.t=m.t0=t;m.r=r;m.position.set(x,.12,z);m.material.color.set(col);m.visible=true}
const kick=(s,h=0)=>{if(!calm)shake=min(1,shake+s);stop=max(stop,h)};

/* ---------- combat ---------- */
function spawn(kind){
  const k=KIND[kind];let a=rnd(0,2*PI),r=rnd(6,20);if(hypot(sin(a)*r-P.x,cos(a)*r-P.z)<6)a+=PI;
  foes.push({kind,k,id:random(),x:sin(a)*r,z:cos(a)*r,y:16,vy:-6,kx:0,kz:0,a:0,hp:k.hp,st:'walk',t:rnd(.2,1),flash:0,spin:0,lean:0,handT:0});
}
function hit(e,d,kx,kz,up,how){
  if(e.dead)return;const big=e.kind==='abbot',f=big?.12:1;
  e.hp-=d;e.flash=.12;e.kx+=kx*f;e.kz+=kz*f;if(!big){e.vy=max(e.vy,up*(L.moon?1.5:1));e.y=max(e.y,.02);e.st='walk';e.t=rnd(.4,.8);e.spin=rnd(-6,6)}
  spark(e.x,e.y+1.3,e.z,5,how==='sword'?BL:GL);if(e.hp<=0)kill(e,how);
}
function kill(e,how){
  if(e.dead)return;e.dead=true;kills++;const big=e.kind==='abbot';
  combo+=how!==lastHow?2:1;lastHow=how;comboT=3.5;score+=e.k.pts*mult();
  if(e.y>-2)scrap(e.x,e.y+.6,e.z,big?26:7,[IV,BR,RD,DK],big?.9:.42,e.kx,e.kz);
  spark(e.x,e.y+1,e.z,big?40:9,GL,big?16:10,.2);snd.clang();
  if(how==='gun'||big||random()<.06)for(let i=0;i<(big?10:1);i++)embers.push({x:e.x+rnd(-.5,.5)*(big?5:1),z:e.z+rnd(-.5,.5)*(big?5:1),y:1,t:9});
  if(e.kind==='censer'&&how!=='self')booms.push({x:e.x,z:e.z,r:4,t:.1,d:3});
  else if(L.powder&&e.y>-1)booms.push({x:e.x,z:e.z,r:3.4,t:.12,d:2});
  if(big)kick(.8,.14);
}
const mult=()=>min(9,1+(combo/6|0));
function boom(b){
  ring(b.x,b.z,b.r,0xffb04a);spark(b.x,.8,b.z,14,0xffb04a,13,.26);spark(b.x,.8,b.z,8,RD,9,.3);snd.boom();kick(.22);
  for(const e of foes){const dx=e.x-b.x,dz=e.z-b.z,d=hypot(dx,dz)||1;if(d<b.r+e.k.r&&e.y<5)hit(e,b.d,dx/d*13,dz/d*13,8,'blast')}
  if(b.hurt){const dx=P.x-b.x,dz=P.z-b.z,d=hypot(dx,dz)||1;if(d<b.r&&P.y<3)harm(b.hurt,dx/d*14,dz/d*14)}
}
function harm(d,kx=0,kz=0,force){
  if(over||(!force&&(P.inv>0||P.dash>0)))return;
  P.hp-=attract?d*.3:d;P.took=(P.took||0)+d;P.inv=.45;P.kx+=kx;P.kz+=kz;kick(.4,.05);snd.hurt();if(!attract)$('hurt').style.opacity=.9;combo=max(0,combo-6);
  if(P.hp<=0){if(attract){P.hp=100;return}over=true;scrap(P.x,P.y+1,P.z,16,[RD,DK,BR],.4);kick(1,.3);hero.visible=false;setTimeout(finish,900)}
}
function near(range,pref=null){
  let b=null,bd=1e9;for(const e of foes){if(e.dead||e.y<-1||e.y>9)continue;const dx=e.x-P.x,dz=e.z-P.z,d=hypot(dx,dz)-e.k.r;if(d>range)continue;const s=d+(pref===null?0:abs(angd(atan2(dx,dz),pref))*3);if(s<bd){bd=s;b=e}}return b;
}
function slash(){
  if(P.sw>0||P.dash>0)return;
  P.swN=P.chainT>0?(P.swN+1)%3:0;P.swT=P.swN===2?.34:.22;P.sw=P.swT;P.chainT=.6;P.hitSet=new Set();snd.slash();
  const e=near(L.giant?9:6.5,inp.aim??(inp.mag>.2?inp.dir:P.a));
  if(inp.aim!==null)P.a=inp.aim;else if(e)P.a=atan2(e.x-P.x,e.z-P.z);
  const far=e?clamp(hypot(e.x-P.x,e.z-P.z)-e.k.r-1.6,0,4):1;P.kx+=sin(P.a)*far*7;P.kz+=cos(P.a)*far*7;
  if(L.wave)for(const o of P.swN===2?[-1.2,-.6,0,.6,1.2]:[0])bolts.push({x:P.x,z:P.z,y:1.2,vx:sin(P.a+o)*24,vz:cos(P.a+o)*24,t:.7,good:true,wave:new Set(),d:1});
}
function swing(){ // active for the whole swing, each foe hit once
  const spin=P.swN===2,rng=(spin?4.3:3.7)*(L.giant?1.9:1);
  for(const e of foes){
    if(e.dead||P.hitSet.has(e)||e.y>4.5||e.y<-1)continue;const dx=e.x-P.x,dz=e.z-P.z,d=hypot(dx,dz)||1;
    if(d-e.k.r>rng||(!spin&&d>1.4&&abs(angd(atan2(dx,dz),P.a))>1.25))continue;
    P.hitSet.add(e);const f=spin?17:7;hit(e,spin?2:1,dx/d*f,dz/d*f,spin?10:4,'sword');P.ammo=min(6,P.ammo+(P.hitSet.size<3?1:0));kick(spin?.14:.07,spin?.05:.03);
  }
  for(const b of bolts)if(!b.good){const dx=b.x-P.x,dz=b.z-P.z;if(hypot(dx,dz)<rng+.6&&(spin||abs(angd(atan2(dx,dz),P.a))<1.5)){const e=near(30,P.a),a=e?atan2(e.x-b.x,e.z-b.z):P.a;b.good=true;b.vx=sin(a)*30;b.vz=cos(a)*30;b.t=1.5;b.d=3;snd.swat();spark(b.x,1.3,b.z,6,BL)}}
}
function shoot(){
  if(P.gT>0)return;if(P.ammo<=0&&!L.endless){P.gT=.25;snd.dry();return}
  if(!L.endless)P.ammo--;P.gT=L.endless?.2:.36;
  const e=near(15,inp.mag>.2?inp.dir:P.a);if(inp.aim!==null)P.a=inp.aim;else if(e)P.a=atan2(e.x-P.x,e.z-P.z);
  const a=P.a,gx=P.x+sin(a)*1.6,gz=P.z+cos(a)*1.6;P.kx-=sin(a)*7;P.kz-=cos(a)*7;snd.gun();kick(.25,.02);spark(gx,1.5,gz,10,GL,8,.24);
  for(let i=-3;i<4;i++){const b=a+i*.09;beam(gx,1.5,gz,P.x+sin(b)*14,1.2,P.z+cos(b)*14,0xffe9a0,.09,.12)}
  const got=[];
  for(const e of foes){const dx=e.x-P.x,dz=e.z-P.z,d=hypot(dx,dz)||1;if(e.dead||e.y>6||d>14+e.k.r)continue;if(abs(angd(atan2(dx,dz),a))<.3+e.k.r/d){hit(e,d<6?3:2,dx/d*20,dz/d*20,6,'gun');got.push(e)}}
  if(L.chain){const seen=new Set(got);let c=got.slice(0,5);for(let n=0;n<3;n++){const nx=[];for(const s of c){let b=null,bd=8;for(const e of foes){if(e.dead||seen.has(e))continue;const d=hypot(e.x-s.x,e.z-s.z);if(d<bd){bd=d;b=e}}if(b){seen.add(b);nx.push(b);beam(s.x,s.y+1.4,s.z,b.x,b.y+1.4,b.z,BL,.16,.22);hit(b,2,0,0,5,'gun')}}c=nx}}
}
function dash(){
  if(P.dT>0||P.falling)return;P.dash=.17;P.dT=.65;P.inv=max(P.inv,.3);const a=inp.mag>.2?inp.dir:P.a;P.da=a;snd.dash();spark(P.x,.8,P.z,8,BL,5);
}

/* ---------- input ---------- */
const inp={dir:0,mag:0,aim:null,s:false,g:false,d:false},keys={},btn={};let mouse=null,stick=null;
addEventListener('keydown',e=>{if(e.target.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter')&&!$('menu').hidden)return;keys[e.code]=1;if(/Space|Arrow/.test(e.code))e.preventDefault();if(e.code==='KeyP'||e.code==='Escape')pause()});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0;for(const k in btn)btn[k]=0});
addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if($('menu').hidden)e.preventDefault()},{passive:false});
const cvs=ren.domElement;
cvs.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){mouse=[e.clientX,e.clientY];btn[e.button?'g':'s']=1;return}
  if(!stick&&e.clientX<innerWidth*.62){stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};cvs.setPointerCapture(e.pointerId);const s=$('stick').style;s.left=e.clientX+'px';s.top=e.clientY+'px';s.opacity=1}});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mouse=[e.clientX,e.clientY];return}if(stick?.id===e.pointerId){let x=e.clientX-stick.x,y=e.clientY-stick.y;const d=hypot(x,y),f=d>52?52/d:1;stick.dx=x*f/52;stick.dy=y*f/52;$('stick').firstElementChild.style.transform=`translate(${x*f}px,${y*f}px)`}});
const up=e=>{if(e.pointerType==='mouse'){btn[e.button?'g':'s']=0;return}if(stick?.id===e.pointerId){stick=null;$('stick').style.opacity=0;$('stick').firstElementChild.style.transform=''}};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
for(const [id,k] of [['bS','s'],['bG','g'],['bD','d']]){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);btn[k]=1;b.classList.add('dn')});for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,()=>{btn[k]=0;b.classList.remove('dn')})}
const ray=new T.Raycaster(),gp=new T.Plane(new T.Vector3(0,1,0),-1),hp=new T.Vector3();
function readInput(){
  if(botOn){bot();return}
  let x=0,z=0;if(stick){x=stick.dx;z=stick.dy}
  x+=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);z+=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
  inp.mag=min(1,hypot(x,z));if(inp.mag>.05)inp.dir=atan2(x,z);
  inp.s=btn.s||keys.KeyJ;inp.g=btn.g||keys.KeyK;inp.d=btn.d||keys.Space||keys.ShiftLeft;inp.aim=null;
  if(mouse&&!stick){ray.setFromCamera(V.set(mouse[0]/innerWidth*2-1,1-mouse[1]/innerHeight*2,0),cam);if(ray.ray.intersectPlane(gp,hp))inp.aim=atan2(hp.x-P.x,hp.z-P.z)}
}
/* The bot: used for the title screen, "Watch a bot play" and automated tests */
function bot(){
  inp.aim=null;inp.s=inp.g=inp.d=false;const e=near(60),r=hypot(P.x,P.z);inp.mag=0;
  if(e){const dx=e.x-P.x,dz=e.z-P.z,d=hypot(dx,dz)-e.k.r;inp.dir=atan2(dx,dz);inp.mag=d>2?1:0;
    inp.s=d<4.2;inp.g=(P.ammo>2||L.endless)&&d<9&&d>1.5;
    if((e.kind==='censer'||e.kind==='abbot')&&e.st==='wind'){inp.dir+=PI;inp.mag=1;inp.d=d<4}}
  if(P.hp<60&&embers.length){const m=embers.reduce((a,b)=>hypot(a.x-P.x,a.z-P.z)<hypot(b.x-P.x,b.z-P.z)?a:b);inp.dir=atan2(m.x-P.x,m.z-P.z);inp.mag=1}
  if(r>19){inp.dir=atan2(-P.x,-P.z);inp.mag=1}
  const g=angd(atan2(P.x,-P.z),handA());if(g>0&&g*r<2.6&&r>2){inp.dir=atan2(cos(handA()),sin(handA()))+PI;inp.dir=atan2(-cos(handA()),-sin(handA()));inp.mag=1;inp.d=g*r<1.7}
}
const handA=()=>(toll-1+(1-tt/TOLL))*2*PI;

/* ---------- simulation ---------- */
function handHit(o){const r=hypot(o.x,o.z);if(r<2||r>21.4||o.y>1||o.y<-.5)return false;return abs(angd(atan2(o.x,-o.z),handA()))*r<.75}
function step(dt){
  time+=dt;if(stop>0){stop-=dt;dt*=.06}
  tt-=dt;if(tt<=0&&!over)nextToll();if(!running)return;
  if(!over)stepHero(dt);
  const g=L.moon?8:32,slow=L.slow?.5:1;
  // spawning
  spawnT-=dt;const want=min(38,(7+toll*2.2)*(L.slow?1.5:1));
  if(spawnT<=0&&foes.length<want){spawnT=max(.1,.5-toll*.035);const r=random();spawn(r<.58||toll<2?'squire':r<.8?'arbalest':'censer')}
  // foes
  for(const e of foes){
    e.flash-=dt;e.handT-=dt;const big=e.kind==='abbot';
    const air=e.y>0||hypot(e.x,e.z)>R;
    if(air){e.vy-=(e.vy>0?g:max(g,L.moon?8:32))*dt;e.y+=e.vy*dt;e.lean+=e.spin*dt;
      if(e.y<=0&&hypot(e.x,e.z)<=R&&e.y>-1.5){if(e.vy<-14){ring(e.x,e.z,big?5:1.8,big?RD:0xffd9b0,.3);if(big)kick(.6)}e.y=0;e.vy=0;e.lean=e.spin=0}
      if(e.y<-14)kill(e,'edge')}
    e.x+=e.kx*dt;e.z+=e.kz*dt;const f=Math.exp(-(e.y>0?1.6:7)*dt);e.kx*=f;e.kz*=f;
    if(e.handT<=0&&handHit(e)){const a=handA();e.handT=.6;hit(e,big?3:1,cos(a)*17+sin(a)*7,sin(a)*17-cos(a)*7,9,'clock')}
    if(e.dead||e.y>0||e.y<0)continue;
    let q=P,dead=over;
    if(L.civil&&e.id<.65){let bd=1e9;for(const o of foes)if(o!==e&&!o.dead&&o.y<3){const d=hypot(o.x-e.x,o.z-e.z);if(d<bd){bd=d;q=o;dead=false}}}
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
        if(e.kind==='arbalest')bolts.push({x:e.x+sin(e.a)*1.6,z:e.z+cos(e.a)*1.6,y:1.4,vx:sin(e.a)*13,vz:cos(e.a)*13,t:3,good:false,by:e,d:1});
        else if(e.kind==='censer'){kill(e,'self');booms.push({x:e.x,z:e.z,r:3.7,t:0,d:3,hurt:k.dmg})}
        else if(big){const x=e.x+sin(e.a)*3,z=e.z+cos(e.a)*3;ring(x,z,5,RD,.45);kick(.5);snd.boom();scrap(x,0,z,6,[0x633a54],.4);if(hypot(P.x-x,P.z-z)<4.6&&P.y<1.5)harm(k.dmg,sin(e.a)*18,cos(e.a)*18);foes.forEach(o=>{if(o!==e&&hypot(o.x-x,o.z-z)<4.6)hit(o,1,(o.x-x)*4,(o.z-z)*4,9,'blast')})}
        else{if(hypot(P.x-e.x,P.z-e.z)<k.reach+.4&&P.y<1.5&&abs(angd(atan2(P.x-e.x,P.z-e.z),e.a))<1)harm(k.dmg,sin(e.a)*8,cos(e.a)*8);if(L.civil)for(const o of foes)if(o!==e&&hypot(o.x-e.x,o.z-e.z)<k.reach+o.k.r&&abs(angd(atan2(o.x-e.x,o.z-e.z),e.a))<1)hit(o,1,sin(e.a)*9,cos(e.a)*9,5,'traitor')}
      }}
    e.sw=(e.sw||0)-dt;
    const r=hypot(e.x,e.z);if(r>R-.8&&hypot(e.kx,e.kz)<6){e.x*=(R-.8)/r;e.z*=(R-.8)/r}
  }
  for(let i=0;i<foes.length;i++)for(let j=i+1;j<foes.length;j++){const a=foes[i],b=foes[j];if(a.y>1||b.y>1||a.y<0||b.y<0)continue;const dx=b.x-a.x,dz=b.z-a.z,m=a.k.r+b.k.r,d2=dx*dx+dz*dz;if(d2<m*m&&d2>0){const d=Math.sqrt(d2),p=(m-d)/2/d,wa=a.kind==='abbot'?0:1,wb=b.kind==='abbot'?0:1;a.x-=dx*p*wa;a.z-=dz*p*wa;b.x+=dx*p*wb;b.z+=dz*p*wb}}
  // bolts
  for(const b of bolts){const s=b.good?1:slow;b.x+=b.vx*dt*s;b.z+=b.vz*dt*s;b.t-=dt*s;
    if(!b.good&&!over&&P.y<2&&hypot(b.x-P.x,b.z-P.z)<.75&&P.inv<=0&&P.dash<=0){harm(7,b.vx*.4,b.vz*.4);b.t=0}
    if(b.good||L.civil)for(const e of foes){if(e.dead||e===b.by||e.y>3||b.wave?.has(e))continue;if(hypot(b.x-e.x,b.z-e.z)<e.k.r+(b.wave?1.1:.4)){hit(e,b.d,b.vx*.35,b.vz*.35,5,b.wave?'edge wave':'bolt');if(b.wave)b.wave.add(e);else{b.t=0;break}}}}
  for(const b of booms){b.t-=dt;if(b.t<=0&&!b.done){b.done=true;boom(b)}}
  for(const m of embers){m.t-=dt;const dx=P.x-m.x,dz=P.z-m.z,d=hypot(dx,dz)||1e-3;if(!over&&d<5){m.x+=dx/d*14*dt;m.z+=dz/d*14*dt;if(d<.9){m.t=0;P.hp=min(100,P.hp+3);snd.heal();spark(P.x,1.4,P.z,3,0xff7a5c,4)}}}
  const live=a=>a.filter(o=>o.t>0);bolts=live(bolts);embers=live(embers);booms=booms.filter(b=>!b.done);foes=foes.filter(e=>!e.dead);
  for(const s of sparks){s.t-=dt;s.vy-=14*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt}sparks=live(sparks);
  for(const s of junk){s.t-=dt;s.vy-=g*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.r+=s.w*dt;if(s.y<.15&&s.y>-1&&hypot(s.x,s.z)<R){s.y=.15;s.vy=abs(s.vy)*.4;s.vx*=.7;s.vz*=.7;s.w*=.6}}junk=live(junk);
  for(const b of beams)b.t-=dt;beams=live(beams);
  comboT-=dt;if(comboT<=0)combo=0;shake=max(0,shake-dt*2.4);
}
function stepHero(dt){
  readInput();for(const k of['gT','dT','dash','inv','chainT'])P[k]-=dt;
  if(inp.d)dash();if(inp.g)shoot();if(inp.s)slash();
  if(P.sw>0){swing();P.sw-=dt}
  const sp=P.sw>0?4.5:9,tx=P.falling?0:sin(inp.dir)*inp.mag*sp,tz=P.falling?0:cos(inp.dir)*inp.mag*sp,f=1-Math.exp(-14*dt);P.vx+=(tx-P.vx)*f;P.vz+=(tz-P.vz)*f;
  if(P.dash>0){P.x+=sin(P.da)*30*dt;P.z+=cos(P.da)*30*dt;spark(P.x,1,P.z,1,BL,1,.3)}else{P.x+=P.vx*dt;P.z+=P.vz*dt}
  P.x+=P.kx*dt;P.z+=P.kz*dt;const d=Math.exp(-8*dt);P.kx*=d;P.kz*=d;
  if(P.sw<=0&&P.gT<.1){if(inp.mag>.1)P.a+=clamp(angd(inp.dir,P.a),-16*dt,16*dt);else if(inp.aim!==null)P.a=inp.aim}
  P.walk+=hypot(P.vx,P.vz)*dt*1.5;
  const r=hypot(P.x,P.z);if(!P.falling&&r>R-.6&&hypot(P.kx,P.kz)<9){P.x*=(R-.6)/r;P.z*=(R-.6)/r}
  if(P.y>0||r>R+.2||P.falling){P.vy-=(L.moon?14:32)*dt;P.y+=P.vy*dt;if(r>R+.2&&P.y<-.4)P.falling=true;if(P.y<=0&&!P.falling&&r<=R+.2){P.y=0;P.vy=0}}
  if(P.y<-12){Object.assign(P,{x:0,z:4,y:9,vy:0,kx:0,kz:0,falling:false});harm(20,0,0,true);P.inv=1.6}
  if(P.inv<=0&&P.dash<=0&&handHit(P)){const a=handA();harm(10,cos(a)*13+sin(a)*3-P.x*.5,sin(a)*13-cos(a)*3-P.z*.5);P.vy=9;P.y=.02}
}

/* ---------- drawing ---------- */
const white=new T.Color(1,1,1),hot=new T.Color(3,3,3),warn=new T.Color(2.1,1.1,.7),cs=new T.Color(GL),cg=new T.Color(BL),ce=new T.Color(0xff6a4d);
const camP=new T.Vector3(0,14,22),look=new T.Vector3();
function draw(dt){
  hero.position.set(P.x,P.y,P.z);hero.rotation.y=P.a;hero.visible=!over&&!(P.inv>0&&P.dash<=0&&P.inv<.45&&(time*24|0)%2);
  const mv=min(1,hypot(P.vx,P.vz)/8);legL.rotation.x=sin(P.walk)*.9*mv;legR.rotation.x=-legL.rotation.x;cape.rotation.x=.12+mv*.55+(P.dash>0?.6:0)+sin(time*9)*.06;hero.rotation.x=0;
  gun.rotation.x=P.gT>.1?-min(.9,(P.gT-.1)*3.4):.5;blade.scale.setScalar(1);sword.scale.set(1,1,L.giant?2:1);
  if(P.sw>0){const p=1-P.sw/P.swT,e=1-(1-p)**3,sg=P.swN===1?-1:1,span=P.swN===2?2*PI:2.9,a=P.swN===2?e*span:sg*(1.45-e*span);sword.rotation.set(.05,a,0);
    arc.visible=true;const s=4.2*(P.swN===2?1.1:1)*(L.giant?1.9:1);arc.position.set(P.x,P.y+1.25,P.z);const back=P.swN===0?1:-1;arc.scale.set(s,-s*back,s);arc.material.opacity=min(1,P.sw/P.swT*2);
    arc.rotation.set(-PI/2,0,P.a+a-PI/2+1.9*back);
  }else{arc.visible=false;sword.rotation.set(.55,.5,0)}
  for(const e of foes){
    const k=e.k,w=e.st==='wind',p=w?1-e.t/k.wind:0,bob=e.y===0&&e.v?abs(sin(time*9+e.id*9))*.16:0,col=e.flash>0?hot:w&&(time*(e.kind==='censer'?22:12)|0)%2?warn:white,sq=w&&e.kind==='censer'?1+p*.45:1;
    const roll=e.y===0&&e.v?sin(time*9+e.id*9)*.08:0;
    k.b.put(e.x,e.y+bob,e.z,e.lean,e.a,roll,sq,sq,sq,col);
    const ax=w?-p*1.5:e.sw>0?.9:e.kind==='arbalest'?0:-.35;k.a.put(e.x,e.y+bob+k.armY*(e.lean?1:1),e.z,(e.kind==='arbalest'?(w?-.1*p:0):ax)+e.lean,e.a,roll,1,1,1,col);
  }
  for(const s of sparks){const z=s.s*min(1,s.t*4);I.spark.put(s.x,s.y,s.z,s.t*9,s.t*7,0,z,z,z,s.col)}
  for(const s of junk){const z=s.s*min(1,s.t*3);I.junk.put(s.x,s.y,s.z,s.r,s.r*.7,0,z,z*.6,z*1.3,s.col)}
  for(const b of bolts){const a=atan2(b.vx,b.vz);b.wave?I.bolt.put(b.x,b.y,b.z,0,a,0,L.giant?2.6:1.7,.12,.4,cg):I.bolt.put(b.x,b.y,b.z,0,a,0,.24,.24,.8,b.good?cg:cs)}
  for(const m of embers){const z=min(1,m.t);I.ember.put(m.x,.9+sin(time*5+m.x)*.2,m.z,0,time*3,0,z,z*1.4,z,ce)}
  for(const b of beams){const dx=b.x2-b.x,dy=b.y2-b.y,dz=b.z2-b.z,l=hypot(dx,dy,dz)||1,w=b.w*b.t/b.t0;I.beam.put((b.x+b.x2)/2,(b.y+b.y2)/2,(b.z+b.z2)/2,-Math.asin(dy/l),atan2(dx,dz),0,w,w,l,b.col)}
  for(const k in I)I[k].end();for(const k in KIND){KIND[k].b.end();KIND[k].a.end()}
  for(const m of rings)if(m.t>0){m.t-=dt;const p=1-max(0,m.t)/m.t0;m.scale.setScalar(max(.01,m.r*(1-(1-p)**2)));m.material.opacity=(1-p)*.9;m.visible=m.t>0}
  hand.rotation.y=-handA();clouds.forEach((c,i)=>c.position.x+=sin(time*.1+i)*.004);
  const tall=cam.aspect<.8?1.4:1,f=1-Math.exp(-6*dt);
  look.lerp(V.set(P.x*.92,0,P.z*.92-(cam.aspect<.8?-1.5:0)),f);camP.set(look.x,15*tall,look.z+11.5*tall);
  const s=shake*shake*.7;cam.position.set(camP.x+rnd(-s,s),camP.y+rnd(-s,s),camP.z+rnd(-s,s));cam.lookAt(look.x,0,look.z-1);
  ren.render(scene,cam);
}
const pips=$('pips');pips.innerHTML='<i></i>'.repeat(6);let hudKey='';
function hud(){
  const k=[P.hp|0,P.ammo,score,mult(),L.endless].join();$('hurt').style.opacity=max(0,$('hurt').style.opacity-.05);if(k===hudKey)return;hudKey=k;
  $('hp').style.transform=`scaleX(${clamp(P.hp/100,0,1)})`;[...pips.children].forEach((p,i)=>p.className=i<P.ammo||L.endless?'on':'');$('sc').textContent=score.toLocaleString('en');$('mu').textContent=mult()>1?'×'+mult():'';
}

/* ---------- menus and loop ---------- */
let best=0;try{best=+localStorage.getItem('toll-best')||0}catch{}
function start(b){attract=false;botOn=b;audio();$('menu').hidden=true;$('hud').hidden=false;paused=false;reset();document.activeElement?.blur()}
function menu(t,p,go){$('mt').textContent=t;$('mp').textContent=p;$('how').hidden=true;$('go').textContent=go;$('menu').hidden=false;$('hud').hidden=true}
function finish(){
  if(!botOn&&score>best){best=score;try{localStorage.setItem('toll-best',best)}catch{}}
  const who=botOn?'The bot':'You',s=`${who} scored ${score.toLocaleString('en')} and broke ${kills} machines. Best: ${best.toLocaleString('en')}.`;
  menu(won?'The bell is yours':'Silenced at toll '+toll,s,won?'Ring it again':'Try again');attract=true;botOn=true;reset();
}
function pause(){if(attract||over)return;if(paused){$('menu').hidden=true;$('hud').hidden=false;paused=false;return}paused=true;menu('Paused','Toll '+toll+' of 13. Score '+score.toLocaleString('en')+'.','Keep fighting')}
$('go').onclick=()=>paused?pause():start(false);$('bot').onclick=()=>start(true);$('bP').onclick=pause;
$('bM').onclick=()=>{mute=!mute;if(out)out.gain.value=mute?0:.5;$('bM').textContent=mute?'Unmute':'Mute'};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused&&!attract)pause()});
reset();
let prev=performance.now(),slowF=0,auto=true;
function frame(n){
  if(auto)requestAnimationFrame(frame);const raw=(n-prev)/1000,dt=clamp(raw,0,.034);prev=n;
  if(raw>.026&&raw<.2)slowF++;else slowF=max(0,slowF-1);if(slowF>90&&dpr>.8){dpr=max(.8,dpr*.8);slowF=0;size()}
  if(!paused)step(dt);draw(paused?0:dt);hud();
}
requestAnimationFrame(frame);
/* Test switches: freeze the loop, step it by hand, let the bot take the seat */
window.game={freeze(){auto=false},step(s,dt=1/60){for(let t=0;t<s;t+=dt)if(!paused)step(dt)},draw(){draw(1/60);hud()},start,bot(b){botOn=b},toll(n){toll=n-1;nextToll()},get s(){return{toll,score,kills,hp:P.hp|0,foes:foes.length,attract,over,x:P.x,z:P.z,ammo:P.ammo,law:Object.keys(L)}},get P(){return P}};
