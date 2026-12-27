// The canvas that all moments share, and the tools to draw on it
import {COMMON,FILM} from './shaders.js';

const $=i=>document.getElementById(i);
export const cv=$('c');
export const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
if(!gl){$('no').hidden=false;cv.hidden=true;throw new Error('WebGL2 is not available')}
export const QUAD=COMMON+'layout(location=0)in vec2 q;void main(){gl_Position=vec4(q,0,1);}';

export function uniforms(p){
  const u={};
  for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k.replace('[0]','')]=gl.getUniformLocation(p,k)}
  return u;
}
// Everything a moment makes on the graphics card goes through its own parts, so that free() can give it all back
export function createParts(){
  const made=[];
  const keep=(kind,x)=>{made.push([kind,x]);return x}; // kind: 'Texture', 'Framebuffer', 'Buffer', 'Program', ...
  const shader=(type,text)=>{const s=keep('Shader',gl.createShader(type));gl.shaderSource(s,text);gl.compileShader(s);return s};
  // vs may be null: then the program fills the whole picture
  const program=(vs,fs)=>{
    const p=keep('Program',gl.createProgram());
    for(const[t,s]of[[gl.VERTEX_SHADER,vs?COMMON+vs:QUAD],[gl.FRAGMENT_SHADER,COMMON+fs]]){const x=shader(t,s);
      if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));gl.attachShader(p,x)}
    gl.linkProgram(p);return{p,u:uniforms(p)};
  };
  const free=()=>{for(const[kind,x]of made.splice(0))gl['delete'+kind](x)};
  return{keep,shader,program,free};
}

export const full=gl.createVertexArray(), many=gl.createVertexArray(), corners=gl.createBuffer(), inst=gl.createBuffer(), MAX=1500, SIZE=20, data=new Float32Array(MAX*SIZE);
gl.bindBuffer(gl.ARRAY_BUFFER,corners);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
for(const v of[full,many]){gl.bindVertexArray(v);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)}
gl.bindBuffer(gl.ARRAY_BUFFER,inst);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
for(let i=1;i<6;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,SIZE*4,(i-1)*16);gl.vertexAttribDivisor(i,1)}
export function drawMany(P,all,additive){
  const n=Math.min(all.length,MAX);for(let i=0;i<n;i++)data.set(all[i],i*SIZE);
  gl.bindVertexArray(many);gl.bindBuffer(gl.ARRAY_BUFFER,inst);gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,n*SIZE);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,additive?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.disable(gl.BLEND);
}

export function quadPass(P){gl.useProgram(P.p);gl.bindVertexArray(full);return P.u}

// ---- The picture is drawn in high range first, then developed like film ----
export const hdr=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');
const film=createParts().program(null,FILM);
const tex=gl.createTexture(), fb=gl.createFramebuffer();
// w, h: size of the page; W, H: size of the canvas; tw, th: size of the picture before it is developed
export let w,h,W,H,tw=0,th=0;
let scale=.75;
export function setScale(s){scale=s}
function target(){
  const a=Math.max(2,Math.round(W*scale)),b=Math.max(2,Math.round(H*scale));if(a==tw&&b==th)return;
  tw=a;th=b;gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,hdr?gl.RGBA16F:gl.RGBA8,a,b,0,gl.RGBA,hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
}
function size(){const d=Math.min(devicePixelRatio||1,1.5);w=innerWidth;h=innerHeight;W=cv.width=Math.round(w*d);H=cv.height=Math.round(h*d)}
addEventListener('resize',size);size();
let slow=0,quick=0;
export function pace(ms){ // keep it smooth on weaker devices by drawing fewer pixels
  if(ms>1500)return;
  slow=ms>60?slow+6:ms>26?slow+1:Math.max(0,slow-2);quick=ms<18?quick+1:0;
  if(slow>24&&scale>.26){scale*=.82;slow=0;quick=-600}
  if(quick>400&&scale<.95){scale=Math.min(.95,scale*1.12);quick=0}
}
// draw() paints the picture and says how bright (expo) and how sunlit (day) to develop it; nothing means black
export function picture(draw,clock){
  target();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,tw,th);
  let look=draw();
  if(!look){gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);look={expo:0,day:0}}
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);
  const U=quadPass(film);gl.uniform2f(U.R,W,H);gl.uniform1f(U.T,clock);gl.uniform1f(U.expo,look.expo);gl.uniform1f(U.day,look.day);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
