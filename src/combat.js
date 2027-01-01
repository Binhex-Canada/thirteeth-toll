// Hits, kills and explosions, the sword and the gun, and everything in flight.
import {$, sin, cos, abs, min, max, hypot, atan2, random, rnd, clamp, angd, live} from './util.js';
import {G, tune} from './state.js';
import {CLOCKS} from './clocks.js';
import {BR, DK, IV, RD, GL, BL, spark, scrap, beam, ring, kick} from './world.js';
import {blast, muzzle, motes, often} from './effects.js';
import {hero} from './hero.js';
import {FROST} from './ice.js';
import {snd} from './audio.js';
import {inp} from './input.js';
import {finish} from './ui.js';

export function hit(e,d,kx,kz,up,how){
  if(e.dead)return;const big=e.k.boss,f=big?.12:1;
  if(e.shield>0&&how!=='clock'&&how!=='blast'&&how!=='ice'&&kx*sin(e.a)+kz*cos(e.a)<-.3*hypot(kx,kz)){ // caught on the shield
    e.shield-=d;snd.block();spark(e.x+sin(e.a),e.y+1.5,e.z+cos(e.a),7,GL,8);e.kx+=kx*.25;e.kz+=kz*.25;
    if(e.shield<=0){scrap(e.x+sin(e.a),e.y+1,e.z+cos(e.a),8,[RD,BR],.5,kx,kz);kick(.2,.05);e.st='daze';e.t=1.1}
    return}
  const solid=e.st==='ice';if(solid){d*=2;scrap(e.x,e.y+1,e.z,5,FROST,.35,kx,kz);snd.shatter()}   // frozen through: it breaks
  const flame=CLOCKS[G.clock].flameSword&&(how==='sword'||how==='edge wave');
  if(flame){e.burn=max(e.burn||0,2.2);e.burnT=e.burnT??.85;motes(e.x,e.y+1.3,e.z,5,0xff7a22,2.6,.6,2,.32)}
  e.hp-=d;e.flash=.12;e.kx+=kx*f;e.kz+=kz*f;if(!big){e.vy=max(e.vy,up*(G.L.moon?1.5:1));e.y=max(e.y,.02);e.st='walk';e.t=rnd(.4,.8);e.spin=rnd(-6,6);
    if(G.L.freeze&&!solid&&(how==='sword'||how==='edge wave')){e.st='ice';e.t=2.2;motes(e.x,e.y+1.2,e.z,6,0xbfe8ff,1.5,.7,1.5)}}
  spark(e.x,e.y+1.3,e.z,5,flame?0xff7a22:how==='sword'?BL:GL);if(e.hp<=0)kill(e,how);
}
export function kill(e,how){
  if(e.dead)return;e.dead=true;G.kills++;const big=e.k.boss;
  G.combo+=how!==G.lastHow?2:1;G.lastHow=how;G.comboT=3.5;G.score+=e.pts*mult();
  if(e.y>-2)scrap(e.x,e.y+.6,e.z,big?26:7,[IV,BR,RD,DK],big?.9:.42,e.kx,e.kz);
  spark(e.x,e.y+1,e.z,big?40:9,GL,big?16:10,.2);snd.clang();
  if(CLOCKS[G.clock].fire&&e.burn>0){G.P.ammo=min(6,G.P.ammo+1);spark(G.P.x,G.P.y+1.4,G.P.z,5,0xff8a22,5,.18)}
  if(how==='gun'||big||random()<.06)for(let i=0;i<(big?10:1);i++)G.embers.push({x:e.x+rnd(-.5,.5)*(big?5:1),z:e.z+rnd(-.5,.5)*(big?5:1),y:1,t:9});
  if(e.kind==='censer'&&how!=='self')G.booms.push({x:e.x,z:e.z,r:4,t:.1,d:3});
  else if(G.L.wildfire&&e.burn>0&&e.y>-1){G.booms.push({x:e.x,z:e.z,r:3.6,t:.08,d:2,fire:true})}
  else if(G.L.powder&&e.y>-1)G.booms.push({x:e.x,z:e.z,r:3.4,t:.12,d:2});
  if(big){kick(.8,.14);blast(e.x,e.z,6);motes(e.x,1.5,e.z,60,GL,9,2,7,.6)}else if(e.gilt)motes(e.x,1.2,e.z,14,GL,5,.6,3)
}
export const mult=()=>min(9,1+(G.combo/6|0));
function boom(b){
  ring(b.x,b.z,b.r,0xffb04a);blast(b.x,b.z,b.r);spark(b.x,.8,b.z,14,0xffb04a,13,.26);spark(b.x,.8,b.z,8,RD,9,.3);snd.boom();kick(.22);
  for(const e of G.foes){const dx=e.x-b.x,dz=e.z-b.z,d=hypot(dx,dz)||1;if(d<b.r+e.k.r&&e.y<5){if(b.fire)e.burn=max(e.burn||0,3.2);hit(e,b.d,dx/d*13,dz/d*13,8,'blast')}}
  if(b.hurt){const dx=G.P.x-b.x,dz=G.P.z-b.z,d=hypot(dx,dz)||1;if(d<b.r&&G.P.y<3)harm(b.hurt,dx/d*14,dz/d*14)}
}
export function harm(d,kx=0,kz=0,force){
  if(G.over||(!force&&(G.P.inv>0||G.P.dash>0)))return;d*=tune.harm;
  G.P.hp-=G.attract?d*.3:d;G.P.took=(G.P.took||0)+d;G.P.inv=.45;G.P.kx+=kx;G.P.kz+=kz;kick(.4,.05);snd.hurt();if(!G.attract)$('hurt').style.opacity=.9;G.combo=max(0,G.combo-6);
  if(G.P.hp<=0){if(G.attract){G.P.hp=100;return}G.over=true;scrap(G.P.x,G.P.y+1,G.P.z,16,[RD,DK,BR],.4);kick(1,.3);hero.visible=false;setTimeout(finish,900)}
}
export function near(range,pref=null){
  let b=null,bd=1e9;for(const e of G.foes){if(e.dead||e.y<-1||e.y>9)continue;const dx=e.x-G.P.x,dz=e.z-G.P.z,d=hypot(dx,dz)-e.k.r;if(d>range)continue;const s=d+(pref===null?0:abs(angd(atan2(dx,dz),pref))*3);if(s<bd){bd=s;b=e}}return b;
}
export function slash(){
  if(G.P.sw>0||G.P.dash>0)return;
  G.P.swN=G.P.chainT>0?(G.P.swN+1)%3:0;G.P.swT=G.P.swN===2?.34:.22;G.P.sw=G.P.swT;G.P.chainT=.6;G.P.hitSet=new Set();snd.slash();
  const e=near(G.L.giant?9:6.5,inp.aim??(inp.mag>.2?inp.dir:G.P.a));
  if(inp.aim!==null)G.P.a=inp.aim;else if(e)G.P.a=atan2(e.x-G.P.x,e.z-G.P.z);
  // step in to reach a foe, but never against the way you're running
  const run=inp.mag>.2,back=run&&cos(inp.dir-G.P.a)<.2,far=back?0:e?clamp(hypot(e.x-G.P.x,e.z-G.P.z)-e.k.r-1.6,0,4):run?0:.6;G.P.kx+=sin(G.P.a)*far*7;G.P.kz+=cos(G.P.a)*far*7;
  if(G.L.wave)for(const o of G.P.swN===2?[-1.2,-.6,0,.6,1.2]:[0])G.bolts.push({x:G.P.x,z:G.P.z,y:1.2,vx:sin(G.P.a+o)*24,vz:cos(G.P.a+o)*24,t:.7,good:true,wave:new Set(),d:1});
}
export function swing(){ // active for the whole swing, each foe hit once
  const spin=G.P.swN===2,rng=(spin?4.3:3.7)*(G.L.giant?1.9:1);
  for(const e of G.foes){
    if(e.dead||G.P.hitSet.has(e)||e.y>4.5||e.y<-1)continue;const dx=e.x-G.P.x,dz=e.z-G.P.z,d=hypot(dx,dz)||1;
    if(d-e.k.r>rng||(!spin&&d>1.4&&abs(angd(atan2(dx,dz),G.P.a))>1.25))continue;
    G.P.hitSet.add(e);const f=spin?17:7;hit(e,spin?2:1,dx/d*f,dz/d*f,spin?10:4,'sword');G.P.ammo=min(6,G.P.ammo+(G.P.hitSet.size<3?1:0));kick(spin?.14:.07,spin?.05:.03);
  }
  for(const b of G.bolts)if(!b.good){const dx=b.x-G.P.x,dz=b.z-G.P.z;if(hypot(dx,dz)<rng+.6&&(spin||abs(angd(atan2(dx,dz),G.P.a))<1.5)){const e=near(30,G.P.a),a=e?atan2(e.x-b.x,e.z-b.z):G.P.a;b.good=true;b.vx=sin(a)*30;b.vz=cos(a)*30;b.t=1.5;b.d=3;snd.swat();spark(b.x,1.3,b.z,6,BL)}}
}
export function shoot(){
  if(G.P.gT>0)return;if(G.P.ammo<=0&&!G.L.endless){G.P.gT=.25;snd.dry();return}
  if(!G.L.endless)G.P.ammo--;G.P.gT=G.L.endless?.2:.36;
  const e=near(15,inp.mag>.2?inp.dir:G.P.a);if(inp.aim!==null)G.P.a=inp.aim;else if(e)G.P.a=atan2(e.x-G.P.x,e.z-G.P.z);
  const a=G.P.a,gx=G.P.x+sin(a)*1.6,gz=G.P.z+cos(a)*1.6;G.P.kx-=sin(a)*2.5;G.P.kz-=cos(a)*2.5;snd.gun();muzzle(gx,gz,a);kick(.25,.02);spark(gx,1.5,gz,10,GL,8,.24);
  for(let i=-3;i<4;i++){const b=a+i*.09;beam(gx,1.5,gz,G.P.x+sin(b)*14,1.2,G.P.z+cos(b)*14,0xffe9a0,.09,.12)}
  const got=[];
  for(const e of G.foes){const dx=e.x-G.P.x,dz=e.z-G.P.z,d=hypot(dx,dz)||1;if(e.dead||e.y>6||d>14+e.k.r)continue;if(abs(angd(atan2(dx,dz),a))<.3+e.k.r/d){hit(e,d<6?3:2,dx/d*20,dz/d*20,6,'gun');got.push(e)}}
  if(G.L.chain){const seen=new Set(got);let c=got.slice(0,5);for(let n=0;n<3;n++){const nx=[];for(const s of c){let b=null,bd=8;for(const e of G.foes){if(e.dead||seen.has(e))continue;const d=hypot(e.x-s.x,e.z-s.z);if(d<bd){bd=d;b=e}}if(b){seen.add(b);nx.push(b);beam(s.x,s.y+1.4,s.z,b.x,b.y+1.4,b.z,BL,.16,.22);motes(b.x,b.y+1.2,b.z,5,BL,2,.5,2.5);hit(b,2,0,0,5,'gun')}}c=nx}}
}
/* Bolts, bombs and embers, then clear away whatever is finished */
export function stepShots(dt,slow){
  // bolts
  for(const b of G.bolts){const s=b.good?1:slow;b.x+=b.vx*dt*s;b.z+=b.vz*dt*s;b.t-=dt*s;if(b.wave&&often(45,dt))motes(b.x,b.y,b.z,1,BL,.6,1.2,.6,.4);
    if(!b.good&&!G.over&&G.P.y<2&&hypot(b.x-G.P.x,b.z-G.P.z)<.75&&G.P.inv<=0&&G.P.dash<=0){harm(7,b.vx*.4,b.vz*.4);b.t=0}
    if(b.good||G.L.civil)for(const e of G.foes){if(e.dead||e===b.by||e.y>3||b.wave?.has(e))continue;if(hypot(b.x-e.x,b.z-e.z)<e.k.r+(b.wave?1.1:.4)){hit(e,b.d,b.vx*.35,b.vz*.35,5,b.wave?'edge wave':'bolt');if(b.wave)b.wave.add(e);else{b.t=0;break}}}}
  for(const w of G.waves){w.r+=w.v*slow*dt; // shockwaves: dash through, or be in the air
    const on=o=>abs(hypot(o.x-w.x,o.z-w.z)-w.r)<.55&&!w.done.has(o);
    if(!G.over&&on(G.P)&&G.P.y<.8&&G.P.inv<=0&&G.P.dash<=0){w.done.add(G.P);const d=hypot(G.P.x-w.x,G.P.z-w.z)||1;harm(w.dmg,(G.P.x-w.x)/d*9,(G.P.z-w.z)/d*9)}
    if(G.L.civil)for(const e of G.foes)if(e!==w.by&&!e.dead&&e.y<1&&on(e)){w.done.add(e);const d=hypot(e.x-w.x,e.z-w.z)||1;hit(e,1,(e.x-w.x)/d*9,(e.z-w.z)/d*9,7,'traitor')}}
  G.waves=G.waves.filter(w=>w.r<w.far);
  for(const b of G.booms){b.t-=dt;if(b.t<=0&&!b.done){b.done=true;boom(b)}}
  for(const m of G.embers){m.t-=dt;const dx=G.P.x-m.x,dz=G.P.z-m.z,d=hypot(dx,dz)||1e-3;if(!G.over&&d<5){m.x+=dx/d*14*dt;m.z+=dz/d*14*dt;if(d<.9){m.t=0;G.P.hp=min(100,G.P.hp+3);snd.heal();spark(G.P.x,1.4,G.P.z,3,0xff7a5c,4)}}}
  G.bolts=live(G.bolts);G.embers=live(G.embers);G.booms=G.booms.filter(b=>!b.done);G.foes=G.foes.filter(e=>!e.dead);
}
