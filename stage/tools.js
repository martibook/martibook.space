// Small helpers. R: a random number between two; cl: keep within limits; ease: start and stop gently; lerp: mix two values
export const R=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0];
export const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), ease=t=>t*t*(3-2*t), lerp=(a,b,t)=>a+(b-a)*t;
// true for visitors who asked their device for less movement
export const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
