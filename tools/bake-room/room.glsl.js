// The room behind the open door on the left, as it is seen on the way in: much finer than the glimpse the street shows of it.
// It takes the place of the simple room in street-shaders.js while the pictures are made (see patch.js).
// Measures as in the street shader: q = (along the front, height, out towards the street); t = the same from the foot of the table.

// solid things
export const FURNISH=`
const vec2 PR=vec2(.64,.768),PV=vec2(.768,-.64); // right and up on the sheet, seen from above the table
const vec3 TABLE=vec3(3.05,.10,-1.85),LAMP=vec3(3.05,1.80,-1.85),PANE=vec3(2.10,1.19,-2.93);const vec2 GLASS=vec2(1.80,1.08); // the window: its middle, half its size
float lathe(vec3 t,float r0,float y,float h){return max(length(t.xz)-r0,abs(t.y-y)-h);}
vec3 spot(float i){float a=i*2.39996+.3,s=sqrt((i+.4)/15.);return vec3(cos(a)*s,1.-s*s*.85,sin(a)*s);} // where each blossom of the bunch sits
void pane(vec3 q){ // the window to the garden, from wall to wall and down to the floor
 vec3 c=q-PANE;
 U(max(b3(c,vec3(GLASS,.035)),-b2(c.xy,GLASS-.045)),34.);U(b3(c-vec3(0,0,-.012),vec3(GLASS-.03,.006)),30.);
 U(b3(vec3(abs(c.x)-.60,c.y,c.z),vec3(.018,GLASS.y-.03,.024)),34.);
}
void furnish(int j,vec3 q){
 if(room(j,q)>.3)return;
 if(j!=1){vec3 t=q-nook(j);float r_=length(t.xz);U(max(r_-.40,abs(t.y-.74)-.022),21.);U(max(r_-.045,abs(t.y-.37)-.37),21.);U(max(abs(length(t-vec3(0,1.72,0))-.20)-.012,1.70-t.y),23.);return;}
 // skirting board and a narrow moulding under the ceiling; the walls between them stay whole
 float in_=min(1.95-abs(q.x-2.10),1.37-abs(q.z+1.58)),floor_=q.y-.10; // from the nearest wall, from the floor
 float trim=min(max(in_-.018,floor_-.13),max(in_-.028,floor_-.022));trim=min(trim,(max(in_,0.)+max(2.38-q.y,0.)-.045)*.7);U(max(trim,room(j,q)-.004),34.);
 pane(q);
 vec3 t=q-TABLE;float r_=length(t.xz);
 if(r_<1.2){
  U(b2(vec2(r_-.20,t.y-.749),vec2(.215,.007))-.007,21.);U(max(abs(r_-.36)-.012,abs(t.y-.715)-.026),21.);       // the top and the ring under it
  float y=t.y,leg=.030+.022*exp(-pow((y-.42)*9.,2.))+.016*exp(-pow((y-.60)*26.,2.))+.018*exp(-pow((y-.20)*22.,2.))+.012*exp(-pow((y-.66)*30.,2.));
  U(max(r_-leg,abs(y-.42)-.30)*.8,21.);
  float a=atan(t.z,t.x),s3=a-2.0944*floor(a/2.0944+.5);vec3 g=vec3(r_*cos(s3),y,r_*sin(s3)); // three curved feet
  U((b2(vec2(length(g.xy-vec2(.02,-.165))-.36,g.z),vec2(.018,.020))-.006)*.8+max(0.,.02-y)*.0+step(.40,g.x)*0.+max(0.,-(y-.012))+max(0.,(.16-g.x)*-.0),21.);
  // a round woven rug
  U(b2(vec2(r_-.42,t.y-.006),vec2(.43,.005))-.004,24.);
  // the vase and its flowers stand behind the sheet
  vec3 v=t-vec3(PV.x*.27,.763,PV.y*.27);float vr=length(v.xz);
  U((abs(max(vr-(.036+.026*sin(clamp(v.y,0.,.22)*15.5+.35)+.012*sst(.17,.22,v.y)),0.)+max(max(v.y-.215,-v.y),0.))-.0035)*.7,25.);U(max(vr-.03,abs(v.y-.10)-.10),25.);
  vec3 f_=v-vec3(0,.225,0);
  if(length(f_-vec3(0,.10,0))<.34){
   for(int i=0;i<15;i++){float fi=float(i);vec3 s_=spot(fi)*vec3(.150,.175,.150),c=f_-s_;float R_=.046+.020*h1(fi*3.3);float l=length(c);
    if(l<R_+.05){vec3 n_=normalize(s_+vec3(0,.05,0));float up=dot(c,n_),an=atan(dot(c,normalize(cross(n_,vec3(.3,.1,.9)))),dot(c,normalize(cross(n_,cross(n_,vec3(.3,.1,.9)))))),ru=sqrt(max(l*l-up*up,0.));
     float pet=.0065*sin(an*5.+ru*190.+fi)+.0045*sin(an*8.-ru*260.+fi*2.);U((l-R_-pet+.35*max(0.,up-R_*.55))*.55,40.+fi);}else U(l-R_-.012,40.+fi);
    vec3 lc=f_-s_*1.02-vec3(sin(fi*4.1),-.25,cos(fi*4.1))*.052;vec2 d2=normalize(vec2(sin(fi*4.1),cos(fi*4.1)));vec3 lq=vec3(dot(lc.xz,d2),lc.y+.9*dot(lc.xz,d2)*dot(lc.xz,d2)*4.,dot(lc.xz,vec2(d2.y,-d2.x)));
    U((length(lq/vec3(.062,.0065,.028))-1.)*.0065*.8,37.);
    if(i<8){vec3 e_=s_;float hh=clamp(dot(f_+vec3(0,.12,0),e_+vec3(0,.12,0))/dot(e_+vec3(0,.12,0),e_+vec3(0,.12,0)),0.,1.);U(length(f_+vec3(0,.12,0)-(e_+vec3(0,.12,0))*hh)-.0032,37.);}}}else U(length(f_-vec3(0,.10,0))-.29,37.);
  // the sheet and a pencil beside it
  vec2 s_=vec2(dot(t.xz,PR),dot(t.xz,PV)+.12);
  U(b3(vec3(s_.x,t.y-.7645,s_.y),vec3(.108,.0010,.1397)),27.);
  vec3 p_=vec3(s_.x-.150,t.y-.7680,s_.y+.02);p_.xz=mat2(.985,-.174,.174,.985)*p_.xz;U(max(max(abs(p_.x)*.866+abs(p_.y)*.5,abs(p_.y))-.0037,abs(p_.z)-.082),35.);U(max(length(p_.xy)-.0037*(1.-(p_.z-.082)/.020),abs(p_.z-.092)-.010),36.);
 }else U(r_-.95,21.);
 // the lamp: an open shade of milky glass on a cord, with a cap
 vec3 l_=t-vec3(0,1.72,0);float lr=length(l_.xz);
 if(lr<.5){U(max(abs(length(l_/vec3(1.,.92,1.))-.205)-.0045,-l_.y-.02)*.9,23.);U(length(l_-vec3(0,.075,0))-.042,31.);U(max(lr-.030,abs(l_.y-.200)-.028),39.);U(max(lr-.0045,.18-l_.y),39.);U(max(lr-.05,abs(q.y-2.372)-.012),34.);}else U(lr-.3,23.);
}
`;

// what they are made of. shine = how much it shines
export const INDOORS=`
float grain(vec2 p,float s){p.y+=.10*ns(vec3(p*vec2(1.2,5.),s));float r=ns(vec3(p.x*1.3,p.y*24.,s));return .55*r+.28*ns(vec3(p.x*3.,p.y*78.,s+3.))+.17*ns(vec3(p.x*9.,p.y*190.,s+7.));}
const vec3 GSUN=normalize(vec3(.52,.70,-.42)); // from behind the house, so that all that is seen of the garden lies in the sun
// The garden behind the window. g = (along the window, away from it); p = the same with the height in between
float land(vec2 g){ // tufts of grass close by, a gentle slope, and hills far away
 float d=g.y,y=max(-.055*max(d-3.,0.)-.02,-2.6)-.05;
 if(d<14.)y+=sst(14.,5.,d)*(.045*ns(vec3(g*vec2(38.,31.),1.))+.030*ns(vec3(g*vec2(95.,80.),6.))+.10*ns(vec3(g*2.3,4.)));
 if(d>26.)y+=5.2*sst(26.,75.,d)*(.45+.75*ns(vec3(g*.035,3.)));
 if(d>4.)y+=.20*sst(4.,9.,d)*(ns(vec3(g*.35,8.))-.5);
 return y;}
float trees(vec3 p,out float id){id=0.;if(p.z<21.)return 22.5-p.z;if(p.z>52.)return p.z-49.;float r=1e3; // a few, far from each other
 for(int i=0;i<9;i++){float f=float(i);vec2 c=vec2(-44.+f*11.5+5.*(h1(f*3.1)-.5),27.+17.*h1(f*5.7+2.));float H=2.3*(.87+.565*h1(f*9.1)),l=length(p.xz-c);
  if(l>H*1.4){r=min(r,l-H*1.1);continue;}
  vec3 q=p-vec3(c.x,land(c),c.y);float crown=length(q-vec3(0,H*1.35,0))-H*(.40+.10*h1((9.6+f)*3.));
  for(int k=0;k<4;k++){float a=float(k)*2.4+f;crown=min(crown,length(q-vec3(cos(a)*.294*H,H*(.80+.13*float(k)),sin(a)*.294*H))-H*(.40+.10*h1(a*3.)));}
  crown-=.40*ns(q*1.9+f)+.20*ns(q*5.3)-.28;float trunk=max(length(q.xz)-.06*H,q.y-H*.9);
  if(crown<r){r=crown;id=2.+f;}if(trunk<r){r=trunk;id=1.;}}
 return r;}
vec2 outside(vec3 p){float id,g=(p.y-land(p.xz))*.75,t=trees(p,id)*.7;return t<g?vec2(t,id):vec2(g,0.);}
float GZ; // how far behind the glass the thing is that one sees there
vec3 garden(vec3 q,vec3 dq){ // seen through the point q of the window, looking along dq: grass and small flowers right up to the glass, then trees, hills and the sky
 vec3 o=vec3(q.x-PANE.x,q.y,PANE.z-q.z),d=vec3(dq.xy,-dq.z);float t=.02;vec2 h=vec2(1.,0.);bool hit=false;
 for(int i=0;i<170;i++){h=outside(o+d*t);if(h.x<.0012*t+.001){hit=true;break;}t+=h.x;if(t>95.||(d.y>0.&&o.y+d.y*t>9.))break;}
 GZ=hit?t:90.;
 if(!hit){
  vec3 air=mix(vec3(.80,.91,1.04),vec3(.26,.52,1.0),pow(sst(-.06,.50,max(d.y,0.)),.6));
  vec2 c=d.xz/(max(d.y,0.)+.10);float cl=ns(vec3(c*.75,4.))*.55+ns(vec3(c*1.7,9.))*.28+ns(vec3(c*4.1,2.))*.17;
  return mix(air,mix(vec3(.86,.89,.96),vec3(1.12),sst(.50,.72,cl)),sst(.53,.66,cl)*sst(.02,.14,d.y)*.95);}
 vec3 p=o+d*t,n=vec3(0);float e=.004+.0022*t;for(int i=0;i<4;i++){vec3 k=.5773*(2.*vec3(((i+3)>>1)&1,(i>>1)&1,i&1)-1.);n+=k*outside(p+k*e).x;}n=normalize(n);
 float sh=1.,s=.05+.01*t,end=p.z<21.?1.2:14.;for(int i=0;i<26;i++){float a=outside(p+n*.03+GSUN*s).x;sh=min(sh,.5+.5*a/(.01+.05*s));if(sh<.02)break;s+=clamp(a,.04,1.2);if(s>end)break;}sh=sst(0.,1.,sh);
 vec3 c;float f=ns(p*31.)*.6+ns(p*77.)*.4;
 if(h.y>1.5)c=mix(vec3(.08,.20,.07),mix(vec3(.26,.44,.13),vec3(.38,.46,.16),h1(h.y*3.3)),.25+.75*ns(p*4.))*(.8+.4*f);
 else if(h.y>.5)c=vec3(.20,.14,.11);
 else{
  float m=ns(vec3(p.xz*.5,2.))*.6+ns(vec3(p.xz*2.2,6.))*.4,b=mix(ns(vec3(p.xz*vec2(26.,12.),1.)),.5,sst(6.,30.,t));c=mix(vec3(.17,.33,.07),vec3(.40,.52,.16),m)*(.72+.56*b);
  c=mix(c,vec3(.13,.27,.12)*(.7+.6*ns(vec3(p.xz*1.1,3.))),sst(30.,42.,p.z)*sst(.46,.56,ns(vec3(p.xz*.16,7.))));                                    // woods on the hills
  c*=mix(vec3(1),vec3(.62,.74,.80)*(.72+.5*sst(.0,.16,p.y+.05*max(p.z-3.,0.)+.05)),sst(16.,3.,t));
  float dots=ns(vec3(p.xz*30.,5.))*(.72+.42*ns(vec3(p.xz*.9,14.))),kind=ns(vec3(p.xz*1.3,9.));                                                      // white, lilac and pink
  c=mix(c,mix(vec3(.95,.94,.93),mix(vec3(.60,.50,.90),vec3(.93,.60,.70),sst(.5,.6,kind)),sst(.36,.5,kind)),sst(.68,.75,dots)*sst(24.,10.,t)*.85);}
 c*=vec3(1.55,1.48,1.32)*max(dot(n,GSUN),0.)*sh+mix(vec3(.26,.30,.22),vec3(.42,.54,.72),.5+.5*n.y);
 return mix(c,vec3(.72,.85,1.0),1.-exp(-t*.0075));}
vec3 throughGlass(vec3 q,vec3 dq){ // at a slant the pane gives back a little of the room, the lamp most of all
 float f=.03+.97*pow(1.-abs(dq.z),5.);vec3 back=vec3(.17,.19,.24)+vec3(1.5,1.3,1.15)*sst(.9965,.9985,dot(vec3(dq.xy,-dq.z),normalize(LAMP-q)));
 return garden(q,dq)*(1.-f)*vec3(.965,.985,.975)+back*f;}
vec3 indoors(int j,vec3 q,vec3 n,vec3 dq,float m,out float shine){
 shine=0.;float fine=ns(q*17.);if(j!=1)return m==23.?vec3(1.25,1.12,1.06):n.y>.7?vec3(.45,.30,.24):vec3(.60,.78,.82);
 vec3 t=q-TABLE;float r_=length(t.xz),X=abs(n.x)>.7?q.z:q.x;
 if(m==21.){float g=t.y>.70?grain(vec2(dot(t.xz,vec2(.6,.8)),dot(t.xz,vec2(-.8,.6))),1.):grain(vec2(t.y*.9,atan(t.z,t.x)*.05),2.);shine=.55;return mix(vec3(.20,.085,.055),vec3(.50,.27,.17),g)*.95;}
 if(m==28.){vec2 g_=abs(n.y)>.7?q.xz:vec2(q.y,X);shine=.25;return mix(vec3(.62,.66,.72),vec3(.80,.83,.87),grain(g_,4.));}
 if(m>=40.){float i=m-40.,h=h1(i*7.7);vec3 c=h<.40?vec3(.94,.93,.96):h<.74?vec3(.74,.64,.94):vec3(.52,.40,.82); // white, with a few in coral
  vec3 f_=t-vec3(PV.x*.27,.988,PV.y*.27)-spot(i)*vec3(.150,.175,.150);return c*mix(.52,1.08,sst(.018,.062,length(f_)))*(.9+.2*fine);}
 if(m==37.)return mix(vec3(.07,.20,.08),vec3(.24,.44,.18),ns(q*60.));
 if(m==39.){shine=.8;return vec3(.42,.44,.48);}
 if(m==31.)return vec3(1.9,1.72,1.62);
 if(m==23.)return vec3(.92,.88,.86);
 if(m==24.){float a=atan(t.z,t.x),w=.5+.5*sin(r_*420.),v=.5+.5*sin(a*170.+step(.5,w)*3.14);return mix(vec3(.21,.33,.51),vec3(.80,.85,.92),sst(.004,.0,abs(r_-.79)-.012))*(.74+.18*w+.14*v);}
 if(m==25.){shine=1.;return vec3(1.45,1.40,1.38);}
 if(m==27.)return vec3(.93,.93,.935);
 if(m==30.)return throughGlass(q,dq);
 if(m==34.){shine=.2;return vec3(.86,.86,.88)*(.95+.06*fine);}
 if(m==35.)return vec3(.10,.32,.80);
 if(m==36.)return vec3(.72,.56,.44);
 if(n.y>.7){ // floorboards, each with a grain of its own
  float b=floor(q.z/.135),s=h1(b*3.1+7.),l=floor(q.x/1.3+s*3.),h=h1(b*5.7+l*13.);vec2 f=vec2(fract(q.x/1.3+s*3.),fract(q.z/.135));
  float gap=max(sst(.030,.0,min(f.y,1.-f.y)),sst(.0035,.0,min(f.x,1.-f.x)));shine=.42*(1.-gap);
  return mix(vec3(.24,.125,.085),vec3(.60,.37,.26),clamp(grain(vec2(q.x+h*9.,q.z+h*3.),b)*.95+.30*(h-.5),0.,1.))*(1.-.72*gap);}
 if(n.y<-.7)return vec3(.90,.89,.89);
 return vec3(.155,.215,.315)*(.975+.05*fine);}
`;

// the light: the lamp with its own shadows, daylight from the window and the door, and what the walls throw back
export const LIGHT=`
float toLamp(vec3 q0,vec3 n,int j){vec3 d=LAMP-q0;float L=length(d);d/=L;float res=1.,t=.02;
 for(int i=0;i<40;i++){vec3 p=q0+n*.006+d*t;if(t>L-.10)break;house(j,p);if(MT==23.||MT==31.){D=.03;}res=min(res,.5+.5*D/(.002+.055*t));if(res<.02)return 0.;t+=clamp(D*.8,.012,.25);}
 res=clamp(res,0.,1.);return res*res*(3.-2.*res);}
vec3 roomLight(int j,vec3 q,vec3 n,vec3 dq,float m,float shine,inout vec3 alb,float ao){
 if(j!=1)return vec3(.95,.86,.84)*mix(1.,ao,.6);
 vec3 LC=vec3(1.06,.93,.87);
 if(m==31.||m==30.)return m==30.?vec3(1.30):vec3(1.);
 if(m==23.){vec3 l=q-LAMP;return LC*(n.y<-.1||dot(n,-l)>0.?1.42:1.02+.25*sst(.12,-.05,l.y));}
 vec3 d=LAMP-q;float l2=dot(d,d);d*=inversesqrt(l2);float under=sst(-.10,.28,-(q.y-LAMP.y)*inversesqrt(l2)+.10); // the shade keeps the ceiling dim
 float sh=toLamp(q,n,j),dif=max(dot(n,d),0.);if(m>=37.&&m!=38.&&m!=39.){dif=.40+.60*dif;sh=.50+.50*sh;ao=mix(1.,ao,.6);}
 vec3 c=LC*dif*sh*mix(.45,1.45,under)/(.42+.72*l2);
 vec3 w=vec3(clamp(q.x,PANE.x-1.1,PANE.x+1.1),PANE.y,PANE.z)-q;float wl=length(w);w/=wl;c+=vec3(.70,.86,1.10)*max(dot(n,w)*.8+.2,0.)*max(w.z*-1.,.12)*1.05/(.6+wl*wl*.55);           // the window
 vec3 o=vec3(1.0,1.1,-.2)-q;float ol=length(o);o/=ol;c+=vec3(.92,.97,1.06)*max(dot(n,o)*.75+.25,0.)*.55/(.7+ol*ol*.6);                // the open door
 c+=vec3(.46,.48,.53)*(1.+.10*n.y);                                                                                                   // the walls
 c*=mix(1.,ao,.82);
 if(shine>0.){vec3 r=reflect(dq,n);float f=.045+.955*pow(1.-max(dot(-dq,n),0.),5.);float a=pow(max(dot(r,d),0.),m==25.?380.:46.)*sh*(m==25.?7.:1.1);
  vec3 h=q+r*((PANE.z-q.z)/min(r.z,-1e-3));float win=r.z<0.?sst(GLASS.x,GLASS.x-.07,abs(h.x-PANE.x))*sst(GLASS.y,GLASS.y-.08,abs(h.y-PANE.y)):0.;
  alb+=shine*(vec3(.9)*a*.25+vec3(.80,.92,1.10)*win*f*2.2+vec3(.55,.46,.45)*f*.7)/max(c,vec3(.2));}
 return c;}
`;
