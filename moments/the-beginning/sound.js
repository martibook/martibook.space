// What is heard after the leap: a deep hum, wind and a heartbeat during the fall, then a guitar in the street
import {ac,out,keep,follow} from '../../stage/sound.js';
import {R,lerp,calm} from '../../stage/tools.js';
import {SPACE,CUT,RUSH,BEATS} from './timing.js';

// the hum already comes up under water: how loud it gets, how slowly, and how loud it is when the fall takes over
const HUM=.42, RISE=.9, MET=HUM*(1-Math.exp(-(SPACE-.9)/RISE));

export function createSound(){
  let wet,hum,humF,wind,windF,tones=[],song,playing,wall;
  // the guitar that belongs to the street; 48 seconds that join into a loop
  const guitar=fetch(new URL('guitar.mp3',import.meta.url)).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).catch(e=>{console.error('guitar',e);return null});
  function setup(){ // everything that makes sound, set up once
    wall=null;
    // a long, large room around everything
    wet=ac.createGain();const room=ac.createConvolver(),rl=ac.sampleRate*5,rb=ac.createBuffer(2,rl,ac.sampleRate);
    for(let c=0;c<2;c++){const d=rb.getChannelData(c);for(let i=0;i<rl;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/rl,3.2)}
    room.buffer=rb;wet.gain.value=.5;room.connect(wet);wet.connect(out);
    hum=ac.createGain();humF=ac.createBiquadFilter();humF.type='lowpass';humF.connect(hum);hum.connect(out);hum.connect(room);
    for(const q of[36.7,55,73.4,110,146.8]){const o=keep(ac.createOscillator()),v=ac.createGain();o.type=q<60?'sine':'triangle';o.frequency.value=q*R(.998,1.002);v.gain.value=.11;o.connect(v);v.connect(humF);o.start();tones.push(o.detune)}
    guitar.then(d=>d&&ac.decodeAudioData(d.slice(0))).then(b=>{song=b}).catch(e=>console.error('guitar',e));
    const len=ac.sampleRate*4,buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
    wind=ac.createGain();wind.gain.value=0;windF=ac.createBiquadFilter();windF.type='bandpass';windF.Q.value=.8;
    const air=keep(ac.createBufferSource());air.buffer=buf;air.loop=true;air.connect(windF);windF.connect(wind);wind.connect(out);air.start();
  }
  function sound(at){ // at: the second the picture has reached
    const n=ac.currentTime,zero=n-at,rush=CUT-RUSH; // near the end everything is sucked upwards, louder and faster, then cut off
    follow(out.gain,n,0,at?[[0,0],[.8,.8]]:[[0,.8]]);
    follow(hum.gain,n,at,[[0,MET],[3,.42],[rush,.55],[CUT,.65],[CUT+.05,0]]);
    follow(wet.gain,n,at,[[0,.5],[CUT,.5,'set'],[CUT+.05,0],[CUT+5,0,'set'],[CUT+7,.5]]);
    follow(humF.frequency,n,at,[[0,700],[rush,200,'exp'],[CUT,1800,'exp']]);
    for(const p of tones)follow(p,n,at,[[0,0],[rush,-400],[CUT,-1900]]);
    follow(wind.gain,n,at,[[0,0],[3,.05],[rush,.05],[CUT,calm?.3:1.5,'exp'],[CUT+.05,0]]);
    follow(windF.frequency,n,at,[[0,300],[rush,150,'exp'],[CUT,1700,'exp']]);
    if(at<CUT){const end=zero+CUT,o=keep(ac.createOscillator()),v=ac.createGain(); // what is left is a low drop into silence
      o.frequency.setValueAtTime(75,end);o.frequency.exponentialRampToValueAtTime(30,end+1.4);
      v.gain.setValueAtTime(0,n);v.gain.setValueAtTime(0,end);v.gain.linearRampToValueAtTime(calm?.1:.2,end+.02);v.gain.exponentialRampToValueAtTime(.0005,end+1.8);
      o.connect(v);v.connect(out);o.start(end);o.stop(end+1.9)}
    for(const b of BEATS)if(b>=at){const s=zero+b,k=keep(ac.createOscillator()),e=ac.createGain();
      k.frequency.setValueAtTime(80,s);k.frequency.exponentialRampToValueAtTime(40,s+.3);
      e.gain.setValueAtTime(0,n);e.gain.setValueAtTime(0,s);e.gain.linearRampToValueAtTime(calm?.15:.36,s+.02);e.gain.exponentialRampToValueAtTime(.0005,s+.9);
      k.connect(e);e.connect(out);k.start(s);k.stop(s+1)}
    stop();
  }
  function stop(){ // the guitar fades out
    if(!playing)return;
    const n=ac.currentTime,{s,g}=playing;g.gain.cancelScheduledValues(n);g.gain.setValueAtTime(g.gain.value,n);g.gain.linearRampToValueAtTime(0,n+1.2);s.stop(n+1.3);playing=null;
  }
  function rest(){ // back to the cliff, where nothing of this is heard yet
    const n=ac.currentTime,set=(p,v)=>{p.cancelScheduledValues(n);p.setValueAtTime(v,n)};
    set(hum.gain,0);set(humF.frequency,700);for(const p of tones)set(p,0);set(wind.gain,0);set(wet.gain,.5);set(out.gain,.8);stop();
  }
  const rise=at=>hum.gain.setTargetAtTime(HUM,at,RISE);
  function play(){ // the guitar comes in together with the picture of the street
    if(!song||playing)return;
    const n=ac.currentTime,s=keep(ac.createBufferSource()),g=ac.createGain();
    s.buffer=song;s.loop=true;s.loopStart=.5;s.loopEnd=48.5;s.connect(g);g.connect(wall?wall.f:out);
    g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(1,n+2.5);s.start(n,.5);playing={s,g};
  }
  // walls: 0 = out in the street, 1 = inside, where the guitar comes in softly through the open door. sec: how long the change takes
  function walls(k,sec){
    if(!ac||!out)return;
    if(!wall){if(!k)return;const f=ac.createBiquadFilter(),v=ac.createGain();f.type='lowpass';f.Q.value=.3;f.frequency.value=18000;f.connect(v);v.connect(out);wall={f,v};
      if(playing){playing.g.disconnect();playing.g.connect(f)}}
    const n=ac.currentTime;
    for(const[p,to]of[[wall.f.frequency,k?1500:18000],[wall.v.gain,k?.36:1]]){p.cancelScheduledValues(n);p.setValueAtTime(p.value,n);p.exponentialRampToValueAtTime(to,n+sec)}
  }
  return{setup,sound,play,walls,rest,rise};
}
