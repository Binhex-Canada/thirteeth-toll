// Small maths helpers and page lookups, shared by every module.

export const $=id=>document.getElementById(id);
export const {sin,cos,abs,min,max,PI,hypot,atan2,random}=Math;
export const rnd=(a,b)=>a+random()*(b-a), clamp=(v,a,b)=>max(a,min(b,v)), angd=(a,b)=>atan2(sin(a-b),cos(a-b));
export const live=a=>a.filter(o=>o.t>0);
