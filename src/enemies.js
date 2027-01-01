// The clockwork: what each kind is made of, how it arrives, and what it does.
import * as T from 'three';
import {sin, cos, abs, min, max, PI, hypot, atan2, random, rnd, clamp, angd} from './util.js';
import {G, tune} from './state.js';
import {CLOCKS} from './clocks.js';
import {drop} from './ice.js';
import {erupt} from './fire.js';
import {R, merge, box, cyl, cone, lam, BR, DK, IV, RD, GL, inst, stars, scrap, spark, ring, kick, handHit} from './world.js';
import {dust, motes} from './effects.js';
import {snd} from './audio.js';
import {hit, kill, harm} from './combat.js';

const EYE=[0xffc23a,2.4], HOT=[0xff7a2a,2.4], STEEL=0xb9a7a6, PURPLE=0x7a2a4a, TEAL=0x2f6f72;
const ball=(r,a=7,b=5)=>new T.SphereGeometry(r,a,b), leg=(w,h,col,foot)=>[[box(w,h,w*1.15),DK,[0,-h/2,0]],[box(w*1.15,h*.3,w*1.6),foot||col,[0,-h+h*.15,w*.2]]];
// Small brass clockwork wind-up key on a knight's back (merges into the body mesh, 0 extra draw calls)
const wkey=(y,z,s=1)=>[[cyl(.06*s,.06*s,.38*s,6),BR,[0,y,z-.18*s],[PI/2,0,0]],[cyl(.18*s,.18*s,.07*s,7),BR,[-.17*s,y,z-.38*s],[PI/2,0,0]],[cyl(.18*s,.18*s,.07*s,7),BR,[.17*s,y,z-.38*s],[PI/2,0,0]]];

/* Enemy models, all facing +z.
   geo: the body. arm: what swings, at height armY. leg: one leg from the hip down, `hip` = [out, up]. shield: a warden's */
export const KIND={
  squire:{hp:2,sp:4.6,r:.75,pts:10,wind:.5,reach:2.5,dmg:8,geo:[
    [box(1,.95,.7),IV,[0,1.28,0]],[box(.5,.5,.12),STEEL,[0,1.42,.36]],[box(.9,.16,.76),BR,[0,.88,0]],[box(.5,.6,.12),RD,[0,.66,.36],[.1,0,0]],[box(.5,.5,.12),0xa82218,[0,.68,-.36],[-.1,0,0]],
    [cyl(.36,.42,.62,8),IV,[0,2.08,0]],[cyl(.4,.4,.1,8),BR,[0,1.86,0]],[cone(.36,.26,8),STEEL,[0,2.5,0]],[box(.5,.1,.16),EYE,[0,2.14,.33]],[box(.54,.05,.18),BR,[0,2.22,.34]],[box(.08,.36,.14),BR,[0,2.02,.4]],[cone(.13,.75,4),RD,[0,2.9,-.08],[-.25,0,0]],
    [ball(.36),BR,[-.65,1.65,0]],[ball(.36),BR,[.65,1.65,0]],[cyl(.52,.52,.12,8),RD,[-.88,1.2,.3],[PI/2,0,0]],[cyl(.56,.56,.06,8),BR,[-.88,1.2,.28],[PI/2,0,0]],[cyl(.16,.2,.12,6),BR,[-.88,1.2,.4],[PI/2,0,0]],...wkey(1.38,-.35,.9)],
    arm:[[box(.2,.2,.9),DK,[.7,0,.4]],[box(.1,.36,1.9),0xd9c7b4,[.7,.05,1.75]],[box(.12,.1,1.8),HOT,[.7,-.12,1.75]],[box(.5,.16,.14),BR,[.7,0,.75]],[ball(.12,5,4),BR,[.7,0,-.08]]],armY:1.4,
    leg:leg(.32,.78,DK,BR),hip:[.28,.8]},
  arbalest:{hp:2,sp:3.6,r:.7,pts:15,wind:.75,reach:12,dmg:7,geo:[
    [cone(.82,1.9,8),PURPLE,[0,.95,0]],[cyl(.86,.9,.14,8),BR,[0,.1,0]],[box(.34,1.1,.08),0x9c3a5c,[0,.8,.52],[-.38,0,0]],[cyl(.34,.6,.5,8),0x5e1f3a,[0,1.62,0]],[cyl(.62,.66,.08,8),BR,[0,1.42,0]],[cyl(.28,.34,.5,8),DK,[0,2,0]],[cone(.52,1,7),PURPLE,[0,2.5,-.08],[-.25,0,0]],
    [box(.1,.1,.12),EYE,[-.12,2.06,.27]],[box(.1,.1,.12),EYE,[.12,2.06,.27]],[cyl(.24,.24,.9,7),BR,[.1,1.5,-.5],[0,0,.3]],[cyl(.26,.26,.08,7),0x8a5526,[.02,1.86,-.5],[0,0,.3]],[cone(.06,.5,4),IV,[-.06,2.1,-.5]],[cone(.06,.5,4),IV,[.1,2.15,-.5]],[cone(.06,.5,4),RD,[.02,2.12,-.55]]],
    arm:[[box(.22,.22,1.6),DK,[.3,0,.7]],[box(.95,.12,.2),BR,[-.13,.05,1.22],[0,-.3,0]],[box(.95,.12,.2),BR,[.73,.05,1.22],[0,.3,0]],[box(1.5,.04,.04),IV,[.3,.08,1.02]],[box(.1,.1,1),HOT,[.3,.18,.9]]],armY:1.45},
  censer:{hp:1,sp:7.4,r:.8,pts:15,wind:.55,reach:2.2,dmg:16,geo:[
    [new T.IcosahedronGeometry(.85,1),BR,[0,1,0]],[cyl(.95,.95,.2,10),RD,[0,1,0]],[cyl(.42,.5,.14,8),0x8a5526,[0,1.76,0]],...[0,1,2,3,4].map(i=>{const a=i/5*2*PI;return[box(.18,.18,.12),0x8a5526,[sin(a)*.95,1,cos(a)*.95],[0,a,0]]}),
    ...[0,1,2,3].map(i=>{const a=(i+.5)/4*2*PI;return[box(.14,.14,.1),HOT,[sin(a)*.78,.68,cos(a)*.78],[0,a,0]]}),
    [box(.2,.28,.16),HOT,[-.24,1.24,.7]],[box(.2,.28,.16),HOT,[.24,1.24,.7]],[box(.56,.1,.16),HOT,[0,.72,.74]],[cyl(.12,.16,.5,6),DK,[0,1.95,0]],[cyl(.16,.16,.07,6),BR,[0,2.24,0],[PI/2,0,0]]],
    arm:[[cone(.2,.6,5),HOT,[0,1.25,0]]],armY:1,leg:leg(.24,.42,DK,DK),hip:[.4,.42]},
  /* Lowers its lance and charges in a straight line, right off the edge if you let it */
  lancer:{hp:3,sp:4,r:.8,pts:25,wind:.85,reach:11,dmg:14,geo:[
    [box(.9,.9,.8),TEAL,[0,1.35,0]],[box(.94,.18,.84),BR,[0,.95,0]],[cone(.5,.9,5),IV,[0,1.5,.55],[PI/2,0,0]],[box(.7,.7,.12),0x1f4a4e,[0,.75,-.42],[-.35,0,0]],
    [cyl(.3,.4,.55,7),IV,[0,2.05,0]],[cone(.3,.9,5),IV,[0,2.12,.4],[PI/2+.15,0,0]],[box(.52,.08,.2),EYE,[0,2.2,.24]],[box(.56,.05,.22),BR,[0,2.28,.25]],[box(.1,.5,.9),TEAL,[0,2.5,-.2],[-.3,0,0]],
    [ball(.38),IV,[-.62,1.72,0]],[ball(.38),IV,[.62,1.72,0]],[cone(.1,.5,5),BR,[-.75,2.05,0],[0,0,.5]],[cone(.1,.5,5),BR,[.75,2.05,0],[0,0,-.5]],...wkey(1.42,-.4,.95)],
    arm:[[cyl(.09,.13,2.6,7),DK,[.62,0,.9],[PI/2,0,0]],[cone(.4,.5,8),BR,[.62,0,.7],[PI/2,0,0]],[cyl(.42,.42,.08,8),0x8a5526,[.62,0,.46],[PI/2,0,0]],[cone(.16,1.3,6),STEEL,[.62,0,2.8],[PI/2,0,0]],[cone(.07,.6,6),HOT,[.62,0,3.3],[PI/2,0,0]]],armY:1.3,
    leg:leg(.3,.86,DK,IV),hip:[.27,.88]},
  /* Its shield takes hits from the front until it breaks; then it shoves */
  warden:{hp:4,sp:3,r:1,pts:35,wind:.6,reach:3,dmg:10,shield:4,geo:[
    [box(1.4,1.3,1),0x6b5560,[0,1.5,0]],[box(1.44,.22,1.06),BR,[0,.95,0]],[box(1,.16,1.04),BR,[0,2,0]],[box(.8,.5,.7),IV,[0,2.4,0]],[box(.84,.14,.74),BR,[0,2.62,0]],[box(.6,.1,.16),EYE,[0,2.4,.34]],
    [ball(.5),0x6b5560,[-.9,2,0]],[ball(.5),0x6b5560,[.9,2,0]],[cone(.16,.36,5),BR,[-1.15,2.32,0],[0,0,.45]],[cone(.16,.36,5),BR,[1.15,2.32,0],[0,0,-.45]],[cyl(.2,.2,.7,7),DK,[-.35,2.2,-.55]],[cyl(.2,.2,.7,7),DK,[.35,2.2,-.55]],[cyl(.13,.13,.05,7),HOT,[-.35,2.56,-.55]],[cyl(.13,.13,.05,7),HOT,[.35,2.56,-.55]],...wkey(1.52,-.52,1.15)],
    arm:[[box(.34,.34,.9),DK,[.9,0,.4]],[ball(.44,6,4),BR,[.9,0,1]]],armY:1.5,leg:leg(.44,.84,0x4a3640,BR),hip:[.4,.86],
    plate:[[box(1.7,1.9,.2),RD,[0,0,0]],[box(1.84,.18,.3),BR,[0,.92,0]],[box(1.84,.18,.3),BR,[0,-.92,0]],[box(.18,1.9,.3),BR,[-.86,0,0]],[box(.18,1.9,.3),BR,[.86,0,0]],[cyl(.42,.5,.3,8),BR,[0,0,.12],[PI/2,0,0]],[cyl(.2,.2,.34,8),EYE,[0,0,.14],[PI/2,0,0]],[box(.22,.22,.34),BR,[-.76,.8,0]],[box(.22,.22,.34),BR,[.76,.8,0]],[box(.22,.22,.34),BR,[-.76,-.8,0]],[box(.22,.22,.34),BR,[.76,-.8,0]]]},
  /* Hangs back and rings out shockwaves: dash through them */
  ringer:{hp:3,sp:3.2,r:.8,pts:30,wind:1,reach:10,dmg:9,geo:[
    [cyl(.5,.95,1.3,9),0x3d6a5c,[0,1.3,0]],[cyl(1,1,.14,9),BR,[0,.68,0]],[cyl(.72,.76,.1,9),BR,[0,1.2,0]],[box(.12,1.2,.12),BR,[0,1.3,.72],[-.28,0,0]],[box(.12,1.2,.12),BR,[0,1.3,-.72],[.28,0,0]],[ball(.26),HOT,[0,.55,0]],[cyl(.32,.5,.3,9),BR,[0,2.02,0]],
    [cyl(.27,.3,.44,8),IV,[0,2.36,0]],[box(.36,.09,.12),EYE,[0,2.4,.26]],[cyl(.62,.66,.08,9),PURPLE,[0,2.6,0]],[cone(.42,.5,9),PURPLE,[0,2.86,0]],[ball(.12,6,4),BR,[0,3.16,0]]],
    arm:[[box(.18,.18,1),DK,[.6,.1,.4]],[cyl(.07,.07,1.5,6),DK,[.6,.1,.95]],[cyl(.24,.24,.6,7),BR,[.6,.85,.95],[0,0,PI/2]],[cyl(.28,.28,.08,7),0x8a5526,[.6,.85,.95],[0,0,PI/2]]],armY:1.7,leg:leg(.26,.6,DK,BR),hip:[.3,.6]},
  /* The frozen clock's own: circles you at speed on its blades, then cuts straight through */
  skater:{hp:2,sp:9.5,r:.7,pts:25,wind:.55,reach:9,dmg:10,geo:[
    [box(.8,.85,.6),0x3f6fa0,[0,1.35,0]],[box(.84,.16,.64),0xbfe4ff,[0,.98,0]],[box(.44,.7,.1),0xe6f7ff,[0,1.3,.32]],[new T.OctahedronGeometry(.16),[0x8ff0ff,2.2],[0,1.42,.38]],[cyl(.3,.36,.5,7),0xdceaf6,[0,2,0]],[box(.46,.09,.14),[0x8ff0ff,2.4],[0,2.04,.3]],
    [cone(.16,.9,5),0x9ccdf0,[0,2.6,-.1],[-.3,0,0]],[cone(.1,.5,5),0x9ccdf0,[-.24,2.4,-.1],[-.3,0,.4]],[cone(.1,.5,5),0x9ccdf0,[.24,2.4,-.1],[-.3,0,-.4]],[cone(.14,.55,4),0xbfe4ff,[-.56,1.65,0],[0,0,.6]],[cone(.14,.55,4),0xbfe4ff,[.56,1.65,0],[0,0,-.6]],[box(.16,.9,.06),0x2c4f7a,[-.2,1.1,-.45],[.7,0,.1]],[box(.16,.9,.06),0x2c4f7a,[.2,1.1,-.45],[.7,0,-.1]]],
    arm:[[cone(.14,1.7,4),0xe6f7ff,[.72,0,.9],[PI/2,0,0]],[cone(.14,1.7,4),0xe6f7ff,[-.72,0,.9],[PI/2,0,0]],[box(.24,.24,.5),0x2c4f7a,[.72,0,.1]],[box(.24,.24,.5),0x2c4f7a,[-.72,0,.1]],[box(.04,.05,1.3),[0x8ff0ff,2],[.72,.1,.8]],[box(.04,.05,1.3),[0x8ff0ff,2],[-.72,.1,.8]]],armY:1.35,
    leg:[[box(.24,.7,.28),0x2c4f7a,[0,-.35,0]],[box(.07,.18,.95),[0xd8f6ff,1.15],[0,-.8,.1]]],hip:[.24,.9]},
  /* The fire clock's fast rusher: obsidian knight with blazing twin blades */
  cinder:{hp:4,sp:6.8,r:.78,pts:28,wind:.44,reach:2.9,dmg:13,geo:[
    [box(.92,.96,.68),0x2a1010,[0,1.32,0]],[box(.56,.46,.14),[0xff7a22,2.1],[0,1.4,.36]],[box(.96,.18,.74),BR,[0,.92,0]],[box(.54,.55,.1),0xa82218,[0,.64,.35],[.14,0,0]],
    [cyl(.34,.42,.56,7),0x3a1414,[0,2.08,0]],[box(.5,.1,.16),[0xffc23a,2.5],[0,2.14,.33]],[cone(.18,.8,5),[0xff7a22,1.9],[-.24,2.62,-.06],[-.2,0,.35]],[cone(.18,.8,5),[0xff7a22,1.9],[.24,2.62,-.06],[-.2,0,-.35]],[cone(.16,.95,5),[0xffe066,1.6],[0,2.7,-.12],[-.25,0,0]],
    [ball(.38),0x3a1414,[-.65,1.68,0]],[ball(.38),0x3a1414,[.65,1.68,0]],...wkey(1.4,-.36,.95)],
    arm:[[box(.18,.18,.85),0x2a1010,[.72,0,.4]],[box(.1,.32,1.75),[0xff7a22,1.9],[.72,.04,1.6]],[box(.12,.12,1.65),[0xffe066,2.2],[.72,-.08,1.55]],[box(.18,.18,.85),0x2a1010,[-.72,0,.4]],[box(.1,.32,1.75),[0xff7a22,1.9],[-.72,.04,1.6]]],armY:1.4,
    leg:leg(.32,.8,0x2a1010,0xd85a1c),hip:[.28,.82]},
  /* The fire clock's ranged caster: calls erupting magma craters beneath you */
  pyromancer:{hp:4,sp:3.5,r:.78,pts:32,wind:.84,reach:13,dmg:12,geo:[
    [cone(.86,2,8),0x7a1c14,[0,1,0]],[cyl(.9,.94,.16,8),0xd86a22,[0,.1,0]],[box(.38,1.15,.1),[0xff7a22,1.8],[0,.9,.56],[-.32,0,0]],
    [cyl(.36,.62,.52,8),0x2e0e0e,[0,1.68,0]],[cyl(.3,.36,.52,8),0x2a1010,[0,2.06,0]],[cone(.58,1.15,7),0x9c2614,[0,2.62,-.06],[-.2,0,0]],
    [box(.12,.12,.14),[0xffe066,2.5],[-.12,2.1,.28]],[box(.12,.12,.14),[0xffe066,2.5],[.12,2.1,.28]],[new T.OctahedronGeometry(.22),[0xff7a22,2.4],[0,3.2,-.08]]],
    arm:[[cyl(.09,.09,1.8,6),0x2a1010,[.62,.25,.75],[.15,0,0]],[new T.OctahedronGeometry(.34),[0xffb838,2.3],[.62,1.25,.88]],[cyl(.26,.34,.22,7),BR,[.62,.98,.84]]],armY:1.5,
    leg:leg(.26,.55,0x2a1010,BR),hip:[.28,.55]},
  /* The fire clock's boss: The Ashen Archon */
  archon:{boss:true,hp:46,sp:3.25,r:2.0,pts:500,wind:.85,reach:5.6,dmg:20,geo:[
    [cyl(1.15,2.15,3.5,10),0x2e1010,[0,2.35,0]],[cyl(2.1,2.25,.32,10),0xd86a22,[0,.72,0]],[cyl(1.42,1.52,.22,10),BR,[0,2.7,0]],[cyl(1.2,1.34,.2,10),0xff7a22,[0,3.95,0]],
    [box(1.15,2.8,.28),0x9c2214,[0,2.15,1.58],[-.16,0,0]],[new T.OctahedronGeometry(.5),[0xffa022,2.4],[0,2.85,1.62]],
    [cyl(.95,1.35,1.2,10),0x3a1414,[0,4.55,0]],[cyl(.75,.85,1.15,9),0x240a0a,[0,5.45,0]],[box(.42,.16,.24),[0xffd04a,2.6],[-.32,5.5,.66]],[box(.42,.16,.24),[0xffd04a,2.6],[.32,5.5,.66]],
    ...[-2,-1,0,1,2].map(i=>[cone(.26,2.1-abs(i)*.28,5),[i%2?0xff7a22:0xffe066,1.8],[i*.32,6.7-abs(i)*.16,-.08],[0,0,-i*.22]]),
    [ball(1.05,8,6),0x3a1414,[-1.85,3.9,0]],[ball(1.05,8,6),0x3a1414,[1.85,3.9,0]],[cone(.36,1.6,5),[0xff7a22,1.7],[-2.25,5.0,0],[0,0,.52]],[cone(.36,1.6,5),[0xff7a22,1.7],[2.25,5.0,0],[0,0,-.52]],...wkey(2.6,-1.65,2.4)],
    arm:[[box(.5,.5,2.8),0x2a1010,[1.9,0,1.3]],[box(.22,.56,4.8),[0xff6a18,1.9],[1.9,.15,3.4]],[box(.14,.26,4.6),[0xffe066,2.3],[1.9,.15,3.4]],[box(.95,.28,.32),BR,[1.9,.15,1.1]],[box(.5,.5,2.1),0x2a1010,[-1.9,-.5,.9]],[new T.OctahedronGeometry(.7),[0xff8a22,1.8],[-1.9,-.5,2.1]]],armY:3.5,
    leg:leg(.88,1.02,0x2a1010,0xd86a22),hip:[.92,1.04]},
  /* The frozen clock's boss: calls the ice down */
  abbess:{boss:true,hp:32,sp:2.9,r:1.9,pts:400,wind:.95,reach:5.2,dmg:17,geo:[
    [cyl(1,2.1,3.4,9),0x2f5488,[0,2.2,0]],[cyl(2.05,2.2,.3,9),0xbfe4ff,[0,.65,0]],[cyl(1.35,1.45,.2,9),0xbfe4ff,[0,2.6,0]],[cyl(1.1,1.25,.18,9),0xe6f7ff,[0,3.85,0]],[box(1,2.7,.24),0xe6f7ff,[0,2.1,1.5],[-.2,0,0]],[new T.OctahedronGeometry(.42),[0x74dcff,2.2],[0,3,1.35]],
    [cyl(.8,1.2,1.1,9),0x86b8d8,[0,4.4,0]],[cyl(.62,.7,1.1,8),0xdceaf6,[0,5.3,0]],[box(.34,.14,.2),[0x8ff0ff,2.6],[-.28,5.35,.6]],[box(.34,.14,.2),[0x8ff0ff,2.6],[.28,5.35,.6]],[box(1.5,1.5,.3),0x23406c,[0,5.3,-.6]],
    ...[-3,-2,-1,0,1,2,3].map(i=>[cone(.2,1.9-abs(i)*.3,5),[0xbfe6ff,1],[i*.27,6.5-abs(i)*.16,-.1],[0,0,-i*.16]]),
    [cone(.22,1.3,5),[0x8ff0ff,1.6],[-1.15,5.7,-.68],[0,0,.45]],[cone(.22,1.3,5),[0x8ff0ff,1.6],[1.15,5.7,-.68],[0,0,-.45]],
    [ball(.8,7,5),0x86b8d8,[-1.6,3.9,0]],[ball(.8,7,5),0x86b8d8,[1.6,3.9,0]],[cone(.3,1.5,5),0xbfe4ff,[-2,4.9,0],[0,0,.5]],[cone(.3,1.5,5),0xbfe4ff,[2,4.9,0],[0,0,-.5]]],
    arm:[[box(.45,.45,2.6),0x23406c,[1.7,0,1.2]],[cyl(.12,.12,5.4,7),0xbfe4ff,[1.7,.4,2.5],[0,0,0]],[cyl(.34,.34,.18,7),0x86b8d8,[1.7,2.1,2.5]],[box(1.9,1.9,1.9,.34),0x9ccdf0,[1.7,3.2,2.5],[.5,.6,.2]],[new T.OctahedronGeometry(.7),[0x74dcff,1.7],[1.7,-2.2,2.5]],[box(.45,.45,2),0x23406c,[-1.7,0,.9]],[cone(.5,1.5,5),0xbfe4ff,[-1.7,0,2.3],[PI/2,0,0]]],armY:3.4},
  abbot:{boss:true,hp:26,sp:2.7,r:2,pts:250,wind:.95,reach:5.2,dmg:18,geo:[
    [cyl(1.3,1.9,3.2,10),IV,[0,2.4,0]],[cyl(1.72,1.95,.3,10),BR,[0,1.05,0]],[cyl(1.52,1.58,.2,10),BR,[0,2.7,0]],[cyl(1.32,1.46,.22,10),BR,[0,3.95,0]],[box(1.3,2.9,.3),RD,[0,2.2,1.55],[-.14,0,0]],[box(.9,.9,.2),BR,[0,2.6,1.72],[-.14,0,PI/4]],[box(.4,.4,.24),HOT,[0,2.6,1.8],[-.14,0,PI/4]],
    [cyl(1.1,1.7,1.5,10),BR,[0,4.7,0]],[cyl(1.2,1.25,.2,10),0x8a5526,[0,5.4,0]],[box(.5,.24,.3),HOT,[-.4,4.75,1.3]],[box(.5,.24,.3),HOT,[.4,4.75,1.3]],[box(1,.14,.3),DK,[0,4.35,1.42]],
    [cone(.9,1.9,4),IV,[0,6.4,0],[0,PI/4,0]],[box(.14,1.3,.14),RD,[0,6.1,.62],[-.42,0,0]],[box(.9,.12,.14),BR,[0,6.05,.6],[-.42,0,0]],[ball(.2),HOT,[0,7.4,0]],
    [ball(1,8,6),BR,[-1.9,3.7,0]],[ball(1,8,6),BR,[1.9,3.7,0]],[cone(.3,1,5),IV,[-2.3,4.6,0],[0,0,.5]],[cone(.3,1,5),IV,[2.3,4.6,0],[0,0,-.5]],...wkey(2.6,-1.65,2.4)],
    arm:[[box(.5,.5,3),DK,[1.9,0,1.4]],[cyl(.8,1.4,2.2,10),BR,[1.9,0,3.3]],[cyl(1.44,1.44,.24,10),0x8a5526,[1.9,-.9,3.3]],[cyl(.86,.86,.18,10),0x8a5526,[1.9,.95,3.3]],[ball(.4),HOT,[1.9,-1.1,3.3]],[box(.5,.5,2),DK,[-1.9,-.6,.8]],[ball(.6),IV,[-1.9,-.6,1.9]]],armY:3.5,
    leg:leg(.85,1,DK,BR),hip:[.9,1.02]}};
/* Each kind has a pool for body, arm, legs and shield, and a second set, `star`, for the ones drawn with an outline */
for(const k in KIND){const K=KIND[k],{boss}=K,n=boss?4:60,parts={b:merge(K.geo),a:merge(K.arm,.12)};
  if(K.leg)parts.l=merge(K.leg,.2);if(K.plate)parts.p=merge(K.plate,.25);
  const pools=()=>Object.fromEntries(Object.entries(parts).map(([p,g])=>[p,inst(g,lam,p==='l'?n*2:n,true)]));
  K.star=pools();K.pool=boss?K.star:pools();stars.push(...Object.values(K.star).map(p=>p.m))}

/* No two quite alike: a little paint and size, and now and then a gilded one, tougher and worth more */
const PAINT=[[1,1,1],[1.06,.94,.84],[.86,.9,1.02],[.94,1,.9],[.8,.76,.8]].map(c=>new T.Color(...c)), GILT=new T.Color(1.5,1.12,.5),
  RIME=[[.82,.94,1.1],[.72,.88,1.15],[.9,1,1.12],[.7,.8,1.02],[.86,.9,1.08]].map(c=>new T.Color(...c)),     // the frozen clock's, dusted with frost
  CHAR=[[1.05,.72,.58],[.9,.65,.55],[1.1,.8,.65],[.85,.62,.52]].map(c=>new T.Color(...c));     // the fire clock's, scorched with ash

/* ---------- behaviour ---------- */
/* Who turns up, from which toll, how often, and how many at once */
const ARRIVALS=[['squire',1,5,40],['arbalest',2,1.8,9],['censer',2,1.8,9],['lancer',3,1.5,5],['warden',4,1.1,4],['ringer',5,.9,3]],
  COLD=[...ARRIVALS,['skater',3,2,5]],
  FIRE=[['squire',1,3.4,30],['arbalest',2,1.8,9],['censer',2,2.0,10],['lancer',3,1.7,6],['warden',4,1.3,5],['ringer',5,1.1,4],['cinder',1,3.8,9],['pyromancer',2,2.2,6]];
function arrival(){
  const c=CLOCKS[G.clock],ok=(c.fire?FIRE:c.ice?COLD:ARRIVALS).filter(([k,from,,most])=>G.toll+c.early>=from&&G.foes.filter(e=>e.kind===k).length<most);let r=random()*ok.reduce((s,a)=>s+a[2],0);
  for(const a of ok)if((r-=a[2])<=0)return a[0];return'squire';
}
export function spawn(kind){
  const k=KIND[kind];let a=rnd(0,2*PI),r=rnd(6,20);if(hypot(sin(a)*r-G.P.x,cos(a)*r-G.P.z)<6)a+=PI;
  const c=CLOCKS[G.clock],gilt=!k.boss&&(c.fire?G.toll>=3&&random()<.12:G.toll>=5&&random()<.08);
  const list=c.fire&&kind!=='cinder'&&kind!=='pyromancer'?CHAR:c.ice&&kind!=='skater'?RIME:PAINT;
  const pal=gilt?GILT:k.boss?PAINT[0]:list[random()*list.length|0];
  G.foes.push({kind,k,id:random(),x:sin(a)*r,z:cos(a)*r,y:16,vy:-6,kx:0,kz:0,a:0,hp:k.hp*(gilt?2.5:1),pts:k.pts*(gilt?3:1),shield:k.shield||0,gilt,
    paint:pal,size:gilt?1.25:k.boss?1:rnd(.92,1.08),st:'walk',atk:'',t:rnd(.2,1),flash:0,spin:0,lean:0,handT:0,walk:random()*6,side:random()<.5?-1:1});
}

/* What to do next, `d` from its target: [attack, seconds of warning], or nothing yet */
function choose(e,d){
  const k=e.k,r=random(),late=G.toll+CLOCKS[G.clock].early>=3;
  switch(e.kind){
    case'squire':return d<k.reach?['slash',k.wind]:late&&d>3.5&&d<7.5&&r<.4?['leap',.45]:null;
    case'cinder':return d<k.reach?['slash',k.wind]:d>3.2&&d<7.8&&r<.55?['leap',.42]:null;
    case'pyromancer':return d<k.reach?['firefall',k.wind]:null;
    case'archon':{const tired=e.hp<k.hp/2?.72:1;
      if(d<k.reach)return r<.45?['slam',k.wind*tired]:r<.78?['firefall',.85*tired]:['toll',1*tired];
      return r<.45?['firefall',.95*tired]:r<.78?['volley',1.05*tired]:['toll',1*tired]}
    case'arbalest':return d<k.reach?(G.toll+CLOCKS[G.clock].early>=4&&r<.35?['fan',.95]:['shot',k.wind]):null;
    case'skater':return d<k.reach&&d>2?['charge',k.wind]:null;
    case'abbess':{const tired=e.hp<k.hp/2?.75:1;
      if(d<k.reach)return r<.55?['slam',k.wind*tired]:['icefall',.9*tired];
      return r<.6?(r<.35?['icefall',1*tired]:['volley',1.1*tired]):null}
    case'lancer':return d<k.reach?['charge',k.wind]:null;
    case'warden':return d<k.reach?['shove',k.wind]:null;
    case'ringer':return d<k.reach?['toll',k.wind]:null;
    case'abbot':{const tired=e.hp<k.hp/2?.75:1;
      if(d<k.reach)return r<.6?['slam',k.wind*tired]:['toll',1.05*tired];
      return d<16&&r<.5?(r<.25?['toll',1.05*tired]:['volley',1.1*tired]):null}
    default:return d<k.reach?['burst',k.wind]:null;
  }
}
/* A swipe in front: `wide` either side, thrown `push` */
function strike(e,reach,wide,push,dmg){
  const {x,z,a}=e;
  if(hypot(G.P.x-x,G.P.z-z)<reach&&G.P.y<1.5&&abs(angd(atan2(G.P.x-x,G.P.z-z),a))<wide)harm(dmg,sin(a)*push,cos(a)*push);
  if(G.L.civil)for(const o of G.foes)if(o!==e&&hypot(o.x-x,o.z-z)<reach-.4+o.k.r&&abs(angd(atan2(o.x-x,o.z-z),a))<wide)hit(o,1,sin(a)*9,cos(a)*9,5,'traitor');
}
const bolt=(e,a,v=13)=>G.bolts.push({x:e.x+sin(a)*1.6,z:e.z+cos(a)*1.6,y:1.4,vx:sin(a)*v,vz:cos(a)*v,t:3,good:false,by:e,d:1});
const wave=(e,far,v)=>{G.waves.push({x:e.x,z:e.z,r:1,v,far,by:e,dmg:e.k.dmg*(e.k.boss?.7:1),done:new Set()});snd.chime();ring(e.x,e.z,3,GL,.3);motes(e.x,.4,e.z,12,GL,3,1.2,3)};
/* The warning is over: do it. `e.st` is back to 'walk' unless the attack takes a while */
const ATTACK={
  slash:e=>strike(e,e.k.reach+.4,1,8,e.k.dmg),
  leap(e){e.st='leap';e.vy=9;e.y=.02;const d=min(7,hypot(e.tx-e.x,e.tz-e.z)),t=18/max(8,G.L.moon?8:32);e.lx=(e.tx-e.x)/(d||1)*d/t;e.lz=(e.tz-e.z)/(d||1)*d/t;snd.dash()},
  shot:e=>bolt(e,e.a),
  fan:e=>{for(const o of[-.3,0,.3])bolt(e,e.a+o,11)},
  burst(e){kill(e,'self');G.booms.push({x:e.x,z:e.z,r:3.7,t:0,d:3,hurt:e.k.dmg})},
  charge(e){e.st='charge';e.t=.6;e.got=new Set();snd.dash()},
  shove(e){e.kx+=sin(e.a)*14;e.kz+=cos(e.a)*14;strike(e,4.4,.9,19,e.k.dmg);snd.clang()},
  toll:e=>wave(e,e.k.boss?15:10,e.k.boss?10:8),
  volley(e){const n=e.hp<e.k.hp/2?16:12;for(let i=0;i<n;i++)bolt(e,e.a+i/n*2*PI,9);kick(.2);snd.gun()},
  /* Ice all round you: get out through a gap */
  icefall(e){const n=e.hp<e.k.hp/2?7:5,a=rnd(0,6);drop(G.P.x,G.P.z,1);for(let i=0;i<n;i++)drop(G.P.x+sin(a+i/n*2*PI)*4.6,G.P.z+cos(a+i/n*2*PI)*4.6,1.15+i*.09);snd.chime();kick(.2);motes(e.x,5,e.z,16,0xbfe8ff,6,1.5,3)},
  /* Fire craters erupting under you (pyromancer single/pair, archon ring!) */
  firefall(e){if(e.k.boss){const n=e.hp<e.k.hp/2?8:6,a=rnd(0,6);erupt(G.P.x,G.P.z,.9);for(let i=0;i<n;i++)erupt(G.P.x+sin(a+i/n*2*PI)*4.6,G.P.z+cos(a+i/n*2*PI)*4.6,1.05+i*.08);snd.chime();kick(.22);motes(e.x,5,e.z,18,0xff7a22,6,1.6,3.2)}else{const px=G.P.x+G.P.vx*.35,pz=G.P.z+G.P.vz*.35;erupt(px,pz,1,.95);if(G.toll>=6){const a=rnd(0,2*PI);erupt(px+sin(a)*2.7,pz+cos(a)*2.7,1.18,.85)}motes(e.x,2,e.z,7,0xff7a22,3,.6,2)}},
  slam(e){
    const x=e.x+sin(e.a)*3,z=e.z+cos(e.a)*3;ring(x,z,5,RD,.45);kick(.5);snd.boom();dust(x,z,9,2.2);scrap(x,0,z,6,[0x633a54],.4);
    if(hypot(G.P.x-x,G.P.z-z)<4.6&&G.P.y<1.5)harm(e.k.dmg,sin(e.a)*18,cos(e.a)*18);
    G.foes.forEach(o=>{if(o!==e&&hypot(o.x-x,o.z-z)<4.6)hit(o,1,(o.x-x)*4,(o.z-z)*4,9,'blast')})},
};
function land(e){ // the end of a leap
  e.st='daze';e.t=.35;dust(e.x,e.z,4);ring(e.x,e.z,2.3,RD,.3);snd.clang();
  const dx=G.P.x-e.x,dz=G.P.z-e.z,d=hypot(dx,dz)||1;if(d<2.1&&G.P.y<1.5)harm(e.k.dmg+2,dx/d*11,dz/d*11);
}
/* Bowls over whatever is in the way */
function charge(e,dt,slow){
  const v=20*slow;e.x+=sin(e.a)*v*dt;e.z+=cos(e.a)*v*dt;e.t-=dt*slow;e.v=v;
  if(random()<.4){spark(e.x,.2,e.z,1,0xffb04a,4,.14);dust(e.x,e.z,1,.9)}
  if(!e.got.has(G.P)&&G.P.y<1.5&&hypot(G.P.x-e.x-sin(e.a)*1.2,G.P.z-e.z-cos(e.a)*1.2)<1.45&&G.P.dash<=0&&G.P.inv<=0){e.got.add(G.P);harm(e.k.dmg,sin(e.a)*18,cos(e.a)*18)}
  for(const o of G.foes)if(o!==e&&!o.dead&&!o.k.boss&&!e.got.has(o)&&o.y<1&&hypot(o.x-e.x,o.z-e.z)<e.k.r+o.k.r+.3){e.got.add(o);
    if(G.L.civil)hit(o,2,sin(e.a)*14,cos(e.a)*14,7,'traitor');else{o.kx+=cos(e.a)*e.side*9;o.kz-=sin(e.a)*e.side*9}}
  if(e.kind==='skater'){if(e.t<=0||hypot(e.x,e.z)>R-1.2){e.st='walk';e.t=rnd(1.6,2.8);e.side*=-1}}      // never stops
  else if(hypot(e.x,e.z)>R){e.kx+=sin(e.a)*9;e.kz+=cos(e.a)*9;e.spin=5;e.st='walk'}
  else if(e.t<=0){e.st='daze';e.t=1}
}

/* `g` is gravity, `slow` how fast they act */
export function stepFoes(dt,g,slow){
  // spawning
  G.spawnT-=dt;const want=min(38,(CLOCKS[G.clock].crowd+G.toll*2.2)*(G.L.slow?1.5:1))*tune.foes;
  if(G.spawnT<=0&&G.foes.length<want){G.spawnT=max(.1,.5-G.toll*.035);spawn(arrival())}
  // foes
  for(const e of G.foes){
    e.flash-=dt;e.handT-=dt;const big=e.k.boss;
    if(e.burn>0){e.burn-=dt;if((e.burnT=(e.burnT??.8)-dt)<=0){e.burnT=G.L.scorch?.48:.95;hit(e,1,0,0,0,'flame')}}
    const air=e.y>0||hypot(e.x,e.z)>R;
    if(air){e.vy-=(e.vy>0?g:max(g,G.L.moon?8:32))*dt;e.y+=e.vy*dt;e.lean+=e.spin*dt;
      if(e.st==='leap'){e.x+=e.lx*dt;e.z+=e.lz*dt}
      if(e.y<=0&&hypot(e.x,e.z)<=R&&e.y>-1.5){if(e.vy<-14){ring(e.x,e.z,big?5:1.8,big?RD:0xffd9b0,.3);if(big){kick(.6);if(CLOCKS[G.clock].ice)scrap(e.x,0,e.z,8,[0xbfe4ff,0xe6f7ff],.5);dust(e.x,e.z,12,2.4)}else dust(e.x,e.z,2,.8)}e.y=0;e.vy=0;e.lean=e.spin=0;if(e.st==='leap')land(e)}
      if(e.y<-14)kill(e,'edge')}
    e.x+=e.kx*dt;e.z+=e.kz*dt;const f=Math.exp(-(e.y>0?1.6:7)*dt);e.kx*=f;e.kz*=f;
    const h=e.handT<=0&&handHit(e);if(h){e.handT=.6;hit(e,big?3:1,...h.shove(17,7),9,'clock')}
    if(e.dead||e.y>0||e.y<0)continue;
    let q=G.P,dead=G.over;
    if(G.L.civil&&e.id<.65){let bd=1e9;for(const o of G.foes)if(o!==e&&!o.dead&&o.y<3){const d=hypot(o.x-e.x,o.z-e.z);if(d<bd){bd=d;q=o;dead=false}}}
    const dx=q.x-e.x,dz=q.z-e.z,d=hypot(dx,dz)||1,ta=atan2(dx,dz),k=e.k;
    if(e.st==='walk'){
      e.a+=clamp(angd(ta,e.a),-(k.shield?3.2:7)*dt,(k.shield?3.2:7)*dt);e.t-=dt*slow;
      let v=k.sp*slow,way=e.a;const far=e.kind==='arbalest'||e.kind==='ringer'||e.kind==='pyromancer';
      if(far){if(d<6)v=-v;else if(d<=(e.kind==='ringer'?8:10)){way+=PI/2*e.side;v*=.55}}                       // keep their distance, circling
      else if(e.kind==='skater'){if(d<10)way+=(d<6?1.9:1.3)*e.side;if(random()<.12)dust(e.x,e.z,1,.6)}                      // rings round you
      else if(d<(e.kind==='lancer'?4:k.reach*.75))v=0;
      if(e.kind==='censer')way+=sin(G.time*5+e.id*20)*.6*clamp((d-3)/3,0,1);                                   // comes at you in a weave
      if(dead)v=0;
      e.x+=sin(way)*v*dt;e.z+=cos(way)*v*dt;e.v=v;e.walk+=abs(v)*dt*2.2;
      if(!dead&&e.t<=0){const c=choose(e,d-(q.k?.r||0));if(c){e.st='wind';[e.atk,e.t]=c;e.t0=e.t;e.tx=q.x;e.tz=q.z;if(e.atk==='toll'||e.atk==='charge')snd.ready()}else e.t=.35}
    }else if(e.st==='wind'){
      e.v=0;e.t-=dt*slow;const turn=big?0:e.atk==='charge'?(e.t>.3?4:0):e.atk==='leap'?6:3;e.a+=clamp(angd(ta,e.a),-turn*dt,turn*dt);
      if(e.atk==='leap'&&e.t>.2){e.tx=q.x;e.tz=q.z}
      if(e.t<=0){e.st='walk';e.t=big?rnd(.6,1.3):e.kind==='ringer'?rnd(2.4,3.6):rnd(.7,1.5);e.sw=.25;ATTACK[e.atk](e)}
    }else if(e.st==='charge')charge(e,dt,slow);
    else if(e.st==='daze'||e.st==='ice'){e.v=0;e.t-=dt*slow;if(e.t<=0){e.st='walk';e.t=rnd(.6,1.4)}}
    e.sw=(e.sw||0)-dt;
    const r=hypot(e.x,e.z);if(e.st!=='charge'&&e.y===0&&r>R-.8&&hypot(e.kx,e.kz)<6){e.x*=(R-.8)/r;e.z*=(R-.8)/r}
  }
  for(let i=0;i<G.foes.length;i++)for(let j=i+1;j<G.foes.length;j++){const a=G.foes[i],b=G.foes[j];if(a.y>1||b.y>1||a.y<0||b.y<0)continue;const dx=b.x-a.x,dz=b.z-a.z,m=a.k.r+b.k.r,d2=dx*dx+dz*dz;if(d2<m*m&&d2>0){const d=Math.sqrt(d2),p=(m-d)/2/d,wa=a.k.boss?0:1,wb=b.k.boss?0:1;a.x-=dx*p*wa;a.z-=dz*p*wa;b.x+=dx*p*wb;b.z+=dz*p*wb}}
}
