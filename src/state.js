// Everything about the run in progress that more than one module changes. laws.js resets it.

export const TOLL=15;            // seconds from one toll to the next
export const G={
  P:null,                        // the hero (see reset() in laws.js)
  foes:[],bolts:[],embers:[],sparks:[],junk:[],beams:[],booms:[],
  L:{},order:[],                 // the laws in force, and the order they come in
  toll:0,tt:0,                   // which toll, and the seconds left in it
  score:0,kills:0,combo:0,comboT:0,lastHow:'',
  spawnT:0,stop:0,shake:0,time:0,
  attract:true,                  // the bot playing behind the title screen
  botOn:true,running:true,paused:false,over:false,won:false,
};
