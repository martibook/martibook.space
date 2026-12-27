// The fall: a black hole that comes closer, and the stars around the viewer
import {gl,w,h,tw,th,quadPass,drawMany} from '../../stage/canvas.js';
import {clock,mouse} from '../../stage/stage.js';
import {R,pick,cl,ease,calm} from '../../stage/tools.js';
import {CLOSE,CUT,RUSH} from './timing.js';
import {HOLE,MOTE_V,MOTE_F} from './hole-shaders.js';

export function createHole(parts){
  const hole=parts.program(null,HOLE), mote=parts.program(MOTE_V,MOTE_F);
  let far=1,leanX=0,leanY=0;

  // ---- Stars near the viewer: many small ones, some larger, a few big and soft ----
  const MOTES=Array.from({length:1150},(_,i)=>{const k=i%26==0?2:i%5==0?1:0,c=pick([[.55,.74,1],[.80,.88,1],[.95,.96,1],[.66,.66,1]]);
    return{x:R(-1.5,1.5),y:R(-1.15,1.15),z:Math.random(),s:[R(.0022,.0040),R(.0045,.0075),R(.0100,.0170)][k],c,p:[R(1.4,3.4),R(1.5,3),R(.55,1.1)][k]}});
  let trip=0;
  function drawMotes(t,dt,dist,fov,roll){
    const rush=cl(1-(CUT-t)/RUSH),v=calm?.006:.020+.022*cl(t/CUT)+(rush>0?1.5*rush**3.2:0);
    trip+=v*dt;
    const s=1/dist,sin=Math.min(.97,Math.sqrt(s*s/(1/6.75+s*s*s))),rad=Math.min(.95,Math.tan(Math.asin(sin))*fov);
    gl.useProgram(mote.p);const U=mote.u;
    gl.uniform2f(U.R,tw,th);gl.uniform2f(U.lean,leanX,leanY);gl.uniform1f(U.fov,1);gl.uniform1f(U.pull,calm?0:v*(.05+.16*rush));
    gl.uniform1f(U.rad,rad);gl.uniform1f(U.rush,calm?0:ease(rush));gl.uniform1f(U.roll,roll);
    drawMany(mote,MOTES.map(m=>[m.x,m.y,((m.z-trip)%1+1)%1*.96+.04,m.s,...m.c,m.p,0,0,0,0,0,0,0,0,0,0,0,0]),true);
  }

  function drawHole(t,dt,bare){ // bare: without its near stars, which are still bubbles
    const u=cl(t/CLOSE),on=mouse.x>-900&&!calm;
    far*=Math.exp(-dt*.055); // already being drawn in before anything is pressed
    leanX+=((on?(mouse.x/w-.5)*.10:0)-leanX)*dt*.4;leanY+=((on?(.5-mouse.y/h)*.08:0)-leanY)*dt*.4;
    // the distance shrinks by the same share every second, so the pull never lets up
    const k=u*u*.35+u*.65, fov=w<h?.95:1.25, roll=-.20-(calm?0:.22*k), dist=6.9*Math.pow(2.0/6.9,k)*(1+far*.14), U=quadPass(hole);
    gl.uniform2f(U.R,tw,th);gl.uniform1f(U.T,clock*(calm?.4:1)+60);gl.uniform1f(U.dist,dist);
    gl.uniform1f(U.elev,.10+.13*k+(calm?0:Math.sin(clock*.07)*.01));gl.uniform1f(U.roll,roll);
    gl.uniform1f(U.fov,fov);gl.uniform2f(U.lean,leanX,leanY);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    if(t<CUT&&!bare)drawMotes(t,dt,dist,fov,roll);
    return .72*(1+.9*Math.pow(cl(1-(CUT-t)/RUSH),3))*(1-cl((t-CUT+.09)/.09));
  }
  // set the scene for a single frame at second t
  const reset=()=>{far=1;trip=0;leanX=leanY=0};
  const drift=d=>{trip+=d};
  const now=()=>({trip,leanX,leanY});
  function still(t){far=.3;trip=.02*t+(t>CUT-RUSH?1.5*RUSH*cl(1-(CUT-t)/RUSH)**4.2/4.2:0)}
  return{draw:drawHole,still,reset,drift,now,motes:MOTES};
}
