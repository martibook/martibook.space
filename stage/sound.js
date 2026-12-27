// The sound that all moments share: one output, held back by the browser until the visitor touches the page
import {lerp} from './tools.js';

// ac: the audio context; out: where the moment on stage sends its sound; heard: sound has started
export let ac,out,heard=false;
let player,began=0,playing=new Set();

// Oscillators and samples go through keep(), so that they can be stopped when their moment ends
export function keep(source){playing.add(source);source.onended=()=>playing.delete(source);return source}
export const soundOn=()=>heard;
// the second the sound has reached, or -Infinity while there is none
export const soundTime=()=>heard&&ac.state=='running'?ac.currentTime-began:-Infinity;

function setup(){out=ac.createGain();out.gain.value=.8;out.connect(ac.destination);player.setup()}
export function setPlayer(p){player=p;if(p&&ac)setup()}
export function soundFrom(at){began=ac.currentTime-at;player?.sound(at)}
// Browsers keep a page silent until the visitor touches it. So this is tried at the start, and again at every touch until
// it works; the sound then joins the picture where it is. time() gives the second the picture has reached.
export function wake(time){
  try{
    const A=window.AudioContext||window.webkitAudioContext;
    if(!ac&&A){ac=new A();if(player)setup()}
    ac?.resume().then(()=>{if(heard||ac.state!='running'||time()<0)return;heard=true;soundFrom(time())},()=>{});
  }catch(e){console.error('sound',e)}
}
// Fade out and stop everything the moment on stage was playing
export function silence(){
  const bus=out,sources=[...playing];playing=new Set();player=out=null;if(!bus)return;
  const n=ac.currentTime;bus.gain.cancelScheduledValues(n);bus.gain.setValueAtTime(bus.gain.value,n);bus.gain.linearRampToValueAtTime(0,n+.4);
  setTimeout(()=>{for(const s of sources)s.stop();bus.disconnect()},500);
}
// The course of one sound setting: points of [second, value, how to get there]. It can be joined at any second of the piece.
export function follow(p,n,at,pts){
  let i=0;while(i+1<pts.length&&pts[i+1][0]<=at)i++;
  const[t,v]=pts[i],b=pts[i+1],k=b?(at-t)/(b[0]-t):0;
  p.cancelScheduledValues(n);p.setValueAtTime(!b||b[2]=='set'?v:b[2]=='exp'?v*Math.pow(b[1]/v,k):lerp(v,b[1],k),n);
  for(const[t,v,how]of pts.slice(i+1))p[how=='set'?'setValueAtTime':how=='exp'?'exponentialRampToValueAtTime':'linearRampToValueAtTime'](v,n+t-at);
}
