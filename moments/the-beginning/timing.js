// ---- Timing, in seconds. The leap comes first and waits for the visitor; second 0 is when its last bubble has become a star ----
// SPACE: seconds after touching the water until then
export const SPACE=3.1;
// CUT: the last light and every sound stop in the same instant. RUSH: how long the pull roars before it.
export const CUT=10, RUSH=2.2;
// CLOSE: when the fall would reach the hole, if it were not cut off before
export const CLOSE=CUT/.9;
// OPEN: the street begins, after a short breath of black
export const OPEN=CUT+1.3;
export const BEATS=[];for(let t=.6,gap=1.15;t<CUT-1;t+=gap,gap*=1.1)BEATS.push(t);
