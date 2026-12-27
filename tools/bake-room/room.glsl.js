// The room behind the open door on the left, as it is seen on the way in: much finer than the glimpse the street shows of it.
// It takes the place of the simple room in street-shaders.js while the film is made (see patch.js).
// Measures as in the street shader: q = (along the front, height, out towards the street); t = the same from the foot of the table.

// solid things
export const FURNISH=`
const vec2 PR=vec2(.64,.768),PV=vec2(.768,-.64); // right and up on the sheet, seen from above the table
const vec3 TABLE=vec3(3.05,.10,-1.85),LAMP=vec3(3.05,1.80,-1.85),PANE=vec3(2.14,1.45,-2.93),CHAIR=vec3(3.62,.10,-1.18);
float lathe(vec3 t,float r0,float y,float h){return max(length(t.xz)-r0,abs(t.y-y)-h);}
vec3 spot(float i){float a=i*2.39996+.3,s=sqrt((i+.4)/15.);return vec3(cos(a)*s,1.-s*s*.85,sin(a)*s);} // where each blossom of the bunch sits
void bookcase(vec3 q){ // on the back wall, seen first through the door
 vec3 c=q-vec3(.93,1.02,-2.79);if(b3(c,vec3(.66,.93,.17))>.25){U(b3(c,vec3(.66,.93,.17)),28.);return;}
 float body=b3(c,vec3(.64,.92,.15))-.006,y=c.y+.90,n=clamp(floor(y/.36),0.,4.),yy=y-n*.36;
 body=max(body,-b3(vec3(c.x,yy-.19,c.z-.06),vec3(.60,.165,.16)));U(body,28.);
 float k=floor(q.x/.046),w=h1(k*3.7+n*17.),hh=.105+.045*h1(k*9.1+n*5.);
 bool gap=h1(floor(k/5.)*7.3+n*3.1)>.80;
 if(!gap&&abs(c.x)<.585)U(b3(vec3(q.x-(k+.5)*.046,yy-.026-hh,c.z-.015-.02*w),vec3(.0205,hh,.095))-.0015,29.);
 vec3 j_=c-vec3(-.36,1.02,.0);U((length(j_/vec3(1.,.95,1.))-.10)*.9,25.);U(max(length(j_.xz)-.055,abs(j_.y-.09)-.03),25.); // a round jar on top
 vec3 l_=c-vec3(.30,1.0,.0);U(max(length(l_.xz)-.085+.02*l_.y,abs(l_.y)-.075),38.);
 float e=length((l_-vec3(0,.24,0))/vec3(.24,.18,.17))-1.;if(e<1.2){float a=atan(l_.z,l_.x),r=length(l_.xz);U((e*.17-.05*sin(a*7.+l_.y*22.)*sst(.02,.16,r)-.02*ns(l_*22.))*.42,37.);}
}
void pane(vec3 q){ // the window to the garden, with linen on both sides
 vec3 c=q-PANE;{float far=b3(c,vec3(.66,.66,.12));if(far>.3){U(far-.02,34.);return;}} // from afar only the box around it counts
 U(max(b3(c,vec3(.40,.52,.035)),-b2(c.xy,vec2(.345,.465))),34.);U(b3(c-vec3(0,0,-.012),vec3(.35,.47,.006)),30.);
 U(max(b3(c,vec3(.35,.47,.018)),min(abs(c.x)-.014,abs(c.y-.10)-.014)),34.);U(b3(c-vec3(0,-.55,.05),vec3(.46,.018,.085))-.004,34.);
 U(max(length(vec2(c.y-.60,c.z-.09))-.011,abs(c.x)-.62),39.);
 float s_=abs(c.x)-.47;U((b3(vec3(s_,c.y+.02,c.z-.095-.013*sin(s_*62.+c.y*.8)),vec3(.105,.60,.012))-.005)*.62,32.);
}
void chair(vec3 q){vec3 c=q-CHAIR;{float far=length(c-vec3(0,.45,0));if(far>.95){U(far-.75,28.);return;}}
 vec2 f=normalize(vec2(-.62,-.78));c=vec3(c.x*f.y-c.z*f.x,c.y,c.x*f.x+c.z*f.y); // turned to the table
 U(b3(c-vec3(0,.45,0),vec3(.19,.014,.19))-.012,28.);U((b3(c-vec3(0,.485,0),vec3(.155,.012,.155))-.022),33.);
 vec3 l_=vec3(abs(c.x)-.175-.03*(.45-c.y),c.y-.22,abs(c.z)-.175-.03*(.45-c.y));U(max(length(l_.xz)-.017,abs(l_.y)-.225),28.);
 vec3 b_=vec3(abs(c.x)-.175,c.y-.70,c.z+.18+.10*(c.y-.45));U(max(length(b_.xz)-.015,abs(b_.y)-.26)*.95,28.);
 float ry=c.y-.60;ry-=.135*clamp(floor(ry/.135+.5),0.,2.);U(b3(vec3(c.x,ry,c.z+.18+.10*(c.y-.45)+.03*(1.-c.x*c.x*28.)),vec3(.17,.026,.008))-.004,28.);
}
void furnish(int j,vec3 q){
 if(room(j,q)>.3)return;
 if(j!=1){vec3 t=q-nook(j);float r_=length(t.xz);U(max(r_-.40,abs(t.y-.74)-.022),21.);U(max(r_-.045,abs(t.y-.37)-.37),21.);U(max(abs(length(t-vec3(0,1.72,0))-.20)-.012,1.70-t.y),23.);return;}
 // skirting board, picture rail and a moulding under the ceiling
 float in_=min(1.95-abs(q.x-2.10),1.37-abs(q.z+1.58)),floor_=q.y-.10; // from the nearest wall, from the floor
 float trim=min(max(in_-.018,floor_-.13),max(in_-.028,floor_-.022));trim=min(trim,max(in_-.016,abs(q.y-1.98)-.016));trim=min(trim,(max(in_,0.)+max(2.38-q.y,0.)-.075)*.7);U(max(trim,room(j,q)-.004),34.);
 bookcase(q);pane(q);chair(q);
 vec3 t=q-TABLE;float r_=length(t.xz);
 if(r_<1.2){
  U(b2(vec2(r_-.20,t.y-.749),vec2(.215,.007))-.007,21.);U(max(abs(r_-.36)-.012,abs(t.y-.715)-.026),21.);       // the top and the ring under it
  float y=t.y,leg=.030+.022*exp(-pow((y-.42)*9.,2.))+.016*exp(-pow((y-.60)*26.,2.))+.018*exp(-pow((y-.20)*22.,2.))+.012*exp(-pow((y-.66)*30.,2.));
  U(max(r_-leg,abs(y-.42)-.30)*.8,21.);
  float a=atan(t.z,t.x),s3=a-2.0944*floor(a/2.0944+.5);vec3 g=vec3(r_*cos(s3),y,r_*sin(s3)); // three curved feet
  U((b2(vec2(length(g.xy-vec2(.02,-.165))-.36,g.z),vec2(.018,.020))-.006)*.8+max(0.,.02-y)*.0+step(.40,g.x)*0.+max(0.,-(y-.012))+max(0.,(.16-g.x)*-.0),21.);
  // a round woven rug with a fringe
  U(b2(vec2(r_-.42,t.y-.006),vec2(.43,.005))-.004,24.);U(max(max(abs(r_-.88)-.03,abs(t.y-.004)-.003),abs(fract(a*36.)-.5)*.05-.012),24.);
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
  // the sheet, a pencil beside it and a cup of tea
  vec2 s_=vec2(dot(t.xz,PR),dot(t.xz,PV)+.12);
  U(b3(vec3(s_.x,t.y-.7645,s_.y),vec3(.108,.0010,.1397)),27.);
  vec3 p_=vec3(s_.x-.150,t.y-.7680,s_.y+.02);p_.xz=mat2(.985,-.174,.174,.985)*p_.xz;U(max(max(abs(p_.x)*.866+abs(p_.y)*.5,abs(p_.y))-.0037,abs(p_.z)-.082),35.);U(max(length(p_.xy)-.0037*(1.-(p_.z-.082)/.020),abs(p_.z-.092)-.010),36.);
  vec3 u_=vec3(s_.x-.235,t.y-.763,s_.y-.155);float ur=length(u_.xz),cr=.034+.012*sst(0.,.05,u_.y);
  U(max(max(abs(ur-cr)-.0022,u_.y-.070),-u_.y),25.);U(max(ur-cr,abs(u_.y-.030)-.028),36.);U(b2(vec2(ur-.035,u_.y-.004),vec2(.038,.0018))-.0015,25.);
  U(length(vec2(length(u_.xy-vec2(.055,.038))-.018,u_.z))-.0038,25.);
 }else U(r_-.95,21.);
 // the lamp: an open shade of milky glass on a cord, with a cap
 vec3 l_=t-vec3(0,1.72,0);float lr=length(l_.xz);
 if(lr<.5){U(max(abs(length(l_/vec3(1.,.92,1.))-.205)-.0045,-l_.y-.02)*.9,23.);U(length(l_-vec3(0,.075,0))-.042,31.);U(max(lr-.030,abs(l_.y-.200)-.028),39.);U(max(lr-.0045,.18-l_.y),39.);U(max(lr-.05,abs(q.y-2.372)-.012),34.);}else U(lr-.3,23.);
 // a picture in a frame
 vec3 k_=q-vec3(4.05,1.62,-1.15);U(max(b3(k_,vec3(.028,.36,.30)),-b3(k_+vec3(.03,0,0),vec3(.018,.325,.265))),28.);U(b3(k_,vec3(.016,.33,.27)),26.);
}
`;

// what they are made of. shine = how much it shines
export const INDOORS=`
float grain(vec2 p,float s){p.y+=.10*ns(vec3(p*vec2(1.2,5.),s));float r=ns(vec3(p.x*1.3,p.y*24.,s));return .55*r+.28*ns(vec3(p.x*3.,p.y*78.,s+3.))+.17*ns(vec3(p.x*9.,p.y*190.,s+7.));}
vec3 garden(vec2 u){vec3 c=mix(vec3(.74,.88,1.05),vec3(.36,.60,1.0),sst(-.1,.5,u.y));float a=ns(vec3(u*6.,2.))*.6+ns(vec3(u*15.,5.))*.4,b=ns(vec3(u*7.+4.,8.));c=mix(c,mix(vec3(.30,.48,.34),vec3(.50,.68,.42),a),sst(.07,-.07,u.y-.10-.30*(b-.5)));c=mix(c,mix(vec3(.34,.54,.20),vec3(.62,.78,.36),a),sst(.05,-.05,u.y+.16-.10*(a-.5)));return mix(c,mix(vec3(.94,.66,.76),vec3(.95),b),sst(.60,.80,ns(vec3(u*19.,9.)))*sst(-.05,-.15,u.y)*.22);}
vec3 indoors(int j,vec3 q,vec3 n,float m,out float shine){
 shine=0.;float fine=ns(q*17.);if(j!=1)return m==23.?vec3(1.25,1.12,1.06):n.y>.7?vec3(.45,.30,.24):vec3(.60,.78,.82);
 vec3 t=q-TABLE;float r_=length(t.xz),X=abs(n.x)>.7?q.z:q.x;
 if(m==21.){float g=t.y>.70?grain(vec2(dot(t.xz,vec2(.6,.8)),dot(t.xz,vec2(-.8,.6))),1.):grain(vec2(t.y*.9,atan(t.z,t.x)*.05),2.);shine=.55;return mix(vec3(.20,.085,.055),vec3(.50,.27,.17),g)*.95;}
 if(m==28.){vec2 g_=abs(n.y)>.7?q.xz:vec2(q.y,X);shine=.25;return mix(vec3(.62,.66,.72),vec3(.80,.83,.87),grain(g_,4.));}
 if(m==29.){float k=floor(q.x/.046),f=floor((q.y-.12)/.36),h=h1(k*5.3+f*11.);vec3 c=h<.16?vec3(.10,.22,.48):h<.30?vec3(.62,.18,.26):h<.44?vec3(.12,.44,.46):h<.58?vec3(.86,.84,.82):h<.72?vec3(.42,.34,.66):h<.86?vec3(.78,.46,.50):vec3(.20,.40,.30);
  float y=fract((q.y-.12)/.36);if(n.y>.7)return vec3(.86,.84,.80);c=mix(c,mix(vec3(.88),c*.4,step(.55,h)),(step(abs(y-.42),.012)+step(abs(y-.16),.008))*.8);shine=.15;return c*(.85+.25*fine);}
 if(m>=40.){float i=m-40.,h=h1(i*7.7);vec3 c=h<.34?vec3(.90,.46,.58):h<.60?vec3(.94,.86,.88):h<.80?vec3(.70,.55,.88):vec3(.86,.30,.40);
  vec3 f_=t-vec3(PV.x*.27,.988,PV.y*.27)-spot(i)*vec3(.150,.175,.150);return c*mix(.52,1.08,sst(.018,.062,length(f_)))*(.9+.2*fine);}
 if(m==37.)return mix(vec3(.07,.20,.08),vec3(.24,.44,.18),ns(q*60.));
 if(m==38.){return vec3(.70,.34,.27)*(.85+.25*fine);}
 if(m==39.){shine=.8;return vec3(.42,.44,.48);}
 if(m==31.)return vec3(1.9,1.72,1.62);
 if(m==23.)return vec3(.92,.88,.86);
 if(m==24.){float a=atan(t.z,t.x),w=.5+.5*sin(r_*420.),v=.5+.5*sin(a*170.+step(.5,w)*3.14);vec3 c=mix(vec3(.16,.30,.58),vec3(.86,.85,.86),sst(-.06,.06,sin(r_*29.5+.02*sin(a*60.))));return r_>.852?vec3(.84,.83,.84):c*(.72+.22*w+.16*v);}
 if(m==25.){shine=1.;vec3 v=t-vec3(PV.x*.27,.763,PV.y*.27);if(length(v.xz)<.12&&v.y>-.01){return mix(vec3(.13,.32,.62),vec3(.88,.90,.95),max(step(abs(v.y-.175),.004),step(abs(v.y-.050),.003)));}
  return q.y>1.5?vec3(.20,.50,.54):mix(vec3(.90,.91,.94),vec3(.22,.40,.72),step(abs(t.y-.818),.004));}
 if(m==26.){shine=.0;vec2 u=q.zy-vec2(-1.15,1.62);if(max(abs(u.x)-.215,abs(u.y)-.275)>0.)return vec3(.90,.89,.88);
  float p=ns(vec3(u*38.,3.))*.5+ns(vec3(u*90.,5.))*.5,l1=-.02+.05*sin(u.x*13.)+.02*sin(u.x*31.),l2=-.12+.04*sin(u.x*17.+2.);vec3 c=mix(vec3(.94,.70,.72),vec3(.42,.64,.92),sst(-.05,.28,u.y+.02*p));
  c=mix(c,vec3(.95),sst(.55,.7,ns(vec3(u*vec2(9.,22.),7.)))*sst(.04,.2,u.y)*.7);c=mix(c,mix(vec3(.20,.46,.56),vec3(.42,.66,.60),p),sst(.004,-.004,u.y-l1));return mix(c,mix(vec3(.13,.36,.24),vec3(.40,.60,.32),p),sst(.004,-.004,u.y-l2))*(.88+.2*p);}
 if(m==27.)return vec3(.93,.93,.935);
 if(m==30.)return garden((q-PANE).xy);
 if(m==32.)return vec3(1.0,.99,1.0)*(.93+.07*sin(q.y*900.)*0.+.05*fine);
 if(m==33.)return mix(vec3(.22,.38,.70),vec3(.86,.87,.92),step(.62,fract((q.x+q.z)*17.)))*(.88+.2*fine);
 if(m==34.){shine=.2;return vec3(.86,.86,.88)*(.95+.06*fine);}
 if(m==35.)return vec3(.70,.16,.24);
 if(m==36.)return t.y<.7675+.02&&length(t.xz)<.33&&dot(t.xz,PR)<.17?vec3(.72,.56,.44):vec3(.33,.13,.06);
 if(n.y>.7){ // floorboards, each with a grain of its own
  float b=floor(q.z/.135),s=h1(b*3.1+7.),l=floor(q.x/1.3+s*3.),h=h1(b*5.7+l*13.);vec2 f=vec2(fract(q.x/1.3+s*3.),fract(q.z/.135));
  float gap=max(sst(.030,.0,min(f.y,1.-f.y)),sst(.0035,.0,min(f.x,1.-f.x)));shine=.42*(1.-gap);
  return mix(vec3(.24,.125,.085),vec3(.60,.37,.26),clamp(grain(vec2(q.x+h*9.,q.z+h*3.),b)*.95+.30*(h-.5),0.,1.))*(1.-.72*gap);}
 if(n.y<-.7)return vec3(.90,.89,.89);
 // wallpaper: soft stripes with small sprigs between them
 if(q.y>1.985)return vec3(.90,.88,.88);
 float k=fract(X*4.),st=step(.5,k);vec2 g=vec2(X*4.-.25,q.y*5.2);g.y+=.5*mod(floor(g.x),2.);vec2 c=fract(g)-.5;c.x*=1.3;float sp=sst(.075,.055,length(c)-.012*sin(atan(c.y,c.x)*5.));sp=max(sp,sst(.018,.008,abs(c.x+.03*sin(c.y*14.)))*step(-.24,c.y)*step(c.y,0.));
 vec3 w=vec3(.90,.745,.735)*(1.-.075*st);return mix(w,vec3(.80,.50,.54),sp*.42*(1.-st))*(.965+.06*fine);}
`;

// the light: the lamp with its own shadows, daylight from the window and the door, and what the walls throw back
export const LIGHT=`
float toLamp(vec3 q0,vec3 n,int j){vec3 d=LAMP-q0;float L=length(d);d/=L;float res=1.,t=.02;
 for(int i=0;i<40;i++){vec3 p=q0+n*.006+d*t;if(t>L-.10)break;house(j,p);if(MT==23.||MT==31.){D=.03;}res=min(res,.5+.5*D/(.002+.055*t));if(res<.02)return 0.;t+=clamp(D*.8,.012,.25);}
 res=clamp(res,0.,1.);return res*res*(3.-2.*res);}
vec3 roomLight(int j,vec3 q,vec3 n,vec3 dq,float m,float shine,inout vec3 alb,float ao){
 if(j!=1)return vec3(.95,.86,.84)*mix(1.,ao,.6);
 vec3 LC=vec3(1.06,.93,.87);
 if(m==31.||m==30.)return m==30.?vec3(1.12):vec3(1.);
 if(m==23.){vec3 l=q-LAMP;return LC*(n.y<-.1||dot(n,-l)>0.?1.42:1.02+.25*sst(.12,-.05,l.y));}
 vec3 d=LAMP-q;float l2=dot(d,d);d*=inversesqrt(l2);float under=sst(-.10,.28,-(q.y-LAMP.y)*inversesqrt(l2)+.10); // the shade keeps the ceiling dim
 float sh=toLamp(q,n,j),dif=max(dot(n,d),0.);if(m>=37.&&m!=38.&&m!=39.){dif=.40+.60*dif;sh=.50+.50*sh;ao=mix(1.,ao,.6);}
 vec3 c=LC*dif*sh*mix(.45,1.45,under)/(.42+.72*l2);
 vec3 w=PANE-q;float wl=length(w);w/=wl;c+=vec3(.70,.86,1.10)*max(dot(n,w)*.8+.2,0.)*max(w.z*-1.,.12)*.62/(.6+wl*wl*.55);           // the window
 vec3 o=vec3(1.0,1.1,-.2)-q;float ol=length(o);o/=ol;c+=vec3(.92,.97,1.06)*max(dot(n,o)*.75+.25,0.)*.55/(.7+ol*ol*.6);                // the open door
 c+=vec3(.56,.50,.49)*(1.+.10*n.y);                                                                                                   // the pink walls
 c*=mix(1.,ao,.82);
 if(shine>0.){vec3 r=reflect(dq,n);float f=.045+.955*pow(1.-max(dot(-dq,n),0.),5.);float a=pow(max(dot(r,d),0.),m==25.?380.:46.)*sh*(m==25.?7.:1.1);
  vec3 h=q+r*((PANE.z-q.z)/min(r.z,-1e-3));float win=r.z<0.?sst(.40,.33,abs(h.x-PANE.x))*sst(.52,.44,abs(h.y-PANE.y)):0.;
  alb+=shine*(vec3(.9)*a*.25+vec3(.80,.92,1.10)*win*f*2.2+vec3(.55,.46,.45)*f*.7)/max(c,vec3(.2));}
 return c;}
`;
