// The stage: it keeps time, passes on what the visitor does, and shows one moment at a time.
//
// A moment is a function. It is called with its parts (see createParts in canvas.js) and returns:
//   begin()          start from the first second
//   draw(T,dt)       paint second T; T is -1 until the moment begins. Returns {expo,day}, or nothing for a black picture
//   ready(T,first,key) does a click or tap do something now? first: it is the touch that brings in the sound; key: it is a key
//   tap()            what it does
// and, only if it needs them:
//   sound            {setup(),sound(at)}: make the instruments once; play from second at
//   step(was,T)      correct the time, once per frame; returns the new T
//   prepare(T,still) work to do before the picture is painted
//   move(T)          the pointer has moved; where to is in mouse
//   still(t,tick)    set the scene for one checked frame; returns the T to paint
//   end()            anything else to put away. The stage itself removes the parts and the sound
import {cv,gl,picture,pace,setScale,createParts} from './canvas.js';
import {R} from './tools.js';
import {ac,heard,wake,soundFrom,setPlayer,silence} from './sound.js';

// clock: seconds that never start again; mouse: where the pointer is and how fast it went
export let clock=0;
export const mouse={vx:0,vy:0,x:-9999,y:-9999};
let moment=null,parts=null,T=-1,last=0,shown=0,hold=false,running=false;
const time=()=>T;

export function show(create){
  leave();
  parts=createParts();moment=create(parts);setPlayer(moment.sound);
  T=-1;shown=0;clock=R(5,20);
  if(!running){running=true;requestAnimationFrame(frame)}
}
// Take the moment off the stage: its sound fades out and its memory is given back
export function leave(){
  if(!moment)return;
  moment.end?.();silence();parts.free();moment=parts=null;T=-1;
}
export function restart(){
  moment.begin();T=0;
  if(heard)soundFrom(0);else wake(time);
}

const paint=(dt,still)=>{moment?.prepare?.(T,still);picture(()=>moment?.draw(T,dt),clock)};
function frame(ms){
  const gap=ms-last,dt=Math.min(.05,gap/1000||0);last=ms;clock+=dt;
  if(moment){
    if(T>=0){const was=T;T+=dt;if(moment.step)T=moment.step(was,T)}
    else if(++shown>3)restart(); // the first frames are slow while the programs load
  }
  pace(gap);paint(dt);
  cv.classList.toggle('on',heard&&!moment?.ready(T));
  if(!hold)requestAnimationFrame(frame);
}
self.moment={still(t,s=.75){ // jump to a time, for checking a frame
  hold=true;setScale(s);T=moment.still(t,dt=>{clock+=dt});paint(.001,self.passes||2)}};

function move(e){
  if(Math.hypot(e.clientX-mouse.x,e.clientY-mouse.y)<2)return;
  if(mouse.x>-900){mouse.vx=e.clientX-mouse.x;mouse.vy=e.clientY-mouse.y}
  mouse.x=e.clientX;mouse.y=e.clientY;moment?.move?.(T);
}
addEventListener('pointermove',move);cv.addEventListener('pointerdown',move);
let downX=0,downY=0,downAt=0,touched=false,first=false;
// the touch that brings in the sound does nothing else
const touch=()=>{first=!heard&&!touched;touched=true;if(!heard)wake(time)};
for(const k of['pointerup','touchend','click'])addEventListener(k,()=>{if(!heard)wake(time)});
addEventListener('pointerdown',e=>{downX=e.clientX;downY=e.clientY;downAt=performance.now();touch()});
cv.addEventListener('click',e=>{ // a stroke across the street makes the plants sway; only a real tap counts
  if(moment?.ready(T,first)&&(!e.detail||Math.hypot(e.clientX-downX,e.clientY-downY)<10&&performance.now()-downAt<600))moment.tap();
});
addEventListener('keydown',e=>{if(e.repeat)return;touch();if((e.key=='Enter'||e.key==' ')&&moment?.ready(T,first,true)){e.preventDefault();moment.tap()}});
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
