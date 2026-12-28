// Turns the live street into a film set, while the page loads and without touching any file: a camera that can move, the finely
// furnished room, nobody in the street, and a picture that also carries depth and sunlight (see moments/the-beginning/room-shaders.js).
import {FURNISH,INDOORS,LIGHT} from './room.glsl.js';
export function patch(path,s,bare){
  const r=(a,b)=>{if(!s.includes(a))throw new Error(path+': not found: '+a);s=s.replace(a,()=>b)};
  if(path.endsWith('street-shaders.js')){
    r('uniform vec2 R;uniform float T,','uniform vec3 cam;uniform mat3 M;uniform float tilt,pan;uniform vec2 R;uniform float T,');
    r('#define TILT .16','#define TILT tilt');
    r('u=(g_*2.-R)/R.y*wide;u.y-=TILT;vec3 ro=vec3(0,EYE,0),d=normalize(vec3(u,fov));','u=(g_*2.-R)/R.y*wide;u.y-=TILT;u.x+=pan;vec3 ro=cam,dl=normalize(vec3(u,fov)),d=M*dl;');
    r('float zz=1./d.z,tmax=66.*zz;bool gr=d.y<-.0005&&EYE/-d.y<tmax;if(gr)tmax=EYE/-d.y;','float zz=1./dl.z,tmax=66.*zz;bool gr=d.y<-.0005&&ro.y/-d.y<tmax;if(gr)tmax=ro.y/-d.y;');
    r('float t=3.1/max(abs(d.x),1e-4);','float t=abs(ro.x)>3.09?.01:(3.1-sign(d.x)*ro.x)/max(abs(d.x),1e-4);');
    r('if(t<tmax)for(int i=0;i<150;i++)','if(t<tmax)for(int i=0;i<480;i++)');
    r('if(D<min(.0010*t,.010))','if(D<clamp(.0008*t,.0003,.010))');
    r('n=vec3(0,1,0),alb;z=p.z;','n=vec3(0,1,0),alb;z=t*dl.z;');
    r('normal(p,.0025+.0006*t)','normal(p,min(.0025,.0003+.0009*t)+.0006*t)');
    r('oA=vec4(a,1./z);','oA=vec4(a,1./(z+behind));'); // the garden is further away than the glass one sees it through
    r('float z=1e3;','float z=1e3,behind=0.;');
    r(' if(in_&&FJ_==1&&pictured)seen(p,a,s,z);\n',''); // here the room itself is worked out
    // the room
    const f0=s.indexOf('void furnish(int j,vec3 q){'),f1=s.indexOf('\n}',f0)+3;s=s.slice(0,f0)+(bare?FURNISH.replace(/\n[^\n]*,27\.\);/,''):FURNISH)+s.slice(f1);
    const i0=s.indexOf('vec3 indoors(int j,vec3 q,vec3 n,float m){'),i1=s.indexOf('void main(){',i0);s=s.slice(0,i0)+INDOORS+LIGHT+s.slice(i1);
    r('alb=indoors(j,q,nl,m);gloss=0.;vec3 l=q-nook(j)-vec3(0,1.6,0);glow=vec3(1.02,.92,.90)*(m==23.?1.3:.40+.75/(1.+.8*dot(l,l)));','gloss=0.;alb=vec3(0);rq=q;rn=nl;rm=m;rj=j;');
    r('vec3 glow=vec3(0);','vec3 glow=vec3(0),rq,rn;float rm=0.;int rj=0;');
    r('if(in_){up=glow;ao=mix(1.,ao,.6);}','if(in_){float g_;vec3 dq=vec3(d.z,d.y,-d.x*sign(p.x));alb=indoors(rj,rq,rn,dq,rm,g_);up=roomLight(rj,rq,rn,dq,rm,g_,alb,ao);ao=1.;if(rm==30.)behind=GZ*dl.z;}');
  }
  if(path.endsWith('street.js')){
    r('export function createStreet(parts){',`export const view={p:[0,1.62,0],M:[1,0,0,0,1,0,0,0,1],tilt:.16,pan:0,f:1.45,zf:7.5,ap:.5};
const seeFrom=U=>{gl.uniform3fv(U.cam,view.p);gl.uniformMatrix3fv(U.M,false,view.M);gl.uniform1f(U.tilt,view.tilt);gl.uniform1f(U.pan,view.pan)};
export function createStreet(parts){`);
    r('const lens=()=>w<h?1.12:1.45;','const lens=()=>view.f;');
    r('WIDE=1.12','WIDE=1');
    r('const k=Math.min(1,1500/Math.max(W,H)),a=Math.round(W*k),b=Math.round(H*k);','const[a,b]=self.SIZE;');
    r('gl.uniform2f(U.R,a,b);','gl.uniform2f(U.R,a,b);seeFrom(U);');
    r('gl.uniform2f(U.R,tw,th);','gl.uniform2f(U.R,tw,th);if(U.cam)seeFrom(U);');
    r('gl.uniform1fv(U.lit,shops.map(o=>ease(o.lit)))','gl.uniform1fv(U.lit,new Float32Array(32).fill(1))');
    r('const waiting=()=>!doorPicture','const waiting=()=>false');
    r('sway+=((eye?0:want)-sway)*dt*(eye?1.6:.6);','sway=0;amb=1;zf=view.zf;ap=view.ap;');
    r('all.sort((a,b)=>b[2]-a[2]);','all.length=0;');
    r('gl.useProgram(things.p);','return 1;gl.useProgram(things.p);');
    r('  return{\n    draw:drawStreet,',`  self.film={view,build(passes){making.step=0;if(making.w){gl.bindFramebuffer(gl.FRAMEBUFFER,making.fb);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}makeStreet(1e9,passes,true)}};
  return{\n    draw:drawStreet,`);
  }
  if(path.endsWith('the-beginning/index.js'))r('scene=room.scene(T-OPEN,dt)','scene=null');
  if(path.endsWith('stage/stage.js'))r('self.moment={','self.shoot=passes=>{self.film.build(passes);picture(()=>moment.draw(1e3,0),clock);gl.finish()};\nself.moment={');
  if(path.endsWith('stage/canvas.js')){ // the canvas holds the picture above, and below it depth on the left and sunlight on the right
    r('const a=Math.max(2,Math.round(W*scale)),b=Math.max(2,Math.round(H*scale));','const a=self.SIZE[0],b=self.SIZE[1];');
    r('w=innerWidth;h=innerHeight;W=cv.width=Math.round(w*d);H=cv.height=Math.round(h*d)','[w,h]=self.SIZE;W=cv.width=w;H=cv.height=h*1.5');
    r('gl.uniform2f(U.R,W,H);gl.uniform1f(U.T,clock);','gl.uniform2f(U.R,W,H);gl.uniform1i(U.PA,1);gl.uniform1i(U.PS,2);gl.uniform1i(U.plain,self.PLAIN?1:0);');
  }
  if(path.endsWith('stage/shaders.js')){
    const i=s.indexOf('void main(){\n vec2 u=gl_FragCoord.xy/R;vec3 c=texture(S,u).rgb;');if(i<0)throw new Error('film');
    s=s.slice(0,i)+`uniform sampler2D PA,PS;uniform bool plain;
void film(vec2 u){`+s.slice(i).replace('void main(){\n vec2 u=gl_FragCoord.xy/R;','').replace('float n=fract(','float n=0.*fract(').replace(/\}`;\s*$/,`}
void main(){
 vec2 u=gl_FragCoord.xy/R;
 if(u.y>1./3.){u.y=(u.y-1./3.)*1.5;if(plain){film(u);return;}o=vec4(pow(clamp(texture(S,u).rgb/3.,0.,1.),vec3(1./2.2)),1);return;}
 u.y*=3.;bool right=u.x>.5;u.x=fract(u.x*2.);vec4 a=texture(PA,u),s=texture(PS,u);float n=max(s.a,1e-3);
 o=vec4(vec3(right?clamp(dot(s.rgb/n,vec3(.33))/.42,0.,1.):sqrt(clamp(a.a/n/3.2,0.,1.))),1);
}\`;
`);
    r('*expo;c=pow(','*.74;c=pow(');
  }
  return s;
}
