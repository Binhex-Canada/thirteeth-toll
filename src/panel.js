// The tuning panel: sliders for the numbers in `tune`, and a live frame-rate counter. T opens and closes it.
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import Stats from 'three/addons/libs/stats.module.js';
import {G, tune} from './state.js';
import {start} from './ui.js';
import {nextToll} from './laws.js';

const usual={...tune}, gui=new GUI({title:'Tuning (T to close)',width:270}), stats=new Stats();
Object.assign(gui.domElement.style,{left:'14px',right:'auto',top:'auto',bottom:'76px',maxHeight:'calc(100vh - 215px)'});
stats.dom.style.cssText='position:fixed;left:14px;bottom:18px;z-index:1000;cursor:pointer';stats.dom.title='Click for frames a second, or milliseconds a frame';
document.body.append(stats.dom);

const tools={
  copy(){const diff=Object.entries(tune).filter(([k,v])=>v!==usual[k]).map(([k,v])=>k+': '+v).join(', ')||'nothing changed';
    navigator.clipboard?.writeText(diff).then(()=>say('Copied'),()=>prompt('Your changes',diff))},
  /* Advance through the clocks; from earlier clocks this plays the break and the fall, too */
  other(){if(G.shift||G.over||G.paused)return;if(G.attract)start(false,G.clock<3?G.clock+1:1);else if(G.clock<3){G.toll=13;nextToll()}else start(G.botOn,1)},
  reset(){Object.assign(tune,usual);gui.controllersRecursive().forEach(c=>c.updateDisplay())},
};
const copy=gui.add(tools,'copy').name('Copy my changes');gui.add(tools,'reset').name('Back to normal');
gui.add(tools,'other').name('Go to the other clock');
const say=t=>{copy.name(t);setTimeout(()=>copy.name('Copy my changes'),1200)};
const you=gui.addFolder('You'), foes=gui.addFolder('Enemies'), look=gui.addFolder('Picture');
you.add(tune,'run',5,20,.1).name('Run speed');you.add(tune,'swing',3,20,.1).name('Speed while swinging');
you.add(tune,'accel',4,60,1).name('Pick-up');you.add(tune,'stop',4,60,1).name('Stopping');
you.add(tune,'slip',0,1,.05).name('Ice slipperiness');you.add(tune,'jump',6,20,.2).name('Jump');you.add(tune,'dash',10,60,1).name('Dash speed');you.add(tune,'dashTime',.05,.5,.01).name('Dash seconds');you.add(tune,'dashWait',0,2,.05).name('Wait between dashes');
you.add(tune,'harm',0,3,.05).name('Damage you take');you.add(tune,'hand',.2,1.5,.01).name('Clock hand width');
foes.add(tune,'foes',0,1.5,.05).name('How many');foes.add(tune,'foeSpeed',.2,2,.05).name('Speed');
look.add(tune,'glow',0,1.5,.05).name('Glow').listen();look.add(tune,'outline').name('Outline boss and gilded');
look.add(tune,'shade').name('Soft shading (slow)').listen();look.add(tune,'auto').name('Cut back if slow');

// Hand the keys straight back to the game after a click on a switch or button
gui.domElement.addEventListener('click',e=>{if(e.target.closest('button,label,input[type=checkbox]'))document.activeElement?.blur()});

let open=false;
gui.hide();stats.dom.hidden=true;
export function toggle(){open=!open;gui.show(open);stats.dom.hidden=!open;document.activeElement?.blur()}
export const tick=()=>{if(open)stats.update()};
