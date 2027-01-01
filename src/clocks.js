// The clocks, in the order you reach them: how each looks, and what makes it different to fight on.
// Beat all thirteen tolls of one and its floor breaks, dropping you on to the next.

export const CLOCKS=[null,{
  name:'The Brass Clock',
  sky:0xe2875a, dome:[0xc4586a,0xf09a5e,0x8e4058], cloud:[0xeea072,0xf4b588],
  light:[0xffd9b8,0x5a2440,1.7], sun:[0xffe3b5,2.6], edge:[1,.5,.28],
  metal:0xd99a45, dark:0x3a1a2b, under:0x4a2238, lamp:0xffa24a, window:0xffd84a, hand:[0xd99a45,0xb87a34,0xffe2a0], dust:0xe0b8a8, ray:[1,.42,.16],
  spire:[0x6b3449,0x7c3d4b,0x5a2a42], roof:0x8c4a4c,
  dial:{base:'#371a30',edge:['#7a4c63','#6b4058'],slab:['#5b334d','#633a54','#522b45','#694059','#5e3650'],stain:['#2a0f1f12','#ffd9b807'],crack:'#2a0f1fb0',
    groove:'#2a0f1fcc',inlay:'#c98a3a',shine:'#ffd58a',star:['#d99a451c','#2a0f1f30'],num:['#ffdc98','#e0a552']},
  hands:[{dir:1,reach:21.4}], slip:0, ice:false, crowd:7, early:0, boss:'abbot',
  laws:['giant','moon','powder','endless','chain','civil','slow','wave'],
},{
  name:'The Frozen Clock', tip:'The floor slides, a second hand turns the other way, and ice falls on the red marks',
  sky:0x86aed6, dome:[0x33488a,0xa9cdea,0x25396e], cloud:[0x9cc0e2,0xb9d6ee],
  light:[0xc4dcff,0x22346a,1.75], sun:[0xe2f0ff,2.4], edge:[.4,.72,1],
  metal:0x86b8d8, dark:0x16284a, under:0x23406c, lamp:0x74dcff, window:0xc8f0ff, hand:[0xf0b04a,0xc07a2c,0xfff0b0], dust:0xd4ecff, ray:[1,.62,.22],
  spire:[0x46648f,0x5577a4,0x3a547f], roof:0x9cc4e0,
  dial:{base:'#12233f',edge:['#6f9cc4','#4c749e'],slab:['#2f527c','#365c88','#284870','#3d6592','#335680'],stain:['#0c1c3818','#d8f4ff10'],crack:'#c4e8ffa0',
    groove:'#0c1a33cc',inlay:'#86b8d8',shine:'#eefaff',star:['#bfe6ff20','#0c1c3830'],num:['#f0fbff','#a9d4ee']},
  hands:[{dir:1,reach:21.4},{dir:-1,reach:14.6}], slip:1, ice:true, crowd:8, early:2, boss:'abbess',
  laws:['giant','powder','endless','chain','civil','wave','hail','freeze','quick'],
},{
  name:'The Fire Clock', tip:'Your sword burns with flame, fire erupts on the red marks, and the Ashen Archon waits',
  sky:0xc24822, dome:[0x42100a,0xe86428,0x2a0806], cloud:[0xd4582a,0xf08438],
  light:[0xffb078,0x420e08,1.8], sun:[0xffd28a,2.7], edge:[1,.42,.12],
  metal:0xc86424, dark:0x220c0c, under:0x320e0a, lamp:0xff7a22, window:0xffb838, hand:[0xf07824,0x8a2810,0xffe066], dust:0x6e3a28, ray:[1,.36,.08],
  spire:[0x3a1414,0x4e1c16,0x2c0e10], roof:0xa82e18,
  dial:{base:'#1a0808',edge:['#7a2c1c','#5e1e14'],slab:['#3a1412','#441814','#2e0f0e','#4c1c16','#361210'],stain:['#0f04041c','#ff8a3014'],crack:'#ff6e22c8',
    groove:'#120404dd',inlay:'#d47228',shine:'#ffca6a',star:['#ff622026','#14050538'],num:['#ffd27a','#e06a22']},
  hands:[{dir:1,reach:21.4,sp:1.12},{dir:-1,reach:19.2,sp:1.22}], slip:0, ice:false, fire:true, flameSword:true, crowd:9.5, early:3, pace:1.08, boss:'archon',
  laws:['giant','powder','endless','chain','civil','wave','inferno','scorch','wildfire','quick'],
}];
