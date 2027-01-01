// Keyboard, mouse and touch, read into `inp` once a step. The bot writes to `inp` too.
import * as T from 'three';
import {$, min, hypot, atan2} from './util.js';
import {G} from './state.js';
import {ren, cam, V} from './world.js';
import {bot} from './bot.js';
import {pause, flipMute} from './ui.js';

export const inp={dir:0,mag:0,aim:null,s:false,g:false,d:false,j:false},keys={},btn={};let mouse=null,stick=null;
export const typing=e=>$('about').open||$('lic').open||!!e.target.matches?.('input:not([type=checkbox])');     // into the tuning panel, or reading About/License
addEventListener('keydown',e=>{if(typing(e))return;if(e.target.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter')&&!$('menu').hidden)return;keys[e.code]=1;if(/Space|Arrow/.test(e.code))e.preventDefault();if(e.code==='KeyP'||e.code==='Escape')pause();if(e.code==='KeyM'&&!e.repeat&&!e.metaKey&&!e.ctrlKey)flipMute()});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0;for(const k in btn)btn[k]=0});
addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if($('menu').hidden)e.preventDefault()},{passive:false});
const cvs=ren.domElement;
cvs.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){mouse=[e.clientX,e.clientY];btn[e.button?'g':'s']=1;return}
  if(!stick&&e.clientX<innerWidth*.62){stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};cvs.setPointerCapture(e.pointerId);const s=$('stick').style;s.left=e.clientX+'px';s.top=e.clientY+'px';s.opacity=1}});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mouse=[e.clientX,e.clientY];return}if(stick?.id===e.pointerId){let x=e.clientX-stick.x,y=e.clientY-stick.y;const d=hypot(x,y),f=d>52?52/d:1;stick.dx=x*f/52;stick.dy=y*f/52;$('stick').firstElementChild.style.transform=`translate(${x*f}px,${y*f}px)`}});
const up=e=>{if(e.pointerType==='mouse'){btn[e.button?'g':'s']=0;return}if(stick?.id===e.pointerId){stick=null;$('stick').style.opacity=0;$('stick').firstElementChild.style.transform=''}};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
for(const [id,k] of [['bS','s'],['bG','g'],['bD','d'],['bJ','j']]){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);btn[k]=1;b.classList.add('dn')});for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,()=>{btn[k]=0;b.classList.remove('dn')})}
const ray=new T.Raycaster(),gp=new T.Plane(new T.Vector3(0,1,0),-1),hp=new T.Vector3();
export function readInput(){
  if(G.botOn){bot();return}
  let x=0,z=0;if(stick){x=stick.dx;z=stick.dy}
  x+=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);z+=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
  inp.mag=min(1,hypot(x,z));if(inp.mag>.05)inp.dir=atan2(x,z);
  inp.s=btn.s||keys.KeyJ;inp.g=btn.g||keys.KeyK;inp.j=btn.j||keys.Space;inp.d=btn.d||keys.ShiftLeft||keys.ShiftRight;inp.aim=null;
  if(mouse&&!stick){ray.setFromCamera(V.set(mouse[0]/innerWidth*2-1,1-mouse[1]/innerHeight*2,0),cam);if(ray.ray.intersectPlane(gp,hp))inp.aim=atan2(hp.x-G.P.x,hp.z-G.P.z)}
}
