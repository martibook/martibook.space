// The black hole. Lengths are in units of its own radius; each pixel's light ray is bent by gravity step by step.
export const HOLE=`
uniform vec2 R;uniform float T,dist,elev,roll,fov;uniform vec2 lean;out vec4 o;
float streak(float r,float a,float w){
 float t=0.,k=.5;for(int i=0;i<4;i++){float s=exp2(float(i));t+=k*ns(vec3(r*3.1*s+w,cos(a)*1.7*s,sin(a)*1.7*s));k*=.55;}return t;}
vec3 stars(vec3 d){
 vec3 c=vec3(0);
 for(int i=0;i<4;i++){float fi=float(i);vec3 q=d*(i==0?17.:i==1?40.:i==2?72.:115.),id=floor(q);float h=h3(id+fi*31.),lim=i==0?.972:i==1?.955:i==2?.93:.90;
  if(h>lim){vec3 f=fract(q)-.5+(vec3(h1(h*77.),h1(h*131.),h1(h*193.))-.5)*.45;float k=(h-lim)/(1.-lim),r2=dot(f,f);
   float b=i==0?exp(-r2*230.)*.75+exp(-r2*42.)*.11:exp(-r2*(i==1?64.:i==2?34.:24.));
   c+=b*mix(vec3(.55,.72,1),vec3(.94,.94,1),h1(h*91.))*(i==0?.45+.8*k:i==1?.22+1.1*k*k:i==2?.12+.5*k*k:.06+.20*k)*(.82+.18*sin(T*.5+h*900.));}}
 vec3 n=normalize(vec3(.35,.86,.36));float g=dot(d,n);
 float m=ns(d*3.+4.)*.6+ns(d*8.)*.4,l=ns(d*5.+9.)*.6+ns(d*17.)*.4;
 c+=exp(-g*g*22.)*(m*m)*mix(vec3(.05,.07,.13),vec3(.09,.12,.19),m)*sst(.2,.75,l)*1.2;
 return c;}
void main(){
 vec2 u=(gl_FragCoord.xy*2.-R)/R.y;
 float cr=cos(roll),sr=sin(roll);u=mat2(cr,-sr,sr,cr)*u+lean;
 vec3 p=dist*vec3(0,sin(elev),-cos(elev));
 vec3 f=normalize(-p),x=normalize(cross(vec3(0,1,0),f)),y=cross(f,x);
 vec3 v=normalize(f*fov+x*u.x+y*u.y);
 vec3 cx=cross(p,v);float hh=dot(cx,cx);
 vec3 c=vec3(0);float a=1.,turns=0.;bool eaten=false;
 p+=v*.05*h1(dot(gl_FragCoord.xy,vec2(.131,.717)));
 for(int i=0;i<190;i++){
  float r=length(p);
  if(r<1.){eaten=true;break;}
  if(r>24.&&dot(p,v)>0.)break;
  float s=r*(r<2.2?.042:r<5.?.07:.1);
  v-=1.5*hh*p/(r*r*r*r*r)*s;
  vec3 q=p+v*s;
  // thin glowing gas just above and below the disk
  float fr=length(p.xz),band=sst(2.3,3.6,fr)*sst(13.,5.,fr);
  c+=a*vec3(.16,.40,1.)*band*exp(-abs(p.y)*16./fr)*s*.035/(.3+fr*.12);
  if(p.y*q.y<0.){
   vec3 d=mix(p,q,p.y/(p.y-q.y));float e=length(d.xz);
   if(e>2.35&&e<14.){
    float an=atan(d.z,d.x),w=.95*pow(e,-1.5),cyc=26.,k1=fract(T/cyc),k2=fract(T/cyc+.5);
    float n1=streak(e,an+w*k1*cyc,floor(T/cyc)*7.),n2=streak(e,an+w*k2*cyc,floor(T/cyc+.5)*7.+3.);
    float n=mix(n1,n2,abs(k1*2.-1.));
    float fine=ns(vec3(e*26.,cos(an+w*k1*cyc)*2.,sin(an+w*k1*cyc)*2.));
    n=mix(n,.62,min(turns*.45,1.));fine=mix(fine,.5,min(turns*.6,1.));turns+=1.;
    n=sst(.26,.8,n);n=n*n*(.7+.6*fine);
    float edge=sst(2.35,2.9,e)*sst(14.,6.5,e);
    vec3 go=vec3(-d.z,0,d.x)/e;float be=min(.52,.62/sqrt(e-1.)); // the gas orbits at near light speed
    float dp=sqrt(1.-be*be)/(1.-be*dot(go,normalize(-v)))*sqrt(1.-1./e);
    float heat=pow(3./e,1.35);
    vec3 col=mix(vec3(.045,.17,.62),vec3(.60,.80,1.),clamp(heat*dp*1.1,0.,1.));
    float al=clamp(edge*(.34+n*1.25),0.,1.);
    c+=a*al*col*heat*pow(dp,2.6)*(.45+n*4.6);
    a*=1.-al*.93;
    if(a<.02)break;
   }}
  p=q;
 }
 if(!eaten)c+=a*stars(normalize(v));
 o=vec4(c,1);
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
