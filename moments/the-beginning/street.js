// The new world: a busy street on a clear day, with its houses, plants and people
import {gl,w,h,W,H,tw,th,hdr,full,quadPass,drawMany,uniforms,QUAD} from '../../stage/canvas.js';
import {clock,mouse} from '../../stage/stage.js';
import {R,pick,cl,ease,lerp,calm} from '../../stage/tools.js';
import {COMMON} from '../../stage/shaders.js';
import {LENS,BUILD,STREET,THING_V,THING_F} from './street-shaders.js';

export function createStreet(parts){
  const street=parts.program(null,LENS+STREET), thing=parts.program(LENS+THING_V,LENS+THING_F);
  let amb=0,sway=0,ap=2.4,zf=30;
  const hand={moved:-99,ever:false}; // when the visitor last moved the pointer over the street, and whether they ever did

  // The street is built piece by piece while the black hole is on screen: several passes, each a little shifted, for clean edges
  const WIDE=1.12, PASSES=8, COLS=6, ROWS=4, slowCompile=gl.getExtension('KHR_parallel_shader_compile');
  const making={p:null,shaders:[],u:null,step:0,w:0,h:0,A:parts.keep('Texture',gl.createTexture()),S:parts.keep('Texture',gl.createTexture()),fb:parts.keep('Framebuffer',gl.createFramebuffer())};
  // the view through the open door on the left. The street waits for it; without it a simple room stands in
  let doorPicture=null;
  {const i=new Image(),x=parts.keep('Texture',gl.createTexture());
   i.onload=()=>{gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);
     for(const[p,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);
     gl.activeTexture(gl.TEXTURE0);doorPicture=x};
   i.onerror=()=>{doorPicture='none'};i.src=new URL('room/door.jpg',import.meta.url).href}
  const waiting=()=>!doorPicture;
  function makeStreet(tiles,passes=PASSES,wait=false){ // wait: do not go on without it
    const m=making;
    if(!m.p){
      m.p=parts.keep('Program',gl.createProgram());
      m.shaders=[parts.shader(gl.VERTEX_SHADER,QUAD),parts.shader(gl.FRAGMENT_SHADER,COMMON+LENS+BUILD)];
      for(const h of m.shaders)gl.attachShader(m.p,h);
      gl.linkProgram(m.p);
    }
    if(!m.u){
      if(slowCompile&&!wait&&!gl.getProgramParameter(m.p,slowCompile.COMPLETION_STATUS_KHR))return;
      if(!gl.getProgramParameter(m.p,gl.LINK_STATUS)){for(const h of m.shaders){const l=gl.getShaderInfoLog(h);if(l)console.error(l)}m.u={};m.bad=true;return}
      m.u=uniforms(m.p);
    }
    if(m.bad||waiting())return;
    const k=Math.min(1,1500/Math.max(W,H)),a=Math.round(W*k),b=Math.round(H*k);
    if(a!=m.w||b!=m.h){
      m.w=a;m.h=b;m.step=0;
      for(const x of[m.A,m.S]){gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,hdr?gl.RGBA16F:gl.RGBA8,a,b,0,gl.RGBA,hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
        for(const[p,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v)}
      gl.bindFramebuffer(gl.FRAMEBUFFER,m.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,m.A,0);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,m.S,0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    }
    const all=(hdr?passes:1)*COLS*ROWS;if(m.step>=all)return;
    gl.bindFramebuffer(gl.FRAMEBUFFER,m.fb);gl.viewport(0,0,a,b);gl.useProgram(m.p);gl.bindVertexArray(full);const U=m.u;
    gl.uniform2f(U.R,a,b);gl.uniform1f(U.wide,WIDE);gl.uniform1f(U.fov,lens());gl.uniform1f(U.amb,1);gl.uniform1f(U.T,0);
    const door=doorPicture&&doorPicture!='none';gl.uniform1i(U.DP,5);gl.uniform1i(U.pictured,door?1:0);if(door){gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,doorPicture);gl.activeTexture(gl.TEXTURE0)}
    gl.uniform4fv(U.HA,HAf);gl.uniform4fv(U.HB,HBf);gl.uniform3fv(U.HC,HCf);gl.uniform3fv(U.HD,HDf);
    gl.enable(gl.SCISSOR_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    for(let i=0;i<tiles&&m.step<all;i++,m.step++){
      const t=m.step%(COLS*ROWS),n=m.step/(COLS*ROWS)|0,x=t%COLS,y=t/COLS|0,x0=Math.floor(a*x/COLS),y0=Math.floor(b*y/ROWS);
      gl.scissor(x0,y0,Math.floor(a*(x+1)/COLS)-x0,Math.floor(b*(y+1)/ROWS)-y0);
      gl.uniform2f(U.jit,(n*.7549+.5)%1-.5,(n*.5698+.5)%1-.5);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);
  }
  const lens=()=>w<h?1.12:1.45;

  // ---- Who and what is in the street (metres; z runs away from the viewer) ----
  const EYE=1.62, HALF=4.6, TILT=.16;
  // style, width, how far from the middle of the street, height of the eaves, height of the roof, wall, second colour, variant
  // styles: 0 canal house 1650, 1 timber frame 1500, 2 painted lady 1890, 3 town house 1870, 4 southern house, 5 old Chinese house, 6 picture-house 1935, 7 garden
  const C={coral:[.88,.42,.38],rasp:[.70,.17,.29],sky:[.36,.62,.88],mint:[.45,.76,.68],lilac:[.66,.54,.86],navy:[.10,.18,.40],cream:[.90,.87,.86],blush:[.92,.66,.70],teal:[.08,.44,.50],peri:[.42,.50,.88],brick:[.62,.25,.25],white:[.90,.91,.94],oak:[.20,.13,.14],slate:[.25,.33,.48],red:[.62,.10,.13],green:[.12,.38,.30],stone:[.80,.76,.78],plum:[.38,.16,.36]};
  const houses=[[
    [4,3.6,5.2,4.6,.6,C.mint,C.rasp,.3],[1,4.2,4.35,5.7,1.9,[.86,.55,.52],C.oak,.2],[4,4.9,5.75,4.55,.75,C.coral,C.teal,.6],[0,2.9,5.0,5.95,1.5,C.rasp,C.navy,.8],[0,2.8,5.0,5.5,1.35,C.sky,C.rasp,.2],[7,3.4,5.7,1.1,0,C.white,C.teal,.4],
    [5,5.4,4.5,4.15,1.25,C.stone,C.red,.5],[2,4.4,5.4,5.3,1.5,C.lilac,C.teal,.7],[3,4.6,4.8,6.1,1.25,C.blush,C.slate,.3],[1,3.6,5.6,4.6,1.7,C.mint,C.navy,.9],[6,4.2,4.7,5.1,1.2,C.coral,C.navy,.1],[7,3.4,5.8,1.1,0,C.blush,C.navy,.6],[0,2.9,4.9,5.8,1.4,C.peri,C.white,.9],[4,4.6,5.5,4.4,.7,C.white,C.peri,.2],[5,5,4.7,4,1.2,C.stone,C.red,.8],[2,9,5.2,5,1.4,C.sky,C.rasp,.5]],[
    [3,4.4,5.0,5.2,1.2,C.cream,C.slate,.2],[2,4.5,4.4,5.0,1.5,C.sky,C.plum,.4],[5,5.3,5.6,3.75,1.25,C.white,C.red,.6],[6,3.7,4.5,4.9,1.15,C.mint,C.rasp,.3],[1,4.0,5.3,4.5,1.8,C.blush,C.navy,.7],[7,3.2,5.8,1.1,0,C.cream,C.rasp,.2],
    [0,2.8,4.7,5.8,1.45,C.teal,C.white,.7],[0,3.0,4.7,5.2,1.3,C.coral,C.navy,.3],[4,4.8,5.6,4.5,.75,C.peri,C.rasp,.8],[3,4.8,4.7,5.9,1.25,C.white,C.plum,.5],[5,5.2,5.4,4,1.25,C.stone,C.red,.1],[1,3.8,4.5,4.9,1.8,C.cream,C.green,.4],[2,4.4,5.4,5,1.4,C.lilac,C.navy,.9],[7,3.4,5.8,1.1,0,C.white,C.teal,.8],[6,4.2,4.8,4.8,1.1,C.blush,C.teal,.6],[4,9,5.3,4.4,.7,C.mint,C.navy,.3]]]
    .map(row=>{let z=0;return row.map(([style,w,X,eave,roof,wall,second,v])=>({style,X,eave,roof,wall,second,v,z0:z,z1:z+=w}))});
  const STEP=[.65,.60,1.35,.62,.62,.55,.35,.40];
  const HOUSE=j=>houses[j>15?1:0][j%16],flat=f=>new Float32Array(Array.from({length:32},(_,j)=>f(HOUSE(j))).flat());
  const HAf=flat(o=>[o.z0,o.z1,o.X,o.eave]),HBf=flat(o=>[o.style,o.v,o.roof,0]),HCf=flat(o=>o.wall),HDf=flat(o=>o.second);
  let shops,trees,people,doors;
  // the two open doors: which side, where, the height of the floor, how far the step or porch reaches out
  const DOORS=[[1,.24,.145,.50],[17,.555,.235,1.22]].map(([j,u,floor,reach])=>{const o=HOUSE(j);return{side:j<16?-1:1,z:o.z0+u*(o.z1-o.z0),X:o.X,floor,reach,street:o.X-STEP[o.style]-.30}});
  // the sky brightens together with the first stones, so the street never looks like a lamp in the night
  const dawn=(t,sum)=>Math.max(cl(sum/32*1.05),ease(cl((t+1)/5)));
  function build(){
    const lamp=o=>({lit:0,wait:.1+cl(o.z/60)*6+R(0,1.4)*cl((62-o.z)/14),ph:R(0,9),...o});
    shops=[];for(let i=0;i<32;i++)shops.push(lamp({x:i<16?-HALF:HALF,y:1.6,z:Math.max(2.5,(i%16+.5)*4.5)}));
      // things that grow, by kind: 0 round tree, 1 cypress, 2 hanging branches, 3 bush, 4 pot, 5 tall flower stems
    const G={spring:[.20,.38,.16],deep:[.10,.25,.17],silver:[.32,.42,.34],fresh:[.28,.46,.20],plum:[.36,.12,.20]};
    const F={cherry:[.95,.62,.72],snow:[.92,.92,.95],wisteria:[.55,.42,.88],rose:[.86,.24,.38],blue:[.32,.46,.92],coral:[.92,.44,.40],lilac:[.72,.56,.90],teal:[.30,.66,.74]};
    trees=[];
    const plant=(side,z,kind,s,leaf,flower,rich,out=.55)=>{const j=(side<0?0:16)+houses[side<0?0:1].findIndex(o=>z<o.z1),X=HOUSE(j).X-STEP[HOUSE(j).style]+.42;
      trees.push(lamp({x:side*(X-out),y:0,z,s,kind,leaf,flower,rich,k:Math.random(),bend:0}))};
    // left, then right: never two alike in a row
    plant(-1,8.6,2,.98,G.fresh,F.cherry,1.0,1.1);plant(-1,14.4,1,.98,G.deep,F.snow,0,.6);plant(-1,20.6,0,.92,G.spring,F.snow,.55,.9);plant(-1,28.5,2,1.0,G.silver,F.wisteria,.95,1);plant(-1,37,0,1,G.plum,F.rose,.3,.9);plant(-1,46,1,1.1,G.deep,F.snow,0,.6);
    plant(1,11.2,0,.86,G.plum,F.coral,.35,.9);plant(1,17.2,2,.95,G.fresh,F.wisteria,1.0,1.1);plant(1,24.5,1,1.05,G.silver,F.snow,0,.6);plant(1,31,0,1,G.spring,F.cherry,.9,.9);plant(1,40,2,1,G.fresh,F.snow,.95,1);
    const beds=[[3,G.spring,F.blue,.75],[4,G.fresh,F.rose,.8],[5,G.spring,F.lilac,.9],[4,G.silver,F.snow,.7],[3,G.deep,F.coral,.65],[5,G.fresh,F.rose,.9],[4,G.spring,F.wisteria,.8],[3,G.silver,F.cherry,.8],[5,G.deep,F.blue,.9],[4,G.fresh,F.coral,.75],[3,G.spring,F.snow,.7]];
    for(const side of[-1,1])for(let z=5.4,i=side<0?0:5;z<48;z+=R(1.3,3.0),i++){const[k,l,f_,q]=beds[i%beds.length];
      for(const o of DOORS)if(o.side==side&&z>o.z-1&&z<o.z+1.6)z=o.z+1.6; // keep the way to an open door free
      plant(side,z,k,k==3?R(.62,.92):k==4?R(.70,1.0):R(.75,1.0),l,f_,q,k==3?.42:.38)}
    // cloth: blues first, then white, rose, crimson, teal, lilac
    const cloth=[[.07,.13,.36],[.32,.52,.78],[.12,.26,.62],[.72,.74,.78],[.62,.65,.70],[.70,.30,.38],[.50,.09,.15],[.07,.36,.40],[.40,.31,.64],[.36,.60,.60],[.74,.54,.60],[.14,.17,.26]];
    // kinds: coat, puffer, skirt, robe, hoodie, cape, flowers, balloon child, child on shoulders, old, scarf, musician
    const KIND=[0,1,2,2,2,3,3,4,4,5,5,6,6,7,7,8,9,10,11,11];
    // paces, in metres a second: strolling, walking, in a hurry; children run, old people take their time
    const pace=k=>k==9?R(.28,.45):k==7?pick([R(.8,1.1),R(2,2.7)]):k==8?R(.6,.85):pick([R(.38,.65),R(.38,.65),R(.85,1.2),R(.85,1.2),R(.85,1.2),R(1.45,1.9)]);
    people=[];let bag=[];
    const one=o=>{
      if(!bag.length)bag=[...KIND].sort(()=>Math.random()-.5);
      const kind=o.kind??bag.pop(),c=pick(cloth);let c2=pick(cloth);while(c2==c)c2=pick(cloth);
      const p={x:0,z:9,d:1,v:pace(kind),beat:R(.86,1.18),now:0,stop:0,rest:R(3,30),hold:0,wx:R(0,6),ph:R(0,6),s:kind==7?R(.56,.68):R(.93,1.06),c,c2,k:Math.random(),up:0,kind,
        wide:kind==10?R(.72,.88):R(.80,1.32),tall:kind==10?R(1.08,1.20):kind==9?R(.88,.96):R(.90,1.12),lean:R(-.05,.05),...o};
      people.push(p);return p;
    };
    // they come in clusters with empty stretches between, not evenly spread
    const knots=Array.from({length:7},()=>R(4,47));
    for(let i=0;i<70;i++){
      const still=i%10==0,sd=pick([-1,1]);
      const p=one({x:still?sd*R(3.0,3.5):sd*R(.3,3.4),z:Math.random()<.62?cl(pick(knots)+R(-2.2,2.2),3.4,48):R(3.4,48),d:pick([-1,1])});
      p.now=p.v;p.home=p.x;
      if(still){p.v=p.now=0;p.rest=1e9} // some just stand and look into the windows
      const mates=Math.random();
      if(mates<.40){const with_=o=>{const m=one({...o,d:p.d});m.v=m.kind==7?Math.max(p.v,.6):p.v;m.now=m.v;m.home=m.x;m.boss=p;m.gap=m.z-p.z;p.leads=true};const s=p.x>0?-1:1;
        with_({x:p.x+s*R(.45,.62),z:p.z+R(-.2,.2),...(Math.random()<.3?{kind:7}:{})});if(mates<.11)with_({x:p.x+s*R(.95,1.2),z:p.z+R(-.3,.3)})}
    }
    // someone is already at home behind each open door
    doors=DOORS.map((o,i)=>({...o,wait:i?R(13,18):R(6,8),busy:null,inside:[]}));
    for(const o of doors){const p=one({x:o.side*(o.X+1.7),z:o.z+.3,d:-1,kind:pick([0,2,3,5,6,10])});p.v=Math.max(p.v,.6);p.home=p.x;p.hold=1e9;o.inside.push(p)}
  }
  // Now and then someone goes in or comes out, one at a time through each door
  function visits(dt){
    for(const o of doors){
      if(o.busy||o.closed||(o.wait-=dt)>0)continue;
      const street=[o.side*o.street,o.z],step=[o.side*(o.X-.15),o.z],back=[o.side*(o.X+1.7),o.z+.3];
      const near=people.filter(p=>!p.boss&&!p.leads&&!p.path&&p.hold<=0&&p.v>.3&&p.kind!=8&&p.z>2.4&&p.z<o.z+7&&(o.z-p.z)*p.d>-.5&&p.x*o.side>-1.5);
      let p;
      if(o.inside.length&&(o.inside.length>2||!near.length||Math.random()<.5)){p=o.inside.shift();p.hold=0;p.now=0;p.path=[step,street];p.out=true}
      else if(near.length){p=near.sort((a,b)=>Math.abs(a.z-o.z)-Math.abs(b.z-o.z))[0];p.path=[street,step,back];p.out=false}
      else{o.wait=2;continue}
      p.door=o;p.stop=0;o.busy=p;
    }
  }
  function visit(p,dt){ // walk from point to point; true while still on the way
    const o=p.door,[x,z]=p.path[0],dx=x-p.x,dz=z-p.z,l=Math.hypot(dx,dz),v=p.now*(calm?.4:1)*dt;
    p.goal=cl(p.v,.55,1.1);
    if(l>v+.03){p.x+=dx/l*v;p.z+=dz/l*v}else p.path.shift();
    if(!p.out&&p.path.length<3)p.d=1; // turning towards the door
    if(p.path.length)return true;
    o.busy=null;o.wait=R(12,26);p.path=null;p.home=p.x;
    if(p.out){p.d=pick([-1,1]);p.home=o.side*R(1.2,o.street);p.rest=R(8,25)}else{p.d=-1;p.face=-1;p.hold=1e9;o.inside.push(p)}
    return false;
  }
  build();

  // where a point of the street is on the page; side: how far the picture is moved sideways
  let side=0;
  const px=(x,y,z,f)=>[w/2+((x-sway)*f/z-side)*h/2, h/2-((y-EYE)*f/z+TILT)*h/2];
  function lightUp(o,f,t,dt){
    const[a,b]=px(o.x,o.y,o.z,f);
    if(clock-hand.moved<.5&&Math.hypot(a-mouse.x,b-mouse.y)<Math.max(110,Math.min(w,h)*.2))o.lit+=dt*1.6;
    if(t>o.wait*(hand.ever?1.4:1))o.lit+=dt*.46;
    o.lit=cl(o.lit);
  }
  // scene: only while someone looks into, or walks into, the open house (see room.js). It brings its own picture of the houses,
  // and the place the eyes are at
  function drawStreet(t,dt,scene){
    const f=lens(),eye=scene?.eye;let sum=0;side=scene?.pan||0;
    for(const o of shops){lightUp(o,f,t,dt);sum+=o.lit}
    amb+=(dawn(t,sum)-amb)*Math.min(1,dt*2.4);
    // the eye takes its time to focus: first what is close by, then further and further down the street
    const s=ease(cl(t/15));ap=lerp(2.6,.50,s);zf=1/lerp(1/2.6,1/7.5,ease(cl(t/11)));
    const want=calm?0:(hand.ever?(mouse.x/w-.5)*.16:0)+Math.sin(clock*.17)*.08;sway+=((eye?0:want)-sway)*dt*(eye?1.6:.6);
    if(eye){ap=lerp(ap,eye.ap,scene.mixed);zf=eye.zf}
    const common=U=>{gl.uniform2f(U.R,tw,th);gl.uniform1f(U.T,clock);gl.uniform1f(U.fov,f);gl.uniform1f(U.amb,amb);gl.uniform1f(U.zf,zf);gl.uniform1f(U.ap,ap);gl.uniform1f(U.sway,sway);if(U.HA)gl.uniform4fv(U.HA,HAf);if(U.HB)gl.uniform4fv(U.HB,HBf);if(U.HC)gl.uniform3fv(U.HC,HCf);if(U.HD)gl.uniform3fv(U.HD,HDf);if(U.wide)gl.uniform1f(U.wide,WIDE);if(U.PA)gl.uniform1i(U.PA,1);if(U.PS)gl.uniform1i(U.PS,2);if(U.lit)gl.uniform1fv(U.lit,shops.map(o=>ease(o.lit)));scene?.set(U,sway)};
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,making.A);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,making.S);gl.activeTexture(gl.TEXTURE0);
    if(!scene||scene.mixed<1){common(quadPass(street));gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
    scene?.paint(sway,making,WIDE);
    const things=scene?.mixed?scene.things:thing;

    const all=[];
    for(const o of trees){lightUp(o,f,t,dt);if(amb<.012)continue;
      const[a,b]=px(o.x,o.kind<3?2.2*o.s:.6*o.s,o.z,f),near=clock-hand.moved<.2?Math.exp(-((a-mouse.x)**2+(b-mouse.y)**2)/(h*.11)**2):0;
      o.bend+=(cl(mouse.vx*.12,-2.2,2.2)*near-o.bend)*Math.min(1,dt*(near>.05?6:1.6)); // a hand going past makes them sway
      const g=[...o.leaf,1],m=[0,0,o.k,o.kind,o.rich,o.bend*(o.kind<3?.5:1.6),0,...o.flower,0];all.push([o.x,0,o.z,o.s,...g,4,...m],[o.x,0,o.z+90,o.s,...g,5,...m])}
    visits(dt);
    for(const p of people){
      // everyone keeps their own time: some hurry, some dawdle, some stop to look and then go on
      const B=p.boss;
      if(B&&!B.gone){p.goal=B.goal??B.v;if(p.v>0&&Math.abs(p.z-B.z-p.gap)<4)p.goal=Math.max(0,p.goal+(B.z+p.gap-p.z)*p.d*.8)}
      else if(p.v>0){p.rest-=dt;if(p.rest<0){if(p.stop){p.stop=0;p.rest=R(6,34)}else{p.stop=Math.random()<(p.v<.9?.8:.25);p.rest=p.stop?R(1.5,6):R(6,20)}}p.goal=p.stop?0:p.v*(1+.12*Math.sin(clock*.6+p.wx))}
      else p.goal=0;
      p.now+=(p.goal-p.now)*Math.min(1,dt*2);
      const v=p.now*(calm?.4:1);
      if(p.hold>0){p.hold-=dt;continue} // out of sight for a while: the crowd swells and thins
      const going=p.path&&visit(p,dt);
      if(p.hold>0)continue;
      if(!going)p.z+=p.d*v*dt;
      if(p.z<1.5||p.z>50){p.z=p.z<1.5?50:1.5;if(!B)p.hold=Math.max(0,R(-3,9)*(1+Math.sin(clock*.11)));else{p.hold=B.hold;p.z=cl(B.z+p.gap,1.5,50)}}
      p.ph+=dt*p.beat*5.4*Math.sqrt(Math.max(v,0)/1.1)/Math.sqrt(p.s);p.amp=cl(Math.sqrt(v/1.05),.04,1.7);
      let push=(p.home+Math.sin(clock*.12*p.beat+p.wx)*.35*cl(v)-p.x)*.35; // drifting, and stepping aside for others
      for(const q of people)if(q!=p&&q!=B&&q.boss!=p&&Math.abs(q.z-p.z)<1.3&&Math.abs(q.x-p.x)<.62)push+=(p.x<q.x?-1:1)*.55*(v>q.now?1:.35);
      if(!going){p.x=cl(p.x+push*dt,-3.55,3.55);const row=houses[p.x<0?0:1];let lim=3.55;for(const o of row)if(o.z1>p.z-1.3&&o.z0<p.z+1.3)lim=Math.min(lim,o.X-STEP[o.style]-.22);if(Math.abs(p.x)>lim)p.x+=(Math.sign(p.x)*lim-p.x)*Math.min(1,dt*3)}
      // rest near someone walking your way and they raise a hand to you
      const[a,b]=px(p.x,1.2,p.z,f),near=p.d<0&&p.z<18&&p.kind!=7&&p.kind!=6&&clock-hand.moved>.35&&Math.hypot(a-mouse.x,b-mouse.y)<h*.62/p.z*f*.7;
      p.up+=((near?1:0)-p.up)*Math.min(1,dt*3);
      if(amb<.012)continue;
      p.face=cl((p.face??p.d)+p.d*dt*3.2,-1,1); // turning round: narrow for a moment, then the other side
      let rise=0,fade=0;for(const o of DOORS)if(p.x*o.side>0&&Math.abs(p.z-o.z)<1){const e=Math.abs(p.x)-o.X+o.reach;rise=o.floor*ease(cl((e+.25)/.35));fade=ease(cl((e+.45)/.6))}
      const g=[...p.c,p.face<0?1:0],tail=[p.ph,p.up,p.k,p.kind,p.wide*(.45+.55*Math.abs(p.face)),p.tall,p.lean+(p.now>1.4?.05*(p.k>.5?1:-1):0),...p.c2,p.amp];
      all.push([p.x,fade,p.z+90,p.s,...g,3,...tail],[p.x,rise,p.z,p.s,...g,2,...tail]);
    }
    if(eye){ // from here on what is far and what is near depends on where one stands
      const far=a=>(a[0]-eye.p[0])*eye.M[6]+(EYE-eye.p[1])*eye.M[7]+((a[2]>80?a[2]-90:a[2])-eye.p[2])*eye.M[8],seen=all.filter(a=>a[2]>80||far(a)>.35).map(a=>[a[2]>80?1e3+far(a):far(a),a]);
      seen.sort((a,b)=>b[0]-a[0]);all.length=0;for(const[,a]of seen)all.push(a);
    }else all.sort((a,b)=>b[2]-a[2]);
    for(const a of all)if(a[2]>80)a[2]-=90; // shadows lie under everything else
    gl.useProgram(things.p);common(things.u);drawMany(things,all);
    return .74;
  }

  // the open house on the left: where its doorway is on the page, and whether people go in and out
  const FRONT=[[-4.35,.12,4.10],[-4.35,2.35,4.10],[-3.42,.12,5.40],[-3.42,2.35,5.40]];
  function doorway(){const q=FRONT.map(([x,y,z])=>px(x,y,z,lens()));const X=q.map(a=>a[0]),Y=q.map(a=>a[1]);return[Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]}
  function keepClear(clear){
    const o=doors[0],p=o.busy;if(clear==!!o.closed)return;
    o.closed=clear;o.wait=R(8,16);if(!clear||!p||p.out)return;
    // someone who was just going in turns round and comes out again
    p.out=true;p.path=[[o.side*o.street,o.z]];
  }

  return{
    draw:drawStreet, doorway, keepClear, lens, make:makeStreet, PASSES,
    begin(){build();amb=0;hand.ever=false;hand.moved=-99},
    touched(){hand.moved=clock;hand.ever=true},
    // false while there is nothing to see yet
    get visible(){return making.bad||making.step>=COLS*ROWS},
    // set the scene for a single frame: t runs from the opening of the street, tick moves the clock
    still(from,to,tick){
      let T=from;
      for(;T<to;T+=.25){tick(.25);for(const o of[...shops,...trees])if(T-from>o.wait)o.lit=cl(o.lit+.115);let q=0;for(const o of shops)q+=o.lit;amb+=(dawn(T-from,q)-amb)*.45}
      return T;
    },
  };
}
