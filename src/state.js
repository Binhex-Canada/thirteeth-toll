// Everything about the run in progress that more than one module changes. laws.js resets it.

export const TOLL=15;            // seconds from one toll to the next
export const G={
  P:null,                        // the hero (see reset() in laws.js)
  foes:[],bolts:[],embers:[],sparks:[],junk:[],beams:[],booms:[],waves:[],
  L:{},order:[],                 // the laws in force, and the order they come in
  clock:1,toll:0,tt:0,           // which clock, which toll of it, and the seconds left in that
  shift:0,                       // seconds since the clock broke, while you fall to the next; 0 the rest of the time
  ice:[],iceT:0,                 // falling blocks of ice, and the seconds to the next
  fires:[],fireT:0,dashFires:[],   // erupting fire craters and blazing dash trail on the fire clock
  score:0,kills:0,combo:0,comboT:0,lastHow:'',
  spawnT:0,stop:0,shake:0,time:0,
  attract:true,                  // the bot playing behind the title screen
  botOn:true,running:true,paused:false,over:false,won:false,
};

/* The numbers worth trying out while you play: the tuning panel (T) changes these. Reloading brings them back. */
export const tune={
  run:11.5, swing:9, accel:22, stop:30,       // speed running, and while swinging; how fast it builds up and stops
  jump:12.2,
  dash:30, dashTime:.17, dashWait:.5,
  hand:.62,                                   // how close to the clock hand's middle it hits
  slip:1,                                     // how slippery ice is: 0 not at all
  foes:1, foeSpeed:1, harm:1,                 // times the usual number, speed and damage
  glow:.5, outline:true, shade:false, auto:true,   // auto: turn the extras down on a machine that can't keep up
};
