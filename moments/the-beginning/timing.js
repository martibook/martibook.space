import {calm} from '../../stage/tools.js';

// ---- Timing, in seconds. The fall is slow on purpose: nothing the viewer does changes where it leads ----
export const CLOSE=calm?12:24;
// CUT: the last light and every sound stop in the same instant. RUSH: how long the pull roars before it.
export const CUT=CLOSE*.9, RUSH=2.2;
// OPEN: the street begins, after a short breath of black
export const OPEN=CUT+1.3;
export const BEATS=[];for(let t=.6,gap=1.15;t<CUT-1;t+=gap,gap*=1.1)BEATS.push(t);
