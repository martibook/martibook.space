// The coast on a bright morning, the sea, and the bubbles that become stars
const LAND=`
uniform vec2 R;uniform vec3 eye;uniform float pitch,fov,T;
float landY(vec2 p){float e=clamp((p.y+4.)/4.,0.,2.);return 300.-.10*min(p.y,0.)+.12*sin(p.y*.13+p.x*.11)+.07*sin(p.y*.31+1.-p.x*.23)-.10*e*e;}
// the headland narrows towards the point where the viewer leaps
float edge(float x){return -.016*x*x+.55*sin(x*.9)+.3*sin(x*2.3+1.)*min(1.,abs(x));}
// A wide flat picture pulls things long towards its edges; a fully round one bends the horizon. This sits between:
// ROUND 0 is flat, 1 keeps every shape but curves straight lines
const float ROUND=.3;
vec3 gaze(vec2 u){vec2 a=u/(fov*(1.+ROUND));float k=dot(a,a),z=(sqrt(1.+k-k*ROUND*ROUND)-k*ROUND)/(1.+k);return vec3(a*(ROUND+z),z);}
// the great cloud lays its shade over the grass, and a broad path of sun runs through it towards the sea
float sunny(vec2 g){float q=g.x-.34*(g.y+20.)+2.6*sin(g.y*.31+g.x*.12)+1.1*sin(g.x*.47-g.y*.22+2.);
 return max(sst(-7.5,-2.,q)*sst(7.,2.,q),.75*sst(13.,18.,q));}
vec3 haze(){return vec3(.215,.315,.47);}
`;

// The sky with its clouds is a picture (sky.jpg), drawn beforehand as the whole dome: across, which way along the horizon;
// upwards, how high, with more room for what lies low. Its colours are stored at 1/1.5 of their strength
const DOME=`
const float SIDE=1.75,HIGH=1.2,STRENGTH=1.5;
vec2 dome(vec3 d){return vec2(clamp(atan(d.x,d.z)/SIDE*.5+.5,.001,.999),clamp(pow(max(asin(clamp(d.y,-1.,1.)),0.)/HIGH,.625),.001,.999));}`;

export const COAST=LAND+DOME+`
out vec4 o;
float fbm(vec3 p){float s=0.,k=.5;for(int i=0;i<5;i++){s+=k*ns(p);p=p*2.03+7.1;k*=.5;}return s;}
// the plain sky that lies on the water close by
vec3 plain(vec3 d){
 float e=max(d.y,0.);vec3 c=vec3(0.660,0.800,0.900);c=mix(c,vec3(0.360,0.620,0.880),sst(0.000,0.090,e));c=mix(c,vec3(0.130,0.410,0.820),sst(0.090,0.260,e));c=mix(c,vec3(0.050,0.235,0.700),sst(0.260,0.580,e));c=mix(c,vec3(0.035,0.170,0.580),sst(0.580,1.100,e));
 return c;}
uniform sampler2D air;
vec3 heaven(vec3 d,float soft){return textureLod(air,dome(d),soft).rgb*STRENGTH;}
vec3 sky(vec3 d){return heaven(d,0.);}
// Neighbouring headlands, as real hills: their heights, light and shade are prepared once (see HILLS below) and only looked up here
uniform sampler2D hills,light;
const vec4 BOX[2]=vec4[2](vec4(-800.,250.,740.,740.),vec4(400.,960.,1300.,1300.)); // corner x, z and size
vec2 place(int k,vec2 p){vec2 q=clamp((p-BOX[k].xy)/BOX[k].zw,.001,.999);return vec2((q.x+float(k))*.5,q.y);}
bool within(int k,vec2 p){vec2 q=(p-BOX[k].xy)/BOX[k].zw;return q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.;}
float hill(int k,vec2 p){return textureLod(hills,place(k,p),0.).r;}
vec3 veil(vec3 c,float t,float y){return mix(c,vec3(0.288,0.496,0.748),1.-exp(-t*.00050*(.55+.75*exp(-max(y,0.)*.013))));}
vec3 rock(int k,vec3 p,float t){
 vec4 l=textureLod(light,place(k,p.xz),0.);vec3 n=vec3(l.x,sqrt(max(.0,1.-l.x*l.x-l.y*l.y)),l.y);
 float s=k==0?1.:.45;
 // layers of stone, tilted and broken, and cracks that run down the face
 float bend=ns(vec3(p.x*.012,p.z*.012,3.))*26.+p.x*.10,lay=ns(vec3((p.y+bend)*.17*s,p.x*.012,p.z*.012))*.55+ns(vec3((p.y+bend)*.55*s,p.x*.03,p.z*.03))*.45;
 float crack=ns(vec3(p.x*.16*s,p.y*.028,p.z*.16*s))*.6+ns(vec3(p.x*.42*s,p.y*.07,p.z*.42*s))*.4;
 vec3 c=mix(vec3(.050,.052,.060),vec3(.165,.160,.162),sst(.18,.82,lay*.62+crack*.38));
 c*=.62+.62*sst(.2,.55,crack);
 float green=sst(.52,.74,n.y+.22*(ns(vec3(p*.09*s))-.5)+.10*(crack-.5));
 vec3 grass=mix(vec3(.026,.046,.038),vec3(.062,.088,.064),ns(vec3(p.xz*.035,1.))*.6+ns(vec3(p.xz*.21,2.))*.4);
 c=mix(c,grass*vec3(1.02,1.18,.72),green);
 c*=mix(.42,1.,sst(1.5,9.+5.*crack,p.y)); // wet and dark at the foot
 float sun=max(dot(n,normalize(k==0?vec3(.80,.42,-.20):vec3(-.80,.42,-.20))),0.)*l.z;
 c*=vec3(.46,.62,.92)*(.30+.70*n.y)*l.w*.95+vec3(1.12,1.02,1.08)*sun*1.35+vec3(.05,.08,.12);
 c=c*vec3(2.5,2.3,1.95);return veil(c,t,p.y);}
// walks along the view until it meets a hill
bool meet(int k,vec3 v,out vec3 p,out float t){
 vec2 a=(BOX[k].xy-eye.xz)/v.xz,b=(BOX[k].xy+BOX[k].zw-eye.xz)/v.xz,lo=min(a,b),hi=max(a,b);
 t=max(max(lo.x,lo.y),0.);float end=min(hi.x,hi.y),top=k==0?325.:420.;
 if(v.y<0.)t=max(t,(eye.y-top)/-v.y);
 if(v.y<0.)end=min(end,eye.y/-v.y);else end=min(end,(top-eye.y)/max(v.y,1e-5));
 if(end<=t)return false;
 float was=t,least=k==0?.8:2.4;
 for(int i=0;i<110;i++){p=eye+v*t;float d=p.y-hill(k,p.xz);
  if(d<0.){float x=was,y=t;for(int j=0;j<6;j++){t=(x+y)*.5;p=eye+v*t;if(p.y<hill(k,p.xz))y=t;else x=t;}t=y;p=eye+v*t;return p.y>.05;}
  if(t>=end)return false;was=t;t=min(end,t+max(least*(1.+float(i)*.045),d*.36));}
 return p.y-hill(k,p.xz)<least*4.;}
// Waves: many crossing ridges that mostly follow the wind, each pushed along by the ones before it.
// bent: the lines of the waves wander; rough: gusts leave some stretches lively and others almost smooth
vec2 bent;float rough;
void weather(vec2 p){
 bent=(vec2(ns(vec3(p*.011,3)),ns(vec3(p*.011,9)))-.5)*46.+(vec2(ns(vec3(p*.043,5)),ns(vec3(p*.043,12)))-.5)*13.+(vec2(ns(vec3(p*.17,6)),ns(vec3(p*.17,14)))-.5)*2.6;
 rough=mix(.45,1.35,sst(.28,.72,fbm(vec3(p.x*.006+T*.01,p.y*.013,T*.02))));}
float sea(vec2 p,float n,float ripple){
 vec2 o=p;p+=bent;float f=.105,w=1.,sum=0.,tot=0.;
 for(int i=0;i<26;i++){float k=float(i);if(k>=n)break;float q=h1(k+3.),a=.55+(q-.5)*mix(1.3,6.28,min(k/10.,1.));vec2 d=vec2(sin(a),cos(a));
  float m=(i<4?1.:rough)*min(1.,n-k),x=dot(d,p)*f-T*sqrt(9.8*f)*.62+h1(k+41.)*40.,v=exp(sin(x)-1.),g=v*cos(x);
  p-=d*g*w*m*.075/f;sum+=(v-.42)*w*m;tot+=w;w*=i<3?.90:.765;f*=1.17+.13*h1(k+17.);}
 // small ripples without any order
 float fine=ripple<.01?.5:ns(vec3(o*.9,T*.7))*.5+ns(vec3(mat2(.8,.6,-.6,.8)*o*2.1+7.,T*1.1))*.3+ns(vec3(mat2(.3,.95,-.95,.3)*o*4.7+3.,T*1.6))*.2;
 return sum/tot*2.7+(fine-.5)*.34*rough*ripple;}
uniform float rush;
// the sea from far away
vec3 ocean(vec3 v,inout vec3 p,inout float t){
 weather(p.xz);
 if(t<260.)for(int i=0;i<14;i++){float d=p.y-sea(p.xz,9.,0.);if(d<.01+t*.0004)break;d*=.75/max(-v.y,.25);t+=d;p+=v*d;}
 float ep=.03+t*mix(.0034,.0017,sst(150.,420.,t)),k=t<70.?26.:mix(26.,18.,sst(70.,900.,t));
 float tiny=mix(.30,1.,sst(90.,240.,t)),steep=mix(.95,1.9,sst(80.,260.,t)); // from close by no hard little edges
 float h=sea(p.xz,k,tiny),hx=sea(p.xz+vec2(ep,0),k,tiny),hz=sea(p.xz+vec2(0,ep),k,tiny);
 // far waves are too small to be seen one by one; there they only tilt the mirror, more where the wind blows
 float seen=1./(1.+t*.00075),far=sst(250.,1100.,t);
 // gusts draw long dark lanes over the water, and leave smooth pale ones between them
 vec2 g=mat2(.97,.24,-.24,.97)*p.xz;g+=(vec2(ns(vec3(g*.0016,2.)),ns(vec3(g*.0016,8.)))-.5)*520.;
 float lanes=fbm(vec3(g.x*.00075,g.y*.0032,T*.004))*.62+fbm(vec3(g.x*.0045,g.y*.017,T*.010+4.))*.38;
 float wind=mix(sst(.45,1.35,rough),sst(.36,.62,lanes),far);
 vec3 n=normalize(vec3((h-hx)/ep*seen*steep,1.,(h-hz)/ep*seen*steep));
 float c0=max(dot(n,-v),0.),fr=.025+.975*pow(1.-c0,5.)/(1.+2.4*wind*(1.-seen)+.5*far);
 vec3 r=reflect(v,n);r.y=abs(r.y)+(1.-seen)*(.035+.27*wind);r=normalize(r);
 vec3 mirror=mix(plain(r),heaven(r,3.5+1.5*far),sst(110.,300.,t));
 // the headlands lie dark on the water at their feet
 for(int i=0;i<2;i++){vec2 e=normalize(vec2(r.x+(ns(vec3(p.xz*.05,T*.3))-.5)*.25,max(r.z,.05)));float up=max(r.y,.06)*.62;
  if(p.z<BOX[i].y+BOX[i].w&&(i==0?p.x<60.:p.x>250.)){float hit=0.;
   for(int j=1;j<=9;j++){float w=float(j*j)*(i==0?3.2:7.);vec2 g=p.xz+e*w;if(within(i,g))hit=max(hit,sst(-6.,14.,hill(i,g)-w*up));}
   mirror=mix(mirror,veil(vec3(.10,.17,.17),t,0.),hit*.85);}}
 // each wave has a side that looks to the pale east and one that looks back into the night
 float side=(h-hz)/ep*steep*seen;
 vec3 deep=mix(vec3(.004,.050,.200),vec3(.016,.165,.440),sst(-.8,1.3,h));
 deep*=1.+clamp(-side*2.2,-.6,1.1);
 vec3 c=mix(deep,mirror,clamp(fr,0.,1.));
 float east=max(dot(r,normalize(vec3(0.,.16,1.))),0.);
 c+=vec3(.34,.33,.42)*pow(east,20.)*.19*sst(.0,.25,fr+.12)*(1.-far);
 // a broken path of light below the dawn: every slope that happens to lean the right way sends some of it up
 float path=atan(p.x-eye.x,p.z-eye.z)-.10,lean_=(h-hz)/ep*steep,spark=ns(vec3(p.x*.045,p.z*.011,T*.5))*.5+ns(vec3(p.x*.15,p.z*.037,T*.9))*.5;
 spark=mix(sst(.10,.75,-lean_)*1.1,.10+.75*sst(.48,.78,spark),sst(900.,2600.,t));
 c+=vec3(.42,.38,.33)*exp(-path*path*mix(14.,26.,far))*sst(150.,1500.,t)*spark*(1.-.45*wind);
 c+=vec3(.010,.022,.040)*sst(150.,500.,t);
 // small white crests where the wind is strongest, and old foam
 float crest=sst(.62,1.25,h)*wind*sst(.55,.78,ns(vec3(p.xz*.21,T*.35))*.6+ns(vec3(p.xz*.8,T*.5))*.4);
 float patchy=sst(.50,.72,fbm(vec3(p.xz*.055,T*.03))),lace=sst(.10,.0,abs(fbm(vec3(p.xz*.7,T*.12+3.))-.47))*sst(.35,.6,ns(vec3(p.xz*3.1,T*.3)));
 return mix(c,vec3(.88,.95,.98),clamp(patchy*lace*sst(-.2,.9,h)*.5*exp(-t*.004)+crest*.55*exp(-t*.0016),0.,1.));}
// light gathered into a soft, slowly moving net, as it is under every water surface
float glow(vec2 p,float t){ // smooth bands that fold into each other
 for(int i=1;i<5;i++){float k=float(i);p+=vec2(sin(p.y*1.1*k+t*.6+k*1.7),cos(p.x*1.2*k-t*.5+k*2.3))*.62/k;p=mat2(.8,.6,-.6,.8)*p;}
 return pow(1.-abs(sin(p.x)*cos(p.y*.8)),3.);}
// The sea from close by: smooth swells to look into. Light comes back from below the surface, and the sky lies on it only at a slant
vec3 water(vec3 v){
 float t=max(0.,(eye.y-.9)/max(-v.y,.05));vec3 p=eye+v*t;weather(p.xz);
 for(int i=0;i<2;i++){float d=(p.y-sea(p.xz,7.,0.))*.8/max(-v.y,.3);t+=d;p+=v*d;}
 float ep=.02+.006*eye.y,k=mix(21.,20.,sst(6.,46.,eye.y));
 float h=sea(p.xz,k,0.),hx=sea(p.xz+vec2(ep,0),k,0.),hz=sea(p.xz+vec2(0,ep),k,0.);
 vec3 n=normalize(vec3((h-hx)/ep,1.,(h-hz)/ep));
 float up=max(dot(n,-v),0.),fr=.02+.98*pow(1.-up,5.);
 vec3 r=reflect(v,n);r.y=abs(r.y);
 // look on into the water, bent at the surface: two veils of light at different depths, and the dark beneath
 vec3 in_=refract(v,n,.75);float down_=-in_.y;
 vec2 a=p.xz+in_.xz/-in_.y*3.,b=p.xz+in_.xz/-in_.y*11.;
 float veil=glow(a*.42,T*.9),deepveil=glow(b*.13+3.,T*.4),close=sst(17.,4.,eye.y),fine=close>0.?glow((p.xz+in_.xz/down_*1.1)*1.35+9.,T*1.3)*close:0.;
 float down=-in_.y; // straight down it is darkest
 vec3 c=mix(vec3(.016,.165,.440)*1.1,vec3(.004,.050,.200)*.75,sst(.62,1.,down));
 c+=vec3(.006,.060,.160)*deepveil+vec3(.020,.115,.225)*(veil*(1.-.45*close)+fine*.75)*(.35+.65*sst(-.6,1.,h));
 c+=vec3(.010,.080,.100)*sst(.1,1.3,h)*(1.-.5*up); // thin crests let more light through
 c=mix(c,plain(r)*1.3,clamp(fr*2.,0.,1.));
 // the pale east lies in smooth, bent patches on every slope that faces it
 float east=max(dot(r,normalize(vec3(.05,0.5,1.))),0.);
 return c+vec3(.27,.38,.56)*.2*pow(east,9.);}
void main(){
 vec2 u=(gl_FragCoord.xy*2.-R)/R.y;
 float cp=cos(pitch),sp=sin(pitch);
 vec3 f=vec3(0,sp,cp),y=vec3(0,cp,-sp),e_=gaze(u),v=f*e_.z+vec3(1,0,0)*e_.x+y*e_.y;
 vec3 c;bool ground=false;float met=1e9;float near=sst(120.,38.,eye.y);
 if(v.y<-.0002){
  // land
  // (it slopes down towards the edge, so that the sea is in view from the start)
  float t=0.,past=0.,end=min(v.z>.02?(1.5-eye.z)/v.z:90.,90.);vec2 g=eye.xz;bool hit=false;
  if(eye.z<2.&&end>0.)for(int i=1;i<=32;i++){float k=float(i)/32.;t=end*k*k;g=eye.xz+v.xz*t;
   if(eye.y+v.y*t<landY(g)){hit=true;break;}past=t;}
  if(hit){float a=past,b=t;for(int i=0;i<7;i++){t=(a+b)*.5;g=eye.xz+v.xz*t;if(eye.y+v.y*t<landY(g))b=t;else a=t;}
   if(g.y>edge(g.x))hit=false;}
  if(hit){ground=true;
   float n=ns(vec3(g*1.7,1))*.6+ns(vec3(g*7.,4))*.4,fine=ns(vec3(g.x*38.,g.y*14.,3));
   fine=mix(fine,.5,sst(4.,22.,t));
   c=mix(vec3(.014,.036,.040),vec3(.055,.105,.098),n*.6+fine*.5);
   c=mix(c,haze()*.62,1.-exp(-t*.010));c*=mix(vec3(.84,1.02,.84),vec3(2.42,2.36,1.10),sunny(g));
  }else{
   // sea
   t=max(0.,(eye.y-1.1)/-v.y);vec3 p=eye+v*t;
   if(near<1.)c=ocean(v,p,t);
   if(near>0.){vec3 q=vec3(0);
    // the closer and faster, the more the surface runs outwards in streaks, and the calmer its fine detail
    float jit=h1(dot(gl_FragCoord.xy,vec2(.131,.717))+fract(T)*7.);
    for(int i=0;i<4;i++){vec2 w=u*(1.-rush*(float(i)+jit)/4.);vec3 e=gaze(w);q+=water(f*e.z+vec3(1,0,0)*e.x+y*e.y);}
    c=mix(c,q/4.,near);}
   // surf at the foot of the headlands, coming and going
   for(int k=0;k<2;k++)if(within(k,p.xz)){float off=-textureLod(hills,place(k,p.xz),0.).g,far_=k==0?1.:2.;
    float swell=.5+.5*sin(off*.35/far_+T*.9+6.*ns(vec3(p.xz*.02,k))),torn=ns(vec3(p.xz*.13/far_,T*.3))*.55+ns(vec3(p.xz*.42/far_,T*.5))*.45;
    float foam_=sst(20.*far_,0.,off)*sst(.42,.72,torn*.8+.35*swell*sst(16.*far_,2.,off)+.30*sst(5.*far_,0.,off));
    c=mix(c,veil(vec3(.92,.96,.98),t,0.),foam_*.85);}
   {vec3 low=normalize(vec3(v.x,.012,v.z));
   c=mix(c,mix(plain(vec3(v.x,0,v.z)),heaven(low,3.)*vec3(.95,.97,1.),sst(110.,300.,t)),1.-exp(-t*mix(.00048,.000075,sst(110.,420.,t))));}
  }
 }else c=sky(v);
 if(!ground&&v.z>.02)for(int k=1;k>=0;k--){vec3 p;float t;if(meet(k,v,p,t)){c=rock(k,p,t);met=t;}}
 // thin mist lies low over the far water, well below the viewer
 if(!ground&&v.y<-.002){float t=(eye.y-75.)/-v.y;vec3 p=eye+v*t;
  float wisp=sst(.46,.80,fbm(vec3(p.x*.0042+T*.004,p.z*.0085,3.)));
  c=mix(c,vec3(0.288,0.496,0.748),wisp*.10*sst(330.,900.,t)*step(0.,t)*sst(0.,60.,met-t)*sst(5200.,1800.,t));}
 o=vec4(c,1);
}`;

// One blade of grass: bent, moved by the wind, thin at the tip. A few carry a small pale flower.
export const BLADE_V=LAND+`
layout(location=0)in vec2 q;layout(location=1)in vec4 A;layout(location=2)in vec4 B;
out float up,side,cover;flat out float kind;out vec3 tone;
void main(){
 float k=q.y;vec2 g=A.xy;float tall=A.z*(.72+.55*ns(vec3(g*.55,2)));
 float gust=.5+.5*sin(g.x*.35-g.y*.22-T*1.7)+.35*sin(g.x*1.1+g.y*.7-T*3.1+B.x*3.);
 vec2 bend=(vec2(cos(B.x*6.28),sin(B.x*6.28))*.32+vec2(-.42,.28)*gust*.6)*tall;
 vec3 p=vec3(g.x,landY(g)-.01,g.y);p.xz+=bend*k*k;p.y+=tall*(k-.16*k*k);
 vec3 d=p-eye;float cp=cos(pitch),sp=sin(pitch);
 float z=d.y*sp+d.z*cp,y=d.y*cp-d.z*sp;
 kind=B.z;float head=kind*sst(.80,.86,k);
 float wide=A.w*mix(1.-.88*k*k,1.,0.)*(1.-kind*.55)+head*.016,px=max(z,.05)/(fov*R.y*.5);
 cover=min(1.,wide/(px*.75));wide=max(wide,px*.75);
 float x=d.x+q.x*wide;
 cover*=sst(.25,.7,z);
 up=k;side=q.x;
 vec3 low=vec3(.014,.036,.040),high=mix(vec3(.075,.155,.135),vec3(.165,.225,.215),B.y);
 tone=mix(low,high,k*.8+.2*sst(0.,.3,k))*(.75+.5*B.w);tone=mix(tone,tone*1.25+.01,gust*.35*k);
 tone=mix(tone,haze()*.62,1.-exp(-z*.010));float sun=sunny(g);tone*=mix(vec3(.84,1.02,.84),vec3(2.42,2.36,1.10),sun);
 vec3 petal=B.w<.30?vec3(.92,.94,1.):B.w<.52?vec3(.98,.46,.42):B.w<.72?vec3(.66,.52,.96):B.w<.88?vec3(.98,.62,.74):vec3(.36,.56,1.);
 tone=mix(tone,petal*(.55+.45*sun),head);
 gl_Position=vec4(vec2(x*R.y/R.x,y)*fov*(1.+ROUND),0,ROUND*length(vec3(x,y,z))+z);
}`;
export const BLADE_F=`
in float up,side,cover;flat in float kind;in vec3 tone;out vec4 o;
void main(){float a=cover*(kind>.5&&up>.82?sst(1.,.5,length(vec2(side,(up-.92)*12.))):1.);o=vec4(tone*(1.-.18*side)*a,a);}`;

// Under water: white water first, then blue that sinks into the dark and lets the stars through
export const WATER=`
uniform vec2 R,lean;uniform float T,s,run,dark,open;out vec4 o;
float foam(vec2 p,float w){float a=0.,k=.5;for(int i=0;i<5;i++){a+=k*abs(ns(vec3(p,w))*2.-1.);p=mat2(.8,.6,-.6,.8)*p*2.1+3.7;w+=1.3;k*=.52;}return a;}
// small round bubbles packed side by side
float froth(vec2 p){vec2 i=floor(p),f=fract(p);float b=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),k=vec2(h3(vec3(i+g,1)),h3(vec3(i+g,2)));
  float q=.22+.38*h3(vec3(i+g,3)),d=length(g+k-f)/q;b=max(b,(.25+.75*d*d*d)*sst(1.,.88,d)+.5*exp(-dot(g+k-f+q*vec2(-.3,.3),g+k-f+q*vec2(-.3,.3))/(q*q)*30.));}
 return b;}
float white_(vec2 u,float z,float seed){vec2 p=u*exp2(-z*2.);
 return (1.-foam(p*3.6+seed,s*.7))*.62+(froth(p*13.+seed)*.6+froth(p*29.+seed*2.)*.4)*.46;}
void main(){
 vec2 u=(gl_FragCoord.xy*2.-R)/R.y+lean;float r=length(u);vec2 way=u/max(r,1e-3);
 // the shock runs outwards through the water and bends what is seen
 u+=way*sin(r*8.-s*17.)*.05*exp(-max(s,0.)*3.)*sst(0.,.5,r);
 // nothing in water runs perfectly straight: the plumes curl and break
 vec2 curl=vec2(ns(vec3(u*2.1+3.,run*.9)),ns(vec3(u*2.1+11.,run*.9)))-.5+(vec2(ns(vec3(u*5.7,run*1.6)),ns(vec3(u*5.7+7.,run*1.6)))-.5)*.5;
 vec2 torn=u+curl*(.10+.62*r);way=torn/max(length(torn),1e-3);
 float lr=log(length(torn)+.06);
 // the surface opens where the viewer goes in, and its ragged edge is swept out of sight
 float edge=2.7*pow(clamp((s+.05)/.32,0.,1.),1.5)*(.80+.55*curl.x+.40*curl.y+.22*ns(vec3(way*5.3+1.7,5)));
 edge+=3.*sst(.14,.29,s);
 float inside=s>.3?1.:sst(0.,.05+.22*edge,edge-r);
 // white water torn into long plumes that fly past; the way ahead stays clear
 float st=ns(vec3(way*2.6+1.3,lr*2.3-run*2.4))*.46+ns(vec3(way*6.5,lr*5.-run*5.2+5.))*.32+ns(vec3(way*15.,lr*11.-run*11.+9.))*.22;
 float amount=exp(-max(s,0.)*1.75)*sst(.12,1.15,r+.25*exp(-max(s,0.)*6.)),white=0.;
 if(amount>.02){
  float z=run*1.5,k1=fract(z),k2=fract(z+.5);
  float n=mix(white_(u,k1,floor(z)*5.),white_(u,k2,floor(z+.5)*5.+2.),abs(k1*2.-1.));
  white=sst(.86-.42*amount,1.22-.42*amount,st*.82+n*.46+curl.x*.35)*sst(.02,.12,amount)*.88;
 }
 float d=(r-edge)/(.03+.10*edge),lip=s>.3?0.:exp(-d*d)*sst(.30,.72,st+.18*foam(u*4.,s))*sst(-.05,-.02,s)*sst(.3,.12,s);
 white=max(white*inside,lip*.8);
 // looking down: deep and dark ahead, lighter around, with the day falling in from behind in long rays
 float soft=ns(vec3(u*1.3+4.,s*.5))*.6+ns(vec3(u*3.1,s*.6+3.))*.4;
 float rays=ns(vec3(way*2.2+.7,T*.12+r*.4))*.7+ns(vec3(way*6.,T*.2+4.))*.3;
 vec3 blue=mix(vec3(.004,.030,.095),vec3(.030,.175,.36),sst(.0,1.7,r))*(.72+.5*soft);
 blue+=vec3(.025,.095,.15)*sst(.42,.85,rays)*sst(.15,1.5,r);
 blue=mix(blue,vec3(.004,.016,.060)*(.6+.8*soft),dark);
 vec3 c=mix(blue,mix(vec3(.05,.22,.42),vec3(.43,.62,.80),sst(.15,.75,st)),white);
 // the dark opens from the middle, unevenly, like water clearing
 float a=1.-sst(0.,1.,open*2.3-r*.38-soft*.9);
 a=max(a*inside,white);
 o=vec4(c*a,a);
}`;

// A bubble and the star it becomes are one and the same thing: same place, same path, only its body shrinks to light.
// At turn = 1 this is exactly how the black hole scene draws its near stars.
export const BUBBLE_V=`
layout(location=0)in vec2 q;layout(location=1)in vec4 A;layout(location=2)in vec4 B;layout(location=3)in vec4 C;
uniform vec2 R,lean;uniform float rad,roll,T,rush,hole;
out vec2 w;flat out vec4 c;flat out float r,b,turn,show;
void main(){
 float z=A.z;turn=C.y;vec2 a=A.xy/z;float cr=cos(roll),sr=sin(roll);a=mat2(cr,-sr,sr,cr)*a;
 float grow=clamp(.42/z,.7,3.2);r=max(A.w*grow,.0030);
 a+=vec2(sin(T*5.+C.x*40.),cos(T*4.3+C.x*70.))*.010*grow*(1.-turn);
 b=mix(C.x*.42/max(z,.10),r*.9,1.-pow(1.-turn,2.2));
 float S=max(b*1.08,r*3.*sst(.1,.6,turn));
 float far=length(a),keep=mix(1.,sst(rad*.72,rad*1.12,far),turn);
 show=sst(1.,.80,z)*sst(.045,.12,z)*C.z;
 c=vec4(B.rgb,B.a*keep*(A.w*A.w)/(r*r)*grow);
 w=q*S;vec2 wob=vec2(1.+.10*sin(T*7.+C.x*300.),1.-.12*sin(T*7.+C.x*300.))*mix(vec2(1.12,.88),vec2(1),sst(.02,.0,b));wob=mix(wob,vec2(1),turn);
 vec2 pos=w*wob;
 // while the viewer still shoots downwards, bubbles are drawn out along their way
 vec2 way=far>1e-3?a/far:vec2(1,0);float pull=rush*min(far,1.6)*(1.-turn);pos+=way*dot(pos,way)*pull;show*=sst(hole,hole*.65,far)/(1.+pull*.35);gl_Position=vec4((a.x+pos.x-lean.x*.7*grow)*R.y/R.x,a.y+pos.y-lean.y*.7*grow,0,1);
}`;
export const BUBBLE_F=`
in vec2 w;flat in vec4 c;flat in float r,b,turn,show;out vec4 o;
void main(){
 float d=length(w)/b,e=fwidth(d)+.02,in_=sst(1.+e,1.-e,d);
 float rim=pow(min(d,1.),5.);vec2 p=w/b;
 float glint=exp(-dot(p-vec2(-.34,.42),p-vec2(-.34,.42))*26.)*sst(.004,.02,b)+.16*exp(-dot(p-vec2(.3,-.5),p-vec2(.3,-.5))*9.);
 float body=(1.-sst(.35,.95,turn))*show;
 vec3 bub=vec3(.55,.78,.96)*(.09+.62*rim)+vec3(1.)*glint*1.1;
 float a=in_*(.10+.45*rim)*body;
 float g=dot(w,w)/(r*r);vec3 star=c.rgb*c.a*(exp(-g*2.2)+.10*exp(-g*.55))*sst(.25,1.,turn)*(1.+9.*turn*(1.-turn))*show;
 o=vec4(bub*in_*body+star,a);
}`;

// The headlands, prepared once. First pass: height, and how far inland a place lies
const SHAPE=`
const vec4 BOX[2]=vec4[2](vec4(-800.,250.,740.,740.),vec4(400.,960.,1300.,1300.));
float ridge(vec3 p){return 1.-abs(ns(p)*2.-1.);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}`;
export const HILLS=SHAPE+`
uniform vec2 R;out vec4 o;
void main(){
 vec2 q=gl_FragCoord.xy/R;int k=q.x<.5?0:1;q.x=fract(q.x*2.);vec2 p=BOX[k].xy+q*BOX[k].zw;
 float big=k==0?1.:1.9;vec2 g=p/big;
 // the coast: coves and buttresses of several sizes, and narrow gullies cut into them
 float d=k==0?smin((p.y-(415.+.30*(p.x+150.)))*.96,(-165.-.10*(p.y-400.)-p.x),55.):smin(p.y-(1150.-.10*(p.x-560.)),(p.x-(560.+.25*(p.y-1150.)))*.97,110.);
 d+=(ns(vec3(g*.0095,1.))-.5)*110.*big+(ns(vec3(g*.026,2.))-.5)*44.*big+(ns(vec3(g*.070,3.))-.5)*15.*big;
 d-=pow(ridge(vec3(g*.034,4.)),5.)*17.*big+pow(ridge(vec3(g*.095,5.)),3.)*6.*big;
 float inland=max(d,0.),top=(k==0?178.:222.)+min(inland,260.*big)*(k==0?.24:.17)+(ns(vec3(g*.012,7.))-.5)*46.*big+(ns(vec3(g*.045,8.))-.5)*11.*big+(ns(vec3(g*.17,9.))-.5)*3.+30.*sst(.55,.95,q.y);
 // steep walls with ledges, less steep in places where the rock has slipped
 float wall=(24.+36.*ns(vec3(g*.017,10.)))*big,u=clamp(d/wall,0.,1.);
 float steps=u*11.+ns(vec3(g*.05,11.))*1.6,ledge=(floor(steps)+sst(.25,.95,fract(steps))-ns(vec3(g*.05,11.))*1.6)/11.;
 u=mix(u,clamp(ledge,0.,1.),.55*sst(0.,.12,u)*sst(1.,.85,u));u=pow(u,.72);
 float h=d>0.?top*u:-8.;
 o=vec4(h,d,0,1);
}`;
// Second pass: which way the ground faces, whether the dawn reaches it, and how open it lies to the sky
export const HILL_LIGHT=SHAPE+`
uniform vec2 R;uniform sampler2D hills;out vec4 o;
int k;float hill(vec2 p){vec2 q=clamp((p-BOX[k].xy)/BOX[k].zw,.001,.999);return max(textureLod(hills,vec2((q.x+float(k))*.5,q.y),0.).r,0.);}
void main(){
 vec2 q=gl_FragCoord.xy/R;k=q.x<.5?0:1;q.x=fract(q.x*2.);vec2 p=BOX[k].xy+q*BOX[k].zw;
 float e=BOX[k].z/1024.*1.2,h=hill(p),big=k==0?1.:1.9;
 vec3 n=normalize(vec3(hill(p-vec2(e,0))-hill(p+vec2(e,0)),2.*e,hill(p-vec2(0,e))-hill(p+vec2(0,e))));
 vec3 l=normalize(k==0?vec3(.80,.42,-.20):vec3(-.80,.42,-.20));float lit=1.;
 for(int i=1;i<48;i++){float s=float(i)*4.6*big;lit=min(lit,1.-clamp((hill(p+l.xz*s)-h-1.5-l.y*s)/(2.+s*.10),0.,1.));}
 float open=0.;for(int i=0;i<16;i++){float a=float(i)*2.399,s=(4.+float(i)*3.4)*big;open+=clamp((hill(p+vec2(cos(a),sin(a))*s)-h)/s,0.,1.6);}
 o=vec4(n.x,n.z,lit,1.-clamp(open/16.*.85,0.,.88));
}`;
