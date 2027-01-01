// Sound: generated here, unless there's a recording of the same name in src/sounds (see the README).
// Browsers allow it only after a click or key, so audio() starts it.
import {max, random, rnd} from './util.js';
import {G} from './state.js';

let ac=null,out=null,mute=false,noise;
try{mute=localStorage.getItem('toll-mute')==='1'}catch{}
export function audio(){load();if(ac){ac.resume();return}try{ac=new(window.AudioContext||webkitAudioContext)();out=ac.createGain();out.gain.value=mute?0:.5;out.connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=random()*2-1}catch{ac=null}}
function tone(f,f2,t,v,type='sine',at=0){if(!ac||G.attract)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(max(20,f2),n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(g).connect(out);o.start(n);o.stop(n+t)}
function hiss(f,f2,t,v,q=1){if(!ac||G.attract)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime;s.buffer=noise;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,n);b.frequency.exponentialRampToValueAtTime(f2,n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);s.connect(b).connect(g).connect(out);s.start(n,random()*.4);s.stop(n+t)}
const last={},once=(k,ms,f)=>{const n=performance.now();if(n-(last[k]||0)>ms){last[k]=n;f()}};
export const snd={slash:()=>hiss(1200,4200,.16,.5,2),clang:()=>once('c',40,()=>{tone(rnd(900,1300),500,.12,.16,'square');hiss(3000,900,.08,.4)}),gun:()=>{hiss(900,80,.35,1.3,.6);tone(160,35,.3,.8,'triangle')},boom:()=>once('b',60,()=>{hiss(400,50,.5,1.3,.6);tone(90,25,.5,.8)}),
  block:()=>once('k',50,()=>{tone(1900,1500,.14,.22,'triangle');hiss(5000,2500,.06,.3)}),chime:()=>once('i',80,()=>{tone(392,388,1.1,.35);tone(1050,1040,.7,.16)}),ready:()=>once('r',120,()=>tone(180,420,.4,.14,'sawtooth')),
  hurt:()=>tone(220,70,.25,.5,'sawtooth'),heal:()=>once('h',50,()=>tone(700,1200,.12,.12)),dash:()=>hiss(500,2200,.2,.35),jump:()=>once('j',80,()=>{tone(220,520,.14,.18,'triangle');hiss(400,1600,.12,.18,1.5)}),dry:()=>tone(300,200,.06,.15,'square'),swat:()=>tone(1500,2400,.15,.2,'triangle'),
  shatter:()=>once('s',45,()=>{hiss(5200,1400,.22,.55,1.2);for(const f of[2100,2900,3700])tone(f*rnd(.9,1.1),f*.8,rnd(.08,.2),.07,'triangle',rnd(0,.05))}),
  bell:()=>[[1,.5,4],[2,.3,3],[2.4,.28,2.6],[3,.18,2],[4.5,.12,1.2],[5.33,.08,.8]].forEach(([m,v,t])=>tone(98*m,97*m,t,v))};

/* ---------- recordings, played with howler.js ---------- */
const files=import.meta.glob('./sounds/*.{mp3,ogg,m4a,wav}',{eager:true,query:'?url',import:'default'});
let music=null,player=null,loading=false;
async function load(){
  if(loading||!Object.keys(files).length)return;loading=true;
  const {Howl,Howler}=await import('howler');player=Howler;Howler.mute(mute);
  for(const path in files){const [,name,format]=path.match(/([^/]+)\.(\w+)$/),src=files[path];
    if(name==='music'){music=new Howl({src,format,loop:true,volume:.35});continue}
    const made=snd[name];if(!made){console.warn(`src/sounds/${name}.${format}: no sound in 13 has that name`);continue}
    const h=new Howl({src,format,volume:.7});
    snd[name]=()=>{if(h.state()!=='loaded')made();else if(!G.attract)once('rec '+name,40,()=>h.play())}}
}
/* Music plays during a run, and waits while it's paused */
export function stepMusic(){if(!music)return;const on=!G.attract&&!G.paused;if(on!==music.playing())on?music.state()==='loaded'&&music.play():music.pause()}
/* Turns the sound off or on; returns whether it is now muted */
export const isMuted=()=>mute;
export function toggleMute(){mute=!mute;try{localStorage.setItem('toll-mute',mute?'1':'0')}catch{}player?.mute(mute);if(out)out.gain.value=mute?0:.5;return mute}
