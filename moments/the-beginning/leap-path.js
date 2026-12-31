// Where the viewer is and where they look. Metres and seconds; the sea is y = 0, the cliff edge is near z = 0.
import {cl,ease,lerp,calm} from '../../stage/tools.js';

export const TOP=300, EYE=1.7, START=-33, RUN=6.4;
// the eyes: a little up to the sky while standing still, then ahead as the run begins
const SKYWARD=.13, AHEAD=-.07;
const EDGE=-.7, UP=7.2, G=10, PUSH=.09;
// At the top of the leap time itself runs slowly, so that the viewer floats, and then lets go. In seconds after the leap:
const SLOWING=.10, HANGING=.50, FALLING=2.05, FULL=3.3, HANG=.28, DROP=3.0;
const flow=t=>t<HANGING?lerp(1,HANG,ease(cl((t-SLOWING)/(HANGING-SLOWING)))):lerp(HANG,DROP,ease(cl((t-FALLING)/(FULL-FALLING))));
// Where the eyes point after the leap: [second, angle, turning speed]. They never stand still: a slow lift, a slow tip over, then the dive
const LOOK=[[0,0,0],[.7,-.03,.075],[1.85,.055,.05],[2.45,.01,-.2],[5.2,-1.30,0]];
function look(t,gaze){
  let i=0;while(i<LOOK.length-2&&t>LOOK[i+1][0])i++;
  const[a,p,u]=LOOK[i],[b,q,v]=LOOK[i+1],w=b-a,k=cl((t-a)/w),from=i?p:gaze;
  return from*(1+2*k)*(1-k)**2+u*w*k*(1-k)**2+q*k*k*(3-2*k)+v*w*k*k*(k-1);
}
// the same gentle ground as in the shaders, along the line of the run
const ground=z=>TOP-.10*Math.min(z,0)+.12*Math.sin(z*.13)+.07*Math.sin(z*.31+1.)-.10*Math.pow(cl((z+4)/4,0,2),2);

// go: the run has begun; air, wet: seconds since the leap and since touching the water, or -1
// time: the clock of grass and sea, which slows down with the viewer; rate: how fast it goes; fall: speed downwards
export function createPath(){
  const s={};
  function begin(){Object.assign(s,{go:false,x:0,y:ground(START)+EYE,z:START,v:0,pitch:SKYWARD,steps:0,air:-1,own:0,wet:-1,from:0,gaze:0,time:40,rate:1,fall:0,idle:0})}
  function advance(dt){
    s.time+=dt*s.rate;
    if(s.wet>=0){s.wet+=dt;return}
    if(!s.go){s.idle+=dt;s.y=ground(START)+EYE+(calm?0:.007*Math.sin(s.idle*1.5));return} // standing still, breathing
    if(s.air<0){
      s.v+=(RUN-s.v)*(1-Math.exp(-dt*1.35));
      s.z+=s.v*dt;s.steps+=dt*(1.55+s.v*.17)*cl(s.v/2.5);
      s.pitch=lerp(lerp(SKYWARD,AHEAD,ease(cl((s.z-START-.5)/17))),-.27,ease(cl((s.z+11)/10))); // a glimpse of how far down it is
      // a very light rise and fall, nothing sideways
      const still=.007*Math.sin(s.idle*1.5)*(1-cl(s.v/3));
      s.y=ground(s.z)+EYE+(calm?0:still+.028*cl(s.v/RUN)*Math.cos(s.steps*2*Math.PI));
      if(s.z>=EDGE){s.air=0;s.from=s.y;s.gaze=s.pitch}
      return;
    }
    const t=s.air+=dt,was=s.y;s.rate=flow(t);
    const own=s.own+=dt*s.rate; // seconds of the leap itself
    s.z+=s.v*dt*s.rate;
    s.y=s.from+UP*(own-PUSH*(1-Math.exp(-own/PUSH)))-G*own*own/2;
    s.fall=(was-s.y)/dt;
    // only a little up, a long look ahead while hanging there, then over and down along the fall
    s.pitch=look(t,s.gaze);
    if(s.y<=.25){s.y=.25;s.wet=0;s.rate=1}
  }
  begin();
  return{s,begin,advance};
}
