// What is heard: steps on grass, breath and soft wind; only wind in the air; then the sea closes over everything
import {ac,out,keep,soundOn} from '../../stage/sound.js';
import {R,cl} from '../../stage/tools.js';

// hum: starts the deep hum that belongs to the fall
export function createLeapSound(hum){
  let above,cover,noise,low,tone,lowF,toneF,lastStep=0,wasWet=false,wasAir=false;
  function setup(){
    above=ac.createGain();cover=ac.createBiquadFilter();cover.type='lowpass';cover.frequency.value=16000;above.connect(cover);cover.connect(out);
    const n=ac.sampleRate*4;noise=ac.createBuffer(1,n,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
    const wind=(type,f,q)=>{const s=keep(ac.createBufferSource()),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b);b.connect(g);g.connect(above);s.start(0,R(0,3));return[g,b]};
    [low,lowF]=wind('lowpass',220,.3);[tone,toneF]=wind('bandpass',420,5); // a round, airy note more than a hiss
  }
  const puff=(type,f,q,gain,rise,fall,at=0,to=above)=>{
    const n=ac.currentTime+at,s=keep(ac.createBufferSource()),b=ac.createBiquadFilter(),g=ac.createGain();
    s.buffer=noise;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(gain,n+rise);g.gain.exponentialRampToValueAtTime(.0004,n+rise+fall);
    s.connect(b);b.connect(g);g.connect(to);s.start(n,R(0,2));s.stop(n+rise+fall+.05);return b};
  const thud=(a,b,gain,fall,at=0,to=above)=>{
    const n=ac.currentTime+at,o=keep(ac.createOscillator()),g=ac.createGain();o.frequency.setValueAtTime(a,n);o.frequency.exponentialRampToValueAtTime(b,n+fall);
    g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(gain,n+.008);g.gain.exponentialRampToValueAtTime(.0005,n+fall);o.connect(g);g.connect(to);o.start(n);o.stop(n+fall+.05)};
  const to=(p,v,t)=>p.setTargetAtTime(v,ac.currentTime,t);
  function sound(s){ // from the start, or joining in where the picture is
    const n=ac.currentTime;above.gain.cancelScheduledValues(n);above.gain.setValueAtTime(0,n);above.gain.linearRampToValueAtTime(1,n+.35);
    cover.frequency.cancelScheduledValues(n);cover.frequency.setValueAtTime(16000,n);lastStep=1e9;wasAir=s.air>.2;wasWet=s.wet>.2;
    low.gain.cancelScheduledValues(n);low.gain.setValueAtTime(0,n);tone.gain.cancelScheduledValues(n);tone.gain.setValueAtTime(0,n);
    if(wasWet)hum(n);
  }
  function tick(s,clock){
    if(!soundOn()||!low)return;
    const step=Math.floor(s.steps);
    if(s.air<0){
      if(s.go&&step>lastStep){const k=.8+s.v*.03;thud(R(92,104),46,.30*k,.13);puff('lowpass',R(620,900),.4,.30*k,.006,.11);puff('bandpass',R(2300,3000),.8,.045*k,.02,.10,.02);
        if(step%4==0)puff('bandpass',1500,1.6,.065,.22,.16,.05);if(step%4==2)puff('bandpass',820,1.4,.095,.10,.34,.05)}
      lastStep=step;
    }else if(!wasAir){wasAir=true;thud(110,42,.42,.2);puff('lowpass',800,.4,.18,.006,.14);puff('bandpass',1700,1.5,.14,.42,.3,.06)} // one last push and a breath in
    // hanging in the air there is almost nothing to hear; then the wind grows with the speed
    const air=s.wet>=0||s.air<0?0:cl(s.fall/200),calmness=s.air<0?1:cl(s.air<1?1-s.air*1.2:0,.05),gust=.8+.2*Math.sin(clock*1.1)+.12*Math.sin(clock*2.7);
    if(s.wet<0){to(low.gain,(.20*calmness+.95*Math.pow(air,1.5))*gust,.12);to(lowF.frequency,220+700*air,.15);to(tone.gain,(.10*calmness+.62*Math.pow(air,1.5))*gust,.12);to(toneF.frequency,360+60*gust+520*air,.2);}
    else if(!wasWet){wasWet=true;
      const n=ac.currentTime;cover.frequency.cancelScheduledValues(n);cover.frequency.setValueAtTime(9000,n);cover.frequency.exponentialRampToValueAtTime(420,n+.28); // the sea closes over the ears
      thud(80,30,.30,1.1,.02,out);puff('lowpass',2200,.3,.62,.06,1.0);puff('lowpass',420,.6,.65,.10,2.2); // soft at its front: water gives way
      to(low.gain,0,.1);to(tone.gain,0,.08);
      for(let i=0;i<34;i++){const at=.12+1.9*Math.pow(Math.random(),1.5),f=R(240,760),m=n+at,o=keep(ac.createOscillator()),g=ac.createGain(); // bubbles, fewer and fewer, then a little higher
        o.frequency.setValueAtTime(f,m);o.frequency.exponentialRampToValueAtTime(f*R(1.5,2.2),m+.09);g.gain.setValueAtTime(0,m);g.gain.linearRampToValueAtTime(R(.02,.06),m+.012);g.gain.exponentialRampToValueAtTime(.0004,m+.11);o.connect(g);g.connect(out);o.start(m);o.stop(m+.13)}
      hum(n+.9);
    }
  }
  return{setup,sound,tick};
}
