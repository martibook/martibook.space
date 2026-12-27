// The black hole. Lengths are in units of its own radius. No disk and no rings of light, only stars and the dark.
export const HOLE=`
uniform vec2 R;uniform float T,dist,elev,roll,fov;uniform vec2 lean;out vec4 o;
vec3 stars(vec3 d){
 vec3 c=vec3(0);
 for(int i=0;i<5;i++){float fi=float(i);vec3 q=d*(i==0?17.:i==1?38.:i==2?66.:i==3?104.:150.),id=floor(q);float h=h3(id+fi*31.),lim=i==0?.960:i==1?.925:i==2?.88:i==3?.84:.80;
  if(h>lim){vec3 f=fract(q)-.5+(vec3(h1(h*77.),h1(h*131.),h1(h*193.))-.5)*.45;float k=(h-lim)/(1.-lim),r2=dot(f,f);
   float b=i==0?exp(-r2*230.)*.75+exp(-r2*42.)*.11:exp(-r2*(i==1?64.:i==2?38.:26.));
   c+=b*mix(vec3(.55,.72,1),vec3(.96,.94,.98),h1(h*91.))*(i==0?.45+.9*k:i==1?.22+1.2*k*k:i==2?.12+.6*k*k:i==3?.07+.30*k*k:.04+.16*k)*(.82+.18*sin(T*.5+h*900.));}}
 // a wide band of distant light, soft and without any lines
 vec3 n=normalize(vec3(.35,.86,.36));float g=dot(d,n);
 float m=ns(d*3.+4.)*.6+ns(d*8.)*.4,l=ns(d*5.+9.)*.6+ns(d*17.)*.4;
 c+=exp(-g*g*9.)*(m*m)*mix(vec3(.05,.07,.15),vec3(.09,.12,.21),m)*sst(.2,.75,l)*1.5;
 return c;}
void main(){
 vec2 u=(gl_FragCoord.xy*2.-R)/R.y;
 float cr=cos(roll),sr=sin(roll);u=mat2(cr,-sr,sr,cr)*u+lean;
 vec3 p=dist*vec3(0,sin(elev),-cos(elev));
 vec3 f=normalize(-p),x=normalize(cross(vec3(0,1,0),f)),y=cross(f,x);
 vec3 v=normalize(f*fov+x*u.x+y*u.y);
 // light that comes closer than this never gets out: the hole is only the place where the stars are missing
 vec3 cx=cross(p,v);
 o=vec4(stars(v)*sst(6.4,8.6,dot(cx,cx)),1);
}`;

// Stars close to the viewer. They pass slowly during the fall; in the last moment they are pulled into lines.
export const MOTE_V=`
layout(location=0)in vec2 q;layout(location=1)in vec4 A;layout(location=2)in vec4 B;layout(location=3)in vec4 C;
uniform vec2 R,lean;uniform float fov,pull,rad,rush,roll;
out vec2 w;flat out vec4 c;flat out float len,r;
void main(){
 float z=A.z;vec2 a=A.xy*fov/z,b=A.xy*fov/(z+pull);
 float cr=cos(roll),sr=sin(roll);mat2 m=mat2(cr,-sr,sr,cr);a=m*a;b=m*b;
 float grow=clamp(.42/z,.7,3.2);r=max(A.w*grow,.0030);
 vec2 e=a-b;len=length(e);vec2 t=len>1e-5?e/len:vec2(1,0),n=vec2(-t.y,t.x);
 w=vec2(q.x*(len*.5+r*3.)+len*.5,q.y*r*3.);
 vec2 g=b+t*w.x+n*w.y-lean*.7*grow;
 // the hole itself stays black: nothing shines in front of its heart until the very end
 float far=length((a+b)*.5),keep=mix(sst(rad*.72,rad*1.12,far),sst(.03,.30,far),rush);
 c=vec4(B.rgb,B.a*keep*sst(1.,.80,z)*sst(.045,.12,z)*(A.w*A.w)/(r*r)*grow*grow/(1.+len/r*.16)*mix(1./grow,1.,rush*.6));
 gl_Position=vec4(g.x*R.y/R.x,g.y,0,1);
}`;
// ... and how each of them glows
export const MOTE_F=`
in vec2 w;flat in vec4 c;flat in float len,r;out vec4 o;
void main(){vec2 p=vec2(w.x-clamp(w.x,0.,len),w.y)/r;float d=dot(p,p);
 float tail=len>r?mix(.25,1.,clamp(w.x/len,0.,1.)):1.;
 o=vec4(c.rgb*c.a*tail*(exp(-d*2.2)+.10*exp(-d*.55)),0);}
`;
