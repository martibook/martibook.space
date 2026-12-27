// A hidden part of the street: the first house on the left stands open, and a click on its door leads inside, to a table with
// a sheet of paper under the lamp. A click on the sheet opens the PDF in a new tab, a click beside it leads back to the street.
//   street -> lead (the view settles) -> walk -> near (the sheet comes closer) -> read -> dark -> street
// Nothing of this is loaded before the street has long been there. In a window too narrow to show the door, a finger or the
// mouse can pull the view to the side.
import {gl,cv,w,h,tw,th,quadPass,QUAD} from '../../stage/canvas.js';
import {clock,mouse} from '../../stage/stage.js';
import {cl,ease,lerp,calm} from '../../stage/tools.js';
import {LENS,THING_V,THING_F} from './street-shaders.js';
import {SHOW,GLOW} from './room-shaders.js';
import {COMMON} from '../../stage/shaders.js';
import {createWalk,SHEET,SHEET_W,SHEET_H} from './walk.js';
import {loadCv,PDF} from './cv.js';

const OPENS=8, LOADS=12;      // seconds in the street until the door answers, and until its room is loaded
const NEAR=2600, DARK=1400;   // milliseconds: the sheet coming closer, the light going down on the way out
const LOOK=`
.room-desk{position:fixed;inset:0;overflow:hidden;visibility:hidden;outline:0;pointer-events:none;mix-blend-mode:multiply;scrollbar-width:none}
.room-desk::-webkit-scrollbar{display:none}
.room-desk>div{position:relative;overflow:hidden}
.room-desk .cv{position:absolute;top:0;left:0;transform-origin:0 0;opacity:0;cursor:pointer}
.room-table{position:fixed;top:0;left:0;max-width:none;transform-origin:0 0;opacity:0;visibility:hidden;pointer-events:none}
.room-dark{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity ${DARK}ms ease-in-out}`;
const file=(tall,name)=>new URL(`room/${tall?'tall':'wide'}-${name}`,import.meta.url).href;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const noHover=matchMedia('(hover:none)');
const WALKING='#define WALK\n';

export function createRoom(parts,street,sound){
  let state='street',set=null,gone=false;            // set: everything that belongs to one shape of window
  let mixed=0,pan=0,panTo=0,glow=0,rest=0,t=0,since=0; // rest: what is left of a sideways pull when the walk begins
  let held=null,pressed=null;  // pressed: where the press on the desk began, and whether words were marked then

  // ---- What lies over the picture: the sheet, the table without it, and the dark ----
  const make=(tag,cls,to=document.body)=>{const e=document.createElement(tag);e.className=cls;to.append(e);return e};
  const look=make('style','',document.head);look.textContent=LOOK;
  const table=make('img','room-table'),desk=make('div','room-desk'),hold=make('div','',desk),dark=make('div','room-dark');
  table.alt='';desk.tabIndex=-1;
  let paper=null;

  // ---- Programs, prepared without making the street wait ----
  const later=gl.getExtension('KHR_parallel_shader_compile'),programs={};
  function program(name,vs,fs){
    const p=parts.keep('Program',gl.createProgram());
    for(const[type,text]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]])gl.attachShader(p,parts.shader(type,text));
    gl.linkProgram(p);programs[name]={p,u:null};
  }
  function ready(name){
    const P=programs[name];if(!P||P.bad)return null;if(P.u)return P;
    if(later&&!gl.getProgramParameter(P.p,later.COMPLETION_STATUS_KHR))return null;
    if(!gl.getProgramParameter(P.p,gl.LINK_STATUS)){for(const s of gl.getAttachedShaders(P.p)){const l=gl.getShaderInfoLog(s);if(l)console.error(name,l)}P.bad=true;return null}
    P.u={};for(let i=0,n=gl.getProgramParameter(P.p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(P.p,i).name.replace('[0]','');P.u[k]=gl.getUniformLocation(P.p,k)}
    return P;
  }

  // ---- Films and pictures ----
  function texture(){const x=parts.keep('Texture',gl.createTexture());gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,x);
    for(const[p,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);gl.activeTexture(gl.TEXTURE0);return x}
  function fill(x,from){gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,from);gl.activeTexture(gl.TEXTURE0)}
  const picture=src=>new Promise((yes,no)=>{const i=new Image();i.onload=()=>yes(i);i.onerror=()=>no(new Error(src));i.src=src});
  function load(){
    const tall=w<h;if(set&&set.tall==tall)return set;
    set?.video.pause();if(set?.url)URL.revokeObjectURL(set.url);
    if(set)for(const x of[set.still,set.film])gl.deleteTexture(x);
    const s=set={tall,walk:createWalk(tall),still:null,film:null,fresh:false,at:0,playable:false,failed:false};
    if(!programs.show){program('show',QUAD,COMMON+SHOW);program('things',COMMON+WALKING+LENS+THING_V,COMMON+WALKING+LENS+THING_F);program('glowOver',QUAD,COMMON+WALKING+GLOW)}
    const v=s.video=document.createElement('video');v.muted=v.defaultMuted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';
    const frame=(_,m)=>{s.fresh=true;s.at=m.mediaTime;if(!gone&&set==s)v.requestVideoFrameCallback(frame)};
    if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(frame);else s.guess=true;
    s.words=paper?null:loadCv().then(c=>{if(gone||paper)return;paper=c;hold.append(c)}).catch(e=>{s.words=null;s.failed=true;console.error('cv',e)});
    s.all=(async()=>{
      const i=await picture(file(tall,'start.jpg'));if(gone||set!=s)return;
      s.still=texture();fill(s.still,i);s.film=texture();
      // the whole film first, so that it never has to stop in the doorway
      const r=await fetch(file(tall,'walk.mp4'));if(!r.ok)throw new Error('walk '+r.status);
      const b=await r.blob();if(gone||set!=s)return;
      const from=url=>new Promise((yes,no)=>{v.oncanplaythrough=yes;v.onerror=()=>no(new Error('film'));v.src=url;v.load();setTimeout(yes,6000)});
      await from(s.url=URL.createObjectURL(b)).catch(()=>from(file(tall,'walk.mp4')));if(gone||set!=s)return;
      await s.words;s.playable=v.readyState>=2;if(!s.playable)throw new Error('film');
    })().catch(e=>{s.failed=true;console.error('room',e)});
    return s;
  }

  // ---- The size of things in this window ----
  const wide=()=>w/h, STILL=s=>s.tall?1.6:1728/784, FILM=s=>s.tall?.75:1728/784;
  const reach=()=>{const a=wide();return w<h?Math.min(1.16,1.6-a):Math.max(0,1.7-a)}; // how far the view can be pulled to the side
  const eyeAt=(s,at)=>{const e=s.walk.at(at);e.shift=s.tall?e.pan:Math.max(-reach(),Math.min(0,e.door));return e};

  // ---- Hands ----
  const inside=()=>{const[a,b,c,d]=street.doorway(),p=12;return mouse.x>a-p&&mouse.x<c+p&&mouse.y>b-p&&mouse.y<d+p};
  const down=e=>{if(state=='street'&&since>OPENS&&reach()>.05)held={x:e.clientX,pan:panTo,id:e.pointerId}};
  const move=e=>{if(!held||e.pointerId!=held.id||state!='street')return;const dx=e.clientX-held.x;if(Math.abs(dx)<8&&!held.far)return;held.far=true;load();panTo=Math.max(-reach(),Math.min(reach(),held.pan-dx*2/h))};
  const up=()=>{held=null};
  const marked=()=>!getSelection().isCollapsed;
  const press=e=>{pressed={on:paper?.contains(e.target),x:e.clientX,y:e.clientY,marked:marked()}};
  const click=e=>{
    if(state!='read'||!pressed)return;
    const on=paper.contains(e.target);
    if(!on&&!pressed.on)return void leave(); // marking words may end beside the sheet
    // links keep their own way, and marking words or letting them go opens nothing
    if(on&&pressed.on&&!e.target.closest('a')&&!pressed.marked&&!marked()&&Math.hypot(e.clientX-pressed.x,e.clientY-pressed.y)<8)open(PDF,'_blank','noopener');
  };
  const key=e=>{if(e.key=='Escape'&&state=='read')leave()};
  const resize=()=>{if(state=='read'||state=='near'){const a=lay();put(a.end);hold.style.height=a.high+'px';frameTable(a,true)}panTo=Math.max(-reach(),Math.min(reach(),panTo))};
  cv.addEventListener('pointerdown',down);addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up);
  desk.addEventListener('pointerdown',press);desk.addEventListener('click',click);addEventListener('keydown',key);addEventListener('resize',resize);

  // ---- The sheet ----
  function lay(){ // start: as it lies in the last picture of the walk; end: close enough to read
    const width=Math.round(Math.min(w*.92,820)),pad=Math.round(width*.064),e=eyeAt(set,1e3),Z=Math.max(1,wide()/FILM(set));
    const s=paper.style;s.width=width+'px';s.padding=`${pad}px ${Math.round(pad*1.05)}px ${Math.round(pad*1.3)}px`;s.fontSize=width<560?'14.5px':'';
    const page=width*SHEET_H/SHEET_W,far=e.p[1]-SHEET[1],w0=SHEET_W*e.f*Z/far*h/2,h0=w0*SHEET_H/SHEET_W,top=Math.round(h*.09);
    const start={x:w/2-w0/2,y:h/2-h0/2,k:w0/width},end={x:(w-width)/2,y:top,k:1};
    return{width,page,start,end,Z,high:Math.max(h,paper.offsetHeight+top*2.4)};
  }
  const put=a=>{paper.style.transform=`translate(${a.x}px,${a.y}px) scale(${a.k})`};
  function follow(e,Z){ // the sheet seen from where one stands: the same picture as in the film, but in real words
    const s=paper.style,show=ease(cl((-e.left-.6)/.5));if(!show)return;
    const width=lay_.width,H=lay_.page,M=e.M,f=e.f*Z;
    const R=[M[0],M[1],M[2]],U=[M[3],M[4],M[5]],D=[M[6],M[7],M[8]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],see=a=>[dot(a,R),dot(a,U),dot(a,D)];
    const rx=[.768,0,.64],dn=[.64,0,-.768],a=SHEET.map((v,i)=>v-e.p[i]-rx[i]*SHEET_W/2-dn[i]*SHEET_H/2);
    const col=c=>[(c[2]*w+(c[0]*f-e.pan*Z*c[2])*h)/2,(c[2]*h-(c[1]*f+e.tilt*Z*c[2])*h)/2,c[2]];
    const X=col(see(rx.map(v=>v*SHEET_W/width))),Y=col(see(dn.map(v=>v*SHEET_H/H))),O=col(see(a)),n=O[2];
    s.transform=`matrix3d(${[X[0],X[1],0,X[2],Y[0],Y[1],0,Y[2],0,0,n,0,O[0],O[1],0,n].map(v=>(v/n).toFixed(9)).join()})`;
    s.opacity=show;desk.style.visibility='visible';
  }
  let lay_=null;
  function dress(){ // ready for the walk: only the first page of the sheet can be seen, as on the table
    lay_=lay();paper.style.transition='none';paper.style.background='#fff';paper.style.boxShadow='none';paper.style.opacity=0;
    paper.style.clipPath=`inset(0 0 ${Math.max(0,paper.offsetHeight-lay_.page)}px 0)`;
    desk.scrollTop=0;desk.style.mixBlendMode='';hold.style.height=h+'px';
  }
  function frameTable(a,close){ // the picture of the table moves with the sheet
    const s=set,H=h*a.Z,W=H*FILM(s),x=(w-W)/2,y=(h-H)/2,k=close?a.end.k/a.start.k:1,K=Math.max(1,k);
    table.style.width=W+'px';table.style.height=H+'px';
    const tx=close?w/2-(w/2-x)*K:x,ty=close?Math.min(0,Math.max(h-H*K,a.end.y+(y-a.start.y)*K)):y;table.style.transform=`translate(${tx}px,${ty}px) scale(${K})`;
  }
  async function come(quick){ // the sheet comes closer; quick: it is simply there
    const a=lay();state='near';lay_=a;
    table.src=file(set.tall,'table.jpg');await table.decode().catch(()=>{});if(gone)return;
    const c=paper.style,b=table.style;
    c.transition=b.transition='none';desk.style.visibility=b.visibility='visible';desk.style.mixBlendMode='normal';
    if(!quick){c.opacity=1;c.background='#ece8e7';c.clipPath=`inset(0 0 ${Math.max(0,paper.offsetHeight-a.page)}px 0)`;put(a.start);frameTable(a,false);b.opacity=0;table.offsetWidth;paper.offsetWidth;
      const how=`${NEAR}ms cubic-bezier(.45,0,.2,1)`;c.transition=`transform ${how},clip-path ${how},background 1.4s,box-shadow 1.4s`;b.transition=`transform ${how},opacity .7s`}
    c.opacity=b.opacity=1;c.background='#fff';c.clipPath='inset(0 0 0 0)';c.boxShadow='0 2px 5px #2004,0 16px 44px #2006';put(a.end);frameTable(a,true);
    if(!quick)await wait(NEAR);if(gone)return;
    c.transition=b.transition='none';c.clipPath='none';hold.style.height=a.high+'px';
    desk.style.overflowY='auto';desk.style.pointerEvents='auto';desk.focus({preventScroll:true});state='read';
  }
  function tidy(){
    for(const e of[desk,table])e.style.visibility='hidden';
    desk.style.overflowY=desk.style.pointerEvents='';if(paper)paper.style.opacity=0;table.style.opacity=0;
    set?.video.pause();street.keepClear(false);
  }
  async function leave(){ // the picture slowly goes dark, and then one is back in the street
    state='dark';desk.style.pointerEvents='none';sound.walls(0,DARK/1000*1.6);dark.style.opacity=1;await wait(DARK+80);if(gone)return;
    tidy();mixed=reach()>.05?1:0;pan=panTo;t=0;glow=0;
    dark.style.opacity=0;state='street';
  }
  async function dip(){ // without the walk: for those who asked for little motion, or when the film cannot be shown
    state='dip';dark.style.opacity=1;sound.walls(1,1.5);await wait(DARK+80);await set.all;await set.words;if(gone)return;
    if(!paper){dark.style.opacity=0;state='street';sound.walls(0,1);street.keepClear(false);return}
    const shown=come(true);dark.style.opacity=0;await shown;
  }
  function enter(){
    held=null;const s=load();street.keepClear(true);
    if(calm||s.failed)return void dip();
    state='lead';if(s.url)s.video.play().then(()=>{if(state=='lead')s.video.pause()},()=>{}); // a touch gives the right to play
  }
  function start(){
    const s=set;state='walk';t=0;s.at=0;rest=pan-eyeAt(s,0).shift;dress();s.video.currentTime=0;
    s.video.onended=()=>{if(state=='walk'&&set==s)come()};
    s.video.play().catch(e=>{console.error('room',e);if(state=='walk')dip()});
  }

  // ---- Once per frame. Gives the street its scene, or nothing while all is as usual ----
  function scene(now,dt){
    since=now;if(now>3&&!programs.glow)program('glow',QUAD,COMMON+GLOW);const busy=state!='street';
    if(!busy&&set&&set.tall!=(w<h)){mixed=pan=panTo=0;load()} // the phone was turned
    const s=set;
    if(!busy&&now>LOADS&&!set&&!navigator.connection?.saveData)load();
    // the lamp: brighter when the pointer comes near; where there is no pointer it breathes slowly
    let want=0;
    if(state=='lead')want=1;
    else if(!busy&&now>OPENS){const[a,b,c,d]=street.doorway(),x=(a+c)/2,y=(b+d)/2,u=Math.hypot(mouse.x-x,(mouse.y-y)*.8)/(h*.5);
      want=cl((1-u)/.55);if(want>.1)load();if(noHover.matches)want=c>0?.45-.45*Math.cos(clock*1.3):0}
    glow+=(want-glow)*Math.min(1,dt*3);
    if(state=='read'||state=='near'&&+getComputedStyle(table).opacity==1)return'hidden';
    const canShow=s?.still&&ready('show')&&ready('things')&&ready('glowOver');
    if(canShow&&(state=='lead'||state=='walk'||Math.abs(panTo)>.001||mixed))mixed=Math.min(1,mixed+dt/.35);
    if(state=='lead'){
      const goal=eyeAt(s,0).shift;if(mixed==1)pan+=(goal-pan)*Math.min(1,dt*4);
      if(s.failed||['show','things','glowOver'].some(n=>programs[n].bad)){s.failed=true;dip()}
      else if(mixed==1&&s.playable&&paper&&Math.abs(pan-goal)<(s.tall?Math.max(.02,(.75-wide())*.8):.12))start();
    }else if(state=='walk'){
      if(s.guess&&s.video.currentTime!=s.at){s.at=s.video.currentTime;s.fresh=true}
      if(s.fresh&&s.video.readyState>=2){fill(s.film,s.video);s.fresh=false;t=s.at;s.on=true}
      if(t>5.6&&!s.quiet){s.quiet=true;sound.walls(1,3.2)}
    }else if(!busy&&mixed==1)pan+=(panTo-pan)*Math.min(1,dt*9);
    if(state!='walk'&&state!='near'&&s){s.on=false;s.quiet=false}
    if(!mixed&&glow<.004)return null;

    const live=!mixed,moving=s?.on,e=live?null:eyeAt(s,moving?t:0),a=wide(),Z=live?1:lerp(1,Math.max(1,a/(moving?FILM(s):STILL(s))),moving?ease(cl(t/1.5)):0);
    if(e){
      if(moving){const left=rest*Math.exp(-t*2.6);pan=e.shift+left;e.shown=e.pan}else e.shown=0;
      e.pan=pan;
      if(state=='walk')follow({...e},Z);
    }
    const film=sway=>[moving?FILM(s):STILL(s),pan-e.shown,Z,sway*e.f];
    const bind=(U,sway)=>{gl.uniform1i(U.F,4);gl.uniform4f(U.film,...film(sway))};
    const things=programs.things;
    return{mixed,pan:live?0:pan,eye:e,things,
      set(U,sway){if(!e||!U.M)return;bind(U,sway);gl.uniform3f(U.cam,e.p[0]+sway,e.p[1],e.p[2]);gl.uniformMatrix3fv(U.M,false,e.M);gl.uniform1f(U.tilt,e.tilt*Z);gl.uniform1f(U.pan,pan*Z);gl.uniform1f(U.fov,e.f*Z)},
      paint(sway,made,WIDE){
        gl.enable(gl.BLEND);
        if(!live){gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,moving?s.film:s.still);gl.activeTexture(gl.TEXTURE0);
          const U=quadPass(programs.show);gl.uniform2f(U.R,tw,th);bind(U,sway);gl.uniform1f(U.mixed,mixed);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
        const shine=glow*(moving?cl(1-t/1.6):1),P=shine>.004&&ready(live?'glow':'glowOver');
        if(P){const U=quadPass(P);gl.uniform2f(U.R,tw,th);if(live){gl.uniform1i(U.PA,1);gl.uniform1i(U.PS,2);gl.uniform1f(U.wide,WIDE)}else bind(U,sway);
          gl.uniform1f(U.glow,shine);gl.uniform1f(U.fov,street.lens());gl.uniform1f(U.pan,live?0:pan);gl.uniform1f(U.sway,sway);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
        gl.disable(gl.BLEND);
      }};
  }
  return{
    scene,enter,
    get over(){return state=='street'&&since>OPENS&&inside()}, get away(){return state!='street'},
    reset(){ // the piece starts again
      since=0;mixed=pan=panTo=glow=0;held=null;
    },
    end(){
      gone=true;set?.video.pause();if(set?.url)URL.revokeObjectURL(set.url);
      for(const e of[look,table,desk,dark])e.remove();
      cv.removeEventListener('pointerdown',down);removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);removeEventListener('keydown',key);removeEventListener('resize',resize);
    },
  };
}
