// The opening: a run to the edge of a cliff, a leap, the sea, and the bubbles that become the stars around the black hole.
// It waits for a click, and is over when the last bubble has turned into a star.
import {gl,hdr,w,h,tw,th,quadPass,drawMany,full} from '../../stage/canvas.js';
import {clock} from '../../stage/stage.js';
import {R,cl,ease,lerp,calm} from '../../stage/tools.js';
import {SPACE} from './timing.js';
import {createPath} from './leap-path.js';
import {COAST,HILLS,HILL_LIGHT,BLADE_V,BLADE_F,WATER,BUBBLE_V,BUBBLE_F} from './leap-shaders.js';

const OPENED=.32, BLADES=90000, BLADE=8, LEVELS=4;

export function createLeap(parts,hole){
  const coast=parts.program(null,COAST),blade=parts.program(BLADE_V,BLADE_F),water=parts.program(null,WATER),bubble=parts.program(BUBBLE_V,BUBBLE_F);
  const path=createPath(),s=path.s;

  // ---- The headlands across the water: worked out once, then only looked up ----
  const HW=2048,HH=1024,texture=()=>{const t=parts.keep('Texture',gl.createTexture());gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,hdr?gl.RGBA16F:gl.RGBA8,HW,HH,0,gl.RGBA,hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
    for(const k of['MIN','MAG'])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k+'_FILTER'],gl.LINEAR);
    for(const k of['S','T'])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_WRAP_'+k],gl.CLAMP_TO_EDGE);return t};
  const hills=texture(),light=texture(),bench=parts.keep('Framebuffer',gl.createFramebuffer());
  for(const[t,text]of[[hills,HILLS],[light,HILL_LIGHT]]){
    const P=parts.program(null,text);gl.bindFramebuffer(gl.FRAMEBUFFER,bench);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    gl.viewport(0,0,HW,HH);const U=quadPass(P);gl.uniform2f(U.R,HW,HH);gl.bindTexture(gl.TEXTURE_2D,hills);if(U.hills)gl.uniform1i(U.hills,0);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);

  // ---- The sky is a picture. Everything stays dark and waits until it is here ----
  const air=parts.keep('Texture',gl.createTexture());let clear=false,gone=false;
  gl.bindTexture(gl.TEXTURE_2D,air);gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([120,175,215,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  for(const k of['S','T'])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_WRAP_'+k],gl.CLAMP_TO_EDGE);
  const sky=new Image();sky.src=new URL('sky.jpg',import.meta.url).href;
  sky.decode().then(()=>{if(gone)return;
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,air);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,sky);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.generateMipmap(gl.TEXTURE_2D);
  }).catch(e=>console.error('sky',e)).finally(()=>{clear=true}); // without the picture the sky is plain, but the piece goes on

  // ---- Grass, sorted from far to near once: the run only ever goes forward ----
  const edge=x=>-.016*x*x+.55*Math.sin(x*.9)+.3*Math.sin(x*2.3+1)*Math.min(1,Math.abs(x));
  const grass=[];
  while(grass.length<BLADES){const k=R(-1,1),x=30*k*(.22+.78*Math.pow(Math.abs(k),1.3)),z=R(-39,1);if(z>edge(x)-.02)continue;
    // flowers grow in drifts
    const flower=Math.random()<(Math.sin(x*.42+z*.23)*Math.sin(z*.47-x*.17+2)>.3?.10:.014)?1:0;grass.push([x,z,R(.20,.52)*(flower?1.25:1),R(.005,.011),Math.random(),Math.random(),flower,Math.random()])}
  grass.sort((a,b)=>b[1]-a[1]);
  const field=parts.keep('VertexArray',gl.createVertexArray()),strip=parts.keep('Buffer',gl.createBuffer()),blades=parts.keep('Buffer',gl.createBuffer()),shape=[];
  for(let i=0;i<=LEVELS*2;i++)shape.push(-1,i/(LEVELS*2),1,i/(LEVELS*2));
  gl.bindVertexArray(field);
  gl.bindBuffer(gl.ARRAY_BUFFER,strip);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(shape),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,blades);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(grass.flat()),gl.STATIC_DRAW);
  for(const i of[1,2]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,BLADE*4,(i-1)*16);gl.vertexAttribDivisor(i,1)}
  gl.bindVertexArray(null);

  // ---- Bubbles: every near star of the black hole scene, and many more that only live in the water ----
  const bubbles=hole.motes.map(m=>({m,star:true}));
  for(let i=0;i<340;i++)bubbles.push({m:{x:R(-1.3,1.3),y:R(-1.1,1.1),z:Math.random(),s:R(.003,.006),c:[.72,.86,1],p:R(1.5,3)},star:false});
  for(const b of bubbles){b.size=.006+.030*Math.pow(Math.random(),2)+(Math.random()<.07?R(.015,.04):0);b.at=R(.65,1.9);b.long=R(.8,1.1);b.gone=R(1.9,2.7)}

  let run=0, seen=0, over=false; // run: how far the white water has rushed past; seen: seconds since the first picture
  const eye=(P,U)=>{gl.uniform2f(U.R,tw,th);gl.uniform3f(U.eye,s.x,Math.max(s.y,2.6-1.0*cl(s.wet/.3)),s.z);gl.uniform1f(U.pitch,s.pitch);gl.uniform1f(U.fov,1.6);gl.uniform1f(U.T,s.time)};
  function drawCoast(){
    eye(coast,quadPass(coast));
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,air);gl.uniform1i(coast.u.air,2);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,light);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,hills);
    gl.uniform1i(coast.u.hills,0);gl.uniform1i(coast.u.light,1);
    // how far the picture runs outwards while the shutter is open
    gl.uniform1f(coast.u.rush,calm||s.air<0?0:Math.min(.20,(s.wet>=0?200:s.fall)*.0033/Math.max(s.y,2.6)));
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    if(s.z>2)return;
    let n=0;while(n<BLADES&&grass[n][1]>s.z)n++;
    if(!n)return;
    gl.useProgram(blade.p);eye(blade,blade.u);gl.bindVertexArray(field);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,shape.length/2,n);gl.disable(gl.BLEND);
  }
  function drawWater(t){
    const U=quadPass(water),o=hole.now();
    gl.uniform2f(U.R,tw,th);gl.uniform2f(U.lean,o.leanX,o.leanY);gl.uniform1f(U.T,clock);gl.uniform1f(U.s,t);gl.uniform1f(U.run,run);
    gl.uniform1f(U.dark,ease(cl((t-.25)/1.5)));gl.uniform1f(U.open,cl((t-1.0)/(SPACE-1.0)));
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disable(gl.BLEND);
  }
  function drawBubbles(t){
    const{trip,leanX,leanY}=hole.now(),roll=-.20*ease(cl(t/SPACE)),fov=w<h?.95:1.25;
    // the same shade in front of the hole's heart as in its own scene, at its first second
    const k=1/(6.9*1.14),sin=Math.sqrt(k*k/(1/6.75+k*k*k)),rad=Math.tan(Math.asin(sin))*fov;
    gl.useProgram(bubble.p);const U=bubble.u;
    gl.uniform2f(U.R,tw,th);gl.uniform2f(U.lean,leanX,leanY);gl.uniform1f(U.rad,rad);gl.uniform1f(U.roll,roll);gl.uniform1f(U.T,clock);gl.uniform1f(U.hole,t<OPENED?.05+2.3*Math.pow(cl((t+.05)/.32),1.5):99);gl.uniform1f(U.rush,calm?0:3.2*Math.exp(-t/.42));
    const all=[];
    for(const b of bubbles){const turn=ease(cl((t-b.at)/b.long));const left=b.star?1:1-ease(cl((t-b.gone)/(SPACE-b.gone)));if(!left)continue; // those that are not needed any more fade out one by one
      const m=b.m;all.push([m.x,m.y,((m.z-trip)%1+1)%1*.96+.04,m.s,...m.c,m.p,b.size,turn,left*cl((t+.02)/.12),0,0,0,0,0,0,0,0,0])}
    all.sort((a,b)=>b[2]-a[2]);drawMany(bubble,all,false);
  }

  function advance(dt){
    if(!clear)return;
    path.advance(dt);seen+=dt;
    if(s.wet>=SPACE)over=true;
    else if(s.wet>=0){const v=calm?.25*Math.exp(-s.wet/.6):2.6*Math.exp(-s.wet/.62);run+=v*dt;hole.drift((v+.02*ease(cl(s.wet/SPACE)))*dt)}
  }
  function begin(){path.begin();hole.reset();run=seen=0;over=false}
  return{
    s,begin,advance,end(){gone=true},
    // waiting: a click starts the run. The leap at the edge comes by itself
    get waiting(){return!s.go&&seen>.4}, get running(){return s.go&&!over}, get over(){return over},
    go(){s.go=true},
    draw(){
      const t=s.wet;
      if(t<0){drawCoast();if(s.y<11&&s.air>1)drawWater((s.y-.25)/-210) // the water opens just before the eyes go under
        return{expo:.98*ease(cl(seen/.5)),day:.75}}
      if(t>.9)hole.draw(0,0,true);
      if(t<OPENED)drawCoast(); // the surface is still there around the opening
      drawWater(t);drawBubbles(t);
      const k=ease(cl(t/1.6));return{expo:lerp(.98,.72,k),day:lerp(.75,0,k)};
    },
    // use every program once while the picture is still dark, so that none of them has to load in the middle of the leap
    warm(){hole.draw(0,0);drawCoast();drawWater(.5);drawBubbles(.5);return{expo:0,day:.75}},
    // set the scene for a single frame, t seconds after the click; returns the seconds that are left after the leap, or -1
    still(t,tick){begin();seen=1;s.go=true;let i=0;for(;i<t*60&&!over;i++){advance(1/60);tick(1/60)}return over?t-i/60:-1},
  };
}
