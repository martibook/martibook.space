// The street on a clear day: walls, shops, stone and sky, all seen through a wide-open lens. The sun stands high, ahead and to the right.
import {FILM_AT,DOOR} from './room-shaders.js';
export const LENS=`
uniform vec2 R;uniform float T,fov,amb,zf,ap,sway,lit[32];
// every house: HA = where it begins and ends along the street, how far out it stands, height of its eaves
//              HB = style, seed, height of the roof;  HC = wall colour, HD = second colour.  0-15 left, 16-31 right
uniform vec4 HA[32],HB[32];uniform vec3 HC[32],HD[32];
#define EYE 1.62
#define SH 4.5
#define TILT .16
#define SUNX .5
#define SUNZ .45
const vec3 SUNC=vec3(1.52,1.49,1.44),AIR=vec3(.34,.47,.70);
float coc(float z){return ap*abs(1./z-1./zf)+.0075;}
vec3 hazeC(){return vec3(.56,.75,1.0)*amb;}
// noise with its grid hidden, for leaves and flowers
float leaf(vec2 p,float s){mat2 m=mat2(.80,.60,-.60,.80);p=m*p+.35*vec2(sin(p.y*1.7+s),sin(p.x*1.9-s));return ns(vec3(p,s))*.62+ns(vec3(m*p*2.13+4.,s+5.))*.38;}
float heads(vec2 p,float s){vec2 i=floor(p),f=fract(p);float m=1.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 g=vec2(a,b),q=i+g;float h=h1(q.x*7.13+q.y*157.31+s);vec2 o_=g+vec2(h,h1(h*91.7+3.))*.9+.05-f;m=min(m,length(o_)/(.42+.40*h1(h*37.)));}return m;}
float litAt(float z,float o){float q=clamp(z/SH-.5,0.,14.99),i=floor(q);return mix(lit[int(i+o)],lit[int(i+o)+1],sst(0.,1.,q-i));}
int houseAt(float z,int base){int i=base;if(z>=HA[i+8].x)i+=8;if(z>=HA[i+4].x)i+=4;if(z>=HA[i+2].x)i+=2;if(z>=HA[i+1].x)i+=1;return i;}
// the outline of each roof against the sky, u runs along the front from 0 to 1
float roofY(int j,float u){
 float e=HA[j].w,st=HB[j].x,h=HB[j].z,v=abs(2.*u-1.),c=1.-v;
 if(st<.5)return HB[j].y>.5?e+h*floor(min(c*1.12,.999)*5.)/4.:e+h*(exp(-v*v*7.)*.8+.2*sst(1.,.72,v));   // canal house: steps or a bell
 if(st<1.5)return e+h*c;                                                                                 // timber house: steep gable
 if(st<2.5)return u>.70?e+.35+h*1.15*max(0.,1.-abs(u-.85)/.15):e+h*max(0.,1.-abs(u-.35)/.35);            // painted lady: gable and turret
 if(st<3.5)return e+h;                                                                                   // town house: mansard
 if(st<4.5)return e+h;                                                                                   // southern house: tiles
 if(st<5.5)return e+h*(.72+.62*v*v*v*v);                                                                 // old Chinese house: a roof that lifts at both ends
 if(st<6.5)return e+h*(step(v,.22)+step(v,.48)+step(v,.74))/3.;                                          // picture-house of the thirties
 return 1.9+.3*sin(u*8.+HB[j].y*9.);}                                                                    // garden
// how much sun reaches a point, past the roofs on the right
float sunAt(vec3 p,float soft){
 float t=(5.-p.x)/SUNX,z=p.z+t*SUNZ;int j=houseAt(z,16);
 t=(HA[j].z-p.x)/SUNX;z=p.z+t*SUNZ;j=houseAt(z,16);
 float w=HA[j].y-HA[j].x,u=(z-HA[j].x)/w,h=roofY(j,clamp(u,0.,1.)),f=(HA[j].y-z)/.5;
 if(f<1.&&j<31)h=mix(roofY(j+1,0.),h,sst(0.,1.,f));
 return sst(-soft,soft,p.y+t-h);}
`;

// The street itself: real solid houses, traced once in full sunlight while the viewer is still falling, then kept
export const BUILD=`
uniform vec2 jit;uniform float wide;layout(location=0)out vec4 oA;layout(location=1)out vec4 oS;
vec3 cloth(float h){return h<.3?vec3(.06,.20,.64):h<.5?vec3(.74,.18,.28):h<.7?vec3(.08,.46,.52):h<.85?vec3(.38,.28,.70):vec3(.20,.44,.82);}
vec3 bloom(float h){return h<.22?vec3(.86,.30,.44):h<.42?vec3(.90,.62,.72):h<.58?vec3(.90,.90,.95):h<.76?vec3(.50,.38,.84):h<.9?vec3(.30,.46,.90):vec3(.88,.42,.34);}

// ---- Clouds that stay where they are, each with a shape of its own. q = position in the sky
float puff(vec2 q,vec2 c,float s,float seed,float flat_){ // a heap of round billows on a level base
 vec2 p=(q-c)/s;if(abs(p.x)>1.9||abs(p.y)>1.5)return 0.;
 float d=1e3;
 for(int i=0;i<7;i++){float f=float(i),x=(f-3.)*.42+(h1(seed+f)-.5)*.25,hgt=(1.-x*x*.42)*(.35+.75*h1(seed*1.7+f*3.1));d=min(d,length((p-vec2(x,hgt*.45*flat_))/vec2(1.,flat_))-(.24+.30*h1(seed*2.3+f)*(1.-abs(x)*.45)));}
 mat2 r_=mat2(.80,.60,-.60,.80);vec2 g=r_*p;float n=ns(vec3(g*2.3,seed))*.46+ns(vec3(r_*g*4.9+3.,seed+2.))*.27+ns(vec3(r_*r_*g*10.3,seed+4.))*.16+ns(vec3(g*21.+7.,seed+6.))*.11;
 d+=(n-.5)*.78;return sst(.16,-.30,d)*sst(-.50,-.06,p.y+(n-.5)*.45);}
float sheaf(vec2 q,vec2 c,vec2 s,float a,float seed){ // high feathers of ice
 vec2 p=q-c;p=mat2(cos(a),-sin(a),sin(a),cos(a))*p/s;float e=exp(-dot(p,p)*1.6);
 p.y+=.25*sin(p.x*1.6+seed)+.10*sin(p.x*4.1);float n=ns(vec3(p.x*1.3,p.y*7.,seed))*.55+ns(vec3(p.x*3.,p.y*17.,seed+3.))*.45;
 return e*sst(.42,.86,n);}
float clouds(vec2 q){
 float m=puff(q,vec2(-.24,.43),.150,3.,1.);
 m=max(m,puff(q,vec2(.33,.50),.105,11.,.62));
 m=max(m,puff(q,vec2(.075,.255),.062,23.,1.15));
 m=max(m,puff(q,vec2(-.60,.56),.120,31.,.8));
 m=max(m,puff(q,vec2(.70,.40),.090,43.,1.));
 m=max(m,puff(q,vec2(-.085,.150),.040,53.,.7)*.9);
 m=max(m,puff(q,vec2(.19,.135),.046,61.,.55)*.85);
 m=max(m,puff(q,vec2(.115,.385),.034,71.,.5)*.9);
 m=max(m,puff(q,vec2(-.40,.245),.052,83.,.9));
 return m;}
vec3 sky(vec3 d){
 float y=max(d.y,0.);vec3 c=mix(vec3(.42,.66,1.02),vec3(.055,.20,.70),pow(sst(-.04,.62,y),.70));
 vec2 q=d.xy/max(d.z,.05);
 c=mix(c,vec3(.92,.96,1.06),max(sheaf(q,vec2(.02,.55),vec2(.34,.060),.22,2.),sheaf(q,vec2(-.42,.34),vec2(.20,.030),-.12,7.))*.55);
 float m=clouds(q);
 if(m>.003){float s=clouds(q+vec2(.016,.024));vec3 k=mix(vec3(1.42,1.41,1.40),vec3(.74,.83,1.02),clamp(s*1.05-.10,0.,1.)*.62);c=mix(c,k,m*.97);}
 return c*amb;}

// ---- Solid geometry. q = (along the front, height, out towards the street)
float D,MT,BD;int FJ;
void U(float d,float m){if(d<D){D=d;MT=m;}}
float b2(vec2 p,vec2 h){vec2 q=abs(p)-h;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float b3(vec3 p,vec3 h){vec3 q=abs(p)-h;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float ex(float d,float z,float h){vec2 w=vec2(d,abs(z)-h);return min(max(w.x,w.y),0.)+length(max(w,0.));}
float hole(vec2 p,vec2 h,float round_){float d=b2(p,h);return round_>.5?min(d,length(p-vec2(0,h.y))-h.x):d;}
float rep(float x,float c,float n){return x-c*clamp(floor(x/c),0.,n-1.)-c*.5;}
float bump(vec3 p){return ns(p*6.)*.6+ns(p*13.)*.4;}
vec2 onto(vec3 q){return vec2(q.x+q.z*.35,q.y+q.z*.75)*7.5;}
float posy(vec3 q,float s){float m=heads(onto(q),s);return .085*sqrt(max(0.,1.-m*m*.80))+.035*ns(q*9.);}
// a window set into wall w: the opening, its frame, bars, glass and sill
void window(inout float w,vec3 q,vec2 h,float rd,float shut,float box_,float sd){
 if(abs(q.x)>h.x+.75||abs(q.y)>h.y+h.x+.7||q.z>.75)return;
 float o_=hole(q.xy,h,rd);w=max(w,-ex(o_,q.z,.20));
 U(ex(max(hole(q.xy,h+.085,rd),-o_),q.z-.02,.055),2.);
 U(ex(o_,q.z+.185,.012),4.);
 U(ex(max(o_,min(abs(q.x)-.020,abs(q.y-h.y*.30)-.018)),q.z+.150,.022),2.);
 U(b3(q-vec3(0,-h.y-.11,.07),vec3(h.x+.15,.040,.13)),2.);
 if(shut>.5){vec3 s_=vec3(abs(q.x)-h.x-.235,q.y-.02,q.z-.05);U(b3(s_,vec3(.135,h.y+.03,.022))-.008,3.);U(ex(abs(b2(s_.xy,vec2(.10,h.y-.04)))-.010,s_.z-.03,.012),3.);}
 if(box_>.5){vec3 g=q-vec3(0,-h.y-.02,.24);U(b3(g+vec3(0,.13,0),vec3(h.x+.08,.075,.10)),3.);float e_=(length(g/vec3(h.x+.16,.21,.20))-1.)*.17;if(e_<.2)U((e_-posy(q,sd)+.045)*.62,7.);}
}
void awning(vec3 q,float x0,float x1,float y,float out_){ // canvas on a slope with a scalloped hem
 float c=(x0+x1)*.5,w=(x1-x0)*.5,k=.46;vec2 n=normalize(vec2(k,1.));float s_=dot(vec2(q.z,q.y-y),n);
 float d=max(max(abs(s_)-.016,abs(q.x-c)-w),max(-q.z,q.z-out_));U(d,9.);
 float hem=.15+.05*abs(cos((q.x-x0)*7.));vec3 v=q-vec3(c,y-k*out_-hem*.5,out_);U(b3(v,vec3(w,hem*.5,.012))*.85,9.);}
void door(inout float w,vec3 q,vec2 h,float rd,float deep){
 float o_=hole(q.xy,h,rd);w=max(w,-ex(o_,q.z,deep));U(ex(max(hole(q.xy,h+vec2(.10,.05),rd),-o_),q.z-.03,.07),2.);
 float p_=ex(o_,q.z+deep-.03,.03);vec2 pn=vec2(abs(q.x)-h.x*.5,abs(q.y-.02)-h.y*.48);p_=max(p_,-ex(b2(pn,vec2(h.x*.30,h.y*.32)),q.z+deep-.075,.03));U(p_,3.);
 U(length(q-vec3(h.x*.12,-.08,-deep+.10))-.035,8.);U(b3(q-vec3(0,-h.y+.07,.22),vec3(h.x+.16,.075,.26)),6.);}

// ---- Two houses stand open: the first timber house on the left and the painted lady on the right
bool isOpen(int j){return j==1||j==17;}
float room(int j,vec3 q){return j==1?b3(q-vec3(2.10,1.24,-1.58),vec3(1.95,1.14,1.37)):b3(q-vec3(3.075,1.42,-1.31),vec3(1.275,1.17,1.23));}
vec3 nook(int j){return j==1?vec3(3.05,.10,-1.85):vec3(3.62,.25,-.98);} // where the table stands, in line with the open door
void openDoor(inout float w,vec3 q,vec2 h,float rd,vec2 way){ // the leaf swings out on the far side, so it never hides the room. way = where it points
 float o_=hole(q.xy,h,rd);w=max(w,-ex(o_,q.z,.60));U(ex(max(hole(q.xy,h+vec2(.10,.05),rd),-o_),q.z-.03,.07),2.);
 vec2 g=q.xz-vec2(h.x+.02,.10);vec3 l=vec3(dot(g,way)-h.x,q.y,abs(dot(g,vec2(way.y,-way.x))));
 float p_=ex(hole(l.xy,h-.015,rd),l.z,.032);p_=max(p_,-ex(b2(vec2(abs(l.x)-h.x*.5,abs(l.y-.02)-h.y*.48),vec2(h.x*.30,h.y*.32)),l.z-.036,.014));U(p_,3.);
 U(length(l-vec3(h.x*.78,-.08,.075))-.035,8.);U(b3(q-vec3(0,-h.y+.07,.22),vec3(h.x+.16,.075,.26)),6.);}
void furnish(int j,vec3 q){ // a table with flowers, a lamp above it, a picture and a rug
 if(room(j,q)>.3)return;
 vec3 t=q-nook(j);float r_=length(t.xz);
 U(max(r_-.40,abs(t.y-.74)-.022),21.);U(max(r_-.045,abs(t.y-.37)-.37),21.);U(max(r_-.22,abs(t.y-.02)-.02),21.);
 U(max(r_-.075-.03*sin(t.y*14.),abs(t.y-.87)-.12),25.);
 vec3 f_=t-vec3(0,1.13,0);U((length(f_/vec3(1.,.85,1.))-.23-.07*ns(f_*11.))*.7,22.);
 U(max(abs(length(t-vec3(0,1.72,0))-.20)-.012,1.70-t.y),23.);U(length(t-vec3(0,1.76,0))-.085,23.);U(max(r_-.008,1.9-t.y),21.);
 U(max(r_-.85,abs(t.y-.008)-.010),24.);
 if(j!=1)U(b3(q-vec3(4.35,1.62,-1.05),vec3(.03,.36,.30)),26.);
}

void house(int j,vec3 q){
 vec4 A=HA[j];float W=A.y-A.x,e=A.w,st=HB[j].x,v=HB[j].y,h=HB[j].z,sd=v*37.+float(j);
 D=1e3;MT=1.;
 if(q.z>1.45){D=q.z-1.25;return;}
 float tp=e+h+(st>5.5?.9:.75);if(q.y>tp+.35){D=q.y-tp;return;}
 float u=q.x/W,c=1.-abs(2.*u-1.),mid=q.x-W*.5,side=abs(mid)-W*.5+.012,w=max(b2(vec2(q.y-e*.5,q.z+3.),vec2(e*.5,3.)),side);

 if(st<.5){ // ---- narrow canal house, brick, about 1650
  float g=roofY(j,clamp(u,0.,1.));w=min(w,max(max((q.y-g)*.55,e-.4-q.y),max(abs(q.z+.17)-.17,side)));
  U(max(max(abs(q.y-g-.02)*.55-.045,e-.12-q.y),max(abs(q.z+.13)-.25,side)),2.);
  U(max(max((q.y-e-h*.80*c)*.75,e-.3-q.y),max(q.z+.3,side)),5.);
  float n=W<3.3?2.:3.,cw=W/n,nf=max(1.,floor((e-2.85)/1.5)),fy=rep(q.y-2.95,1.5,nf);float fl=floor(clamp((q.y-2.95)/1.5,0.,nf-1.)),qi=clamp(floor(q.x/cw),0.,n-1.);
  if(q.y>2.6)window(w,vec3(rep(q.x,cw,n),fy-.02,q.z),vec2(.25,.44),0.,1.,mod(qi+fl,2.)<.5?1.:0.,sd+qi*3.+fl);
  window(w,q-vec3(W*.5,e+.26,0),vec2(.19,.20),1.,0.,0.,sd);
  float sf=b3(q-vec3(W*.37,1.20,.10),vec3(W*.28,1.18,.18))-.01;sf=max(sf,-b3(q-vec3(W*.37,1.42,.30),vec3(W*.25,.66,.12)));U(sf,3.);
  U(b3(q-vec3(W*.37,1.42,.185),vec3(W*.25,.66,.008)),4.);U(max(b3(q-vec3(W*.37,1.42,.21),vec3(W*.25,.66,.02)),abs(mod(q.x-W*.12+W*.083,W*.1667)-W*.0833)-.018),2.);
  door(w,q-vec3(W*.81,1.12,0),vec2(.33,1.02),0.,.26);
  U(b3(q-vec3(W*.5,2.62,.12),vec3(W*.5-.03,.055,.20)),2.);U(b3(q-vec3(W*.5,2.50,.07),vec3(W*.5-.03,.07,.12)),3.);
  U(b3(q-vec3(W*.5,e+h*.66,.32),vec3(.045,.05,.36)),12.);
  if(h1(sd+2.2)>.42)awning(q-vec3(0,0,.12),W*.06,W*.67,2.42,.92);
 }else if(st<1.5){ // ---- timber frame, about 1500; the upper floors lean out
  float J_=.42,g=q.z-J_,ca=W*.5/length(vec2(h,W*.5)),ld=(q.y-e-h*c)*ca;
  w=max(b2(vec2(q.y-1.3,q.z+3.),vec2(1.3,3.)),side);
  float up=max(max(max(ld,2.62-q.y),side),max(g,-6.-q.z));
  float cw=W/4.,fh=1.5,qi=clamp(floor(q.x/cw),0.,3.),fx=q.x-qi*cw,nf=max(1.,floor((e-2.55)/fh)),fl=floor((q.y-2.62)/fh),fy=q.y-2.62-fl*fh;
  float bm=min(min(fx,cw-fx),min(fy,fh-fy))-.075;
  if(qi<.5||qi>2.5){float a=(qi<.5?fx:cw-fx)/cw;bm=min(bm,abs(fy/fh-a)*cw*.80-.065);}
  if(q.y>e)bm=min(bm,abs(abs(mid)*.75-(q.y-e)*.9+.1)*.7-.065);
  if(q.y>2.8&&q.y<e&&qi>.5&&qi<2.5&&fl<nf)window(up,vec3(fx-cw*.5,fy-.80,g),vec2(cw*.29,.36),0.,0.,1.,sd+qi*2.+fl);
  U(up,1.);U(max(max(bm,max(ld,2.60-q.y)),max(abs(g)-.055,side)),12.);
  U(b3(q-vec3(W*.5,2.66,J_-.02),vec3(W*.5,.11,.10)),12.);
  vec3 br=vec3(rep(q.x+cw*.5,cw,5.),q.y-2.38,q.z-.18);U(max(b3(br,vec3(.065,.20,.20)),(br.z-br.y*.9-.12)*.72),12.);
  U(max(max(abs(ld-.09)-.055,e-.42-q.y),max(max(g-.42,-6.-q.z),side-.0)),5.);U(max(max(abs(ld-.03)-.12,e-.45-q.y),max(abs(g-.40)-.035,side)),12.);
  if(j==1)openDoor(w,q-vec3(W*.24,1.02,0),vec2(.44,.92),1.,vec2(.342,.940));else door(w,q-vec3(W*.24,1.02,0),vec2(.44,.92),1.,.34);
  window(w,q-vec3(W*.67,1.42,0),vec2(W*.20,.56),0.,0.,1.,sd+9.);
 }else if(st<2.5){ // ---- a painted lady, about 1890: porch, bay, gable and turret
  float gw=W*.70,cg=1.-abs(2.*q.x/gw-1.),ca=gw*.5/length(vec2(h,gw*.5)),ld=(q.y-e-h*cg)*ca;
  U(max(max(ld,e-.2-q.y),max(max(q.z,-6.-q.z),q.x-gw)),13.);
  U(max(max(abs(ld-.08)-.05,e-.30-q.y),max(max(q.z-.34,-6.-q.z),max(q.x-gw-.05,-q.x))),5.);
  U(max(max(abs(ld-.02)-.10-.03*sin(q.x*16.),e-.32-q.y),max(abs(q.z-.33)-.025,max(q.x-gw,-q.x))),2.);
  window(D,q-vec3(gw*.5,e+.34,0),vec2(.19,.18),1.,0.,0.,sd);
  float rt=W*.155,tr=length(vec2(q.x-W*.845,q.z+.02));U(max(tr-rt,max(q.y-e-.42,-q.y)),14.);U(max(tr-rt-.07,min(abs(q.y-2.74),abs(q.y-e-.40))-.06),2.);
  float ct=q.y-e-.44;U(max((tr-(rt+.13)*(1.-ct/(h*1.15)))*.80,-ct),5.);U(length(vec3(q.x-W*.845,q.y-e-.48-h*1.15,q.z+.02))-.07,2.);
  float bx=q.x-W*.35,bh=(e-3.25)*.5,by=q.y-3.05-bh;float bay=max(b3(vec3(bx,by,q.z-.2),vec3(W*.235,bh,.38)),(abs(bx)+q.z*.9-W*.235-.13)*.74);
  float bn=rep(bx+W*.21,W*.14,3.);bay=max(bay,-b3(vec3(bn,by+.02,q.z-.58),vec3(W*.052,bh-.24,.10)));U(bay,2.);U(b3(vec3(bn,by+.02,q.z-.49),vec3(W*.052,bh-.24,.008)),4.);U(b3(vec3(bn,by-.12,q.z-.51),vec3(W*.052,.017,.02)),2.);
  U(max(b3(vec3(bx,by-bh-.04,q.z-.22),vec3(W*.26,.05,.46)),(abs(bx)+q.z*.9-W*.26-.20)*.74),3.);
  // porch
  U(b3(q-vec3(W*.355,2.80,.60),vec3(W*.345,.055,.66)),2.);U(b3(q-vec3(W*.355,2.68,.60),vec3(W*.33,.07,.60)),3.);U(b3(q-vec3(W*.355,.11,.60),vec3(W*.345,.11,.62)),6.);
  float cw=W*.215,cx=rep(q.x-W*.03+cw*.0,cw,3.)-cw*.5+cw*.5;float cc=min(abs(q.x-W*.045),min(abs(q.x-W*.26),min(abs(q.x-W*.45),abs(q.x-W*.665))));
  U(max(length(vec2(cc,q.z-1.12))-.052-.022*step(2.45,q.y)-.02*step(q.y,.42),max(q.y-2.65,.2-q.y)),2.);
  U(max(b3(q-vec3(W*.355,.86,1.12),vec3(W*.31,.028,.035)),-(abs(q.x-W*.555)-W*.09)),2.);
  U(max(max(abs(mod(q.x,.15)-.075)-.016,abs(q.z-1.12)-.016),max(max(q.y-.85,.2-q.y),max(abs(q.x-W*.355)-W*.31,-(abs(q.x-W*.555)-W*.09)))),2.);
  window(w,q-vec3(W*.24,1.52,0),vec2(W*.13,.62),0.,0.,0.,sd);if(j==17)openDoor(w,q-vec3(W*.555,1.25,0),vec2(.46,.95),1.,vec2(.174,.985));else door(w,q-vec3(W*.555,1.25,0),vec2(.36,1.0),1.,.20);
  vec3 g=q-vec3(W*.24,j==17?.60:.98,1.18);{float e_=(length(g/vec3(W*.17,.17,.17))-1.)*.15;if(e_<.2)U((e_-posy(g,sd)+.045)*.62,7.);}
 }else if(st<3.5){ // ---- a town house with a slate roof, about 1870
  float n=max(2.,floor(W/1.25)),cw=W/n,nf=max(1.,floor((e-2.75)/1.75)),fl=floor(clamp((q.y-2.95)/1.75,0.,nf-1.)),qi=clamp(floor(q.x/cw),0.,n-1.),fy=rep(q.y-2.95,1.75,nf),cx=rep(q.x,cw,n);
  if(q.y>2.7)window(w,vec3(cx,fy-.06,q.z),vec2(.27,.58),qi==1.?1.:0.,0.,0.,sd);
  float has=mod(qi+fl,2.);if(q.y>2.7&&q.y<e-.4){vec3 g=vec3(cx,fy+.74,q.z);if(has>.5||fl==0.){float hw=fl==0.?W*.5-.10:cw*.42;float gx=fl==0.?mid:cx;
    U(b3(vec3(gx,g.y,q.z-.24),vec3(hw,.045,.28)),6.);U(b3(vec3(gx,g.y-.56,q.z-.49),vec3(hw,.020,.022)),8.);
    U(max(max(abs(mod(q.x,.13)-.065)-.010,abs(q.z-.49)-.010),max(abs(g.y-.29)-.27,abs(gx)-hw)),8.);U(max(max(abs(q.z-.24)-.26,abs(abs(gx)-hw+.01)-.012),max(abs(g.y-.29)-.27,abs(mod(q.z,.13)-.065)-.010)),8.);
    vec3 f_=vec3(cx,g.y-.22,q.z-.44);if(has>.5){float e_=(length(f_/vec3(.36,.20,.17))-1.)*.16;if(e_<.2)U((e_-posy(q,sd)+.045)*.62,7.);}}}
  U(b3(q-vec3(W*.5,2.80,.06),vec3(W*.5,.06,.12)),2.);
  U(b3(q-vec3(W*.5,e+.02,.14),vec3(W*.5,.075,.24)),2.);U(b3(q-vec3(W*.5,e-.12,.07),vec3(W*.5,.07,.13)),2.);U(max(b3(q-vec3(W*.5,e-.12,.20),vec3(W*.5,.05,.10)),abs(mod(q.x,.26)-.13)-.05),2.);
  float ms=max(max((q.z+.10+(q.y-e)*.34)*.945,side),max(q.y-e-h,e-q.y));U(ms,5.);U(b3(q-vec3(W*.5,e+h,-h*.34-.12),vec3(W*.5,.05,.09)),2.);
  vec3 dm=vec3(cx,q.y-e-.55,q.z+.45);float dd=b3(dm,vec3(.33,.42,.42));dd=max(dd,-ex(hole(dm.xy+vec2(0,.05),vec2(.19,.17),1.),dm.z-.42,.10));U(dd,2.);U(ex(hole(dm.xy+vec2(0,.05),vec2(.19,.17),1.),dm.z-.34,.01),4.);U(max(b3(dm-vec3(0,.46,.03),vec3(.40,.10,.47)),(abs(dm.x)*.45+dm.y-.56)*.9),5.);
  U(b3(q-vec3(W*.16,e+h+.2,-1.6),vec3(.26,.65,.40)),15.);
  float gw=W/3.,gi=clamp(floor(q.x/gw),0.,2.),gx=rep(q.x,gw,3.);
  if(q.y<2.75){if(gi==1.)door(w,vec3(gx,q.y-1.05,q.z),vec2(.42,.95),1.,.30);else{float o_=hole(vec2(gx,q.y-1.15),vec2(gw*.33,.70),1.);w=max(w,-ex(o_,q.z,.24));U(ex(o_,q.z+.22,.012),4.);U(ex(max(o_,min(abs(gx)-.022,abs(q.y-1.75)-.02)),q.z+.185,.024),3.);U(ex(max(hole(vec2(gx,q.y-1.15),vec2(gw*.33,.70)+.10,1.),-o_),q.z-.02,.05),6.);}}
 }else if(st<4.5){ // ---- a southern house: washed walls, shutters, deep tiled eaves, a climber in flower
  float n=max(2.,floor(W/1.7)),cw=W/n,qi=clamp(floor(q.x/cw),0.,n-1.),cx=rep(q.x,cw,n);
  if(q.y>2.6)window(w,vec3(cx,q.y-3.62,q.z),vec2(.27,.40),qi==0.?1.:0.,1.,1.,sd+qi*3.);
  float rs=e+.10+(.58-q.z)*.34,wv=.030*cos(q.x*15.);U(max(max(abs(q.y-rs-wv)*.90-.055,q.z-.58),max(side,-3.4-q.z)),5.);U(max(max((q.y-rs)*.9,e-.1-q.y),max(q.z+.02,side)),1.);
  U(max(max(abs(mod(q.x,.42)-.21)-.045,abs(q.y-rs+.12)-.045),max(q.z-.50,-q.z)),12.);
  door(w,q-vec3(W*.76,1.06,0),vec2(.44,.94),1.,.32);
  window(w,q-vec3(W*.30,1.42,0),vec2(W*.15,.56),1.,1.,0.,sd);
  float cl=ns(vec3(q.xy*1.5,sd))*.62+ns(vec3(q.xy*3.7,sd+2.))*.38,mk=cl*1.15-.22-3.4*abs(u-.535)*sst(3.4,2.2,q.y)-1.5*abs(q.y-2.72)*sst(2.0,3.0,q.y);if(q.z<.8&&q.y<e)U(max((q.z-clamp(mk*.80,-.2,.26)-posy(q,sd)+.05)*.50,-q.z+.004),7.);
 }else if(st<5.5){ // ---- an old Chinese house: open gallery, red columns, a roof that lifts at both ends
  w=max(w,-b3(q-vec3(W*.5,1.32,.0),vec3(W*.5-.13,1.34,1.05)));
  float cw=W/3.,cc=abs(mod(q.x+cw*.5,cw)-cw*.5);cc=q.x<cw*.5?abs(q.x-.17):q.x>W-cw*.5?abs(W-.17-q.x):cc;
  U(max(length(vec2(cc,q.z+.13))-.105,max(q.y-2.66,-q.y)),11.);U(max(length(vec2(cc,q.z+.13))-.165+.05*sst(.16,.30,q.y),max(q.y-.30,-q.y)),6.);
  U(b3(q-vec3(W*.5,2.60,-.10),vec3(W*.5,.13,.15)),16.);U(b3(q-vec3(W*.5,2.80,-.02),vec3(W*.5,.05,.20)),11.);
  float dx=mod(q.x,cw*.25)-cw*.125;U(b3(vec3(dx,q.y-1.28,q.z+1.02),vec3(cw*.125-.018,1.22,.035)),17.);
  U(max(ex(max(b2(vec2(dx,q.y-1.72),vec2(cw*.125-.05,.62)),min(abs(mod(q.x,.115)-.0575)-.012,abs(mod(q.y,.15)-.075)-.012)),q.z+.97,.018),-9.),17.);
  U(b3(q-vec3(W*.5,.07,-.35),vec3(W*.5,.075,.80)),6.);
  vec2 lw=vec2(rep(q.x,cw,3.),q.y-e+.68);if(q.y>2.9){float o_=b2(lw,vec2(cw*.33,.27));w=max(w,-ex(o_,q.z,.12));U(ex(o_,q.z+.11,.01),4.);U(ex(max(o_,min(abs(mod(lw.x+lw.y,.20)-.10)*.7-.014,abs(mod(lw.x-lw.y,.20)-.10)*.7-.014)),q.z+.06,.02),17.);U(ex(max(b2(lw,vec2(cw*.33,.27)+.05),-o_),q.z-.01,.045),17.);}
  float s_=1.02-q.z,vv=abs(2.*u-1.),v2=vv*vv,li=.62*v2*v2*vv*exp(-max(s_,0.)*.55),ys=e-.10+.27*s_+.085*s_*s_+li,tl=.034*abs(sin(q.x*8.5));
  float rf=max(max(abs(q.y-ys-tl)*.74-.075,-s_),max(s_-3.,side));U(rf,5.);U(max(max((q.y-ys)*.74,e-.2-q.y),max(q.z+.02,max(side,s_-3.))),1.);
  U(max(max(abs(q.y-ys+.16)*.8-.05,abs(mod(q.x,.30)-.15)-.045),max(-s_+.10,-q.z)),11.);
  float yr=e-.10+.27*3.+.085*9.+.16+.42*v2*v2;U(max(abs(q.y-yr)*.8-.13,max(abs(s_-3.)-.11,side)),18.);
 }else if(st<6.5){ // ---- a small picture-house of the nineteen-thirties
  float m=abs(mid);for(int i=0;i<3;i++){float f=float(i);U(b3(q-vec3(W*.5,e+h*(f+1.)/6.,-.22-.04*f),vec3(W*(.37-.13*f),h*(f+1.)/6.,.22+.0*f)),1.);U(b3(q-vec3(W*.5,e+h*(f+1.)/3.,-.2-.04*f),vec3(W*(.37-.13*f)+.03,.035,.27)),2.);}
  U(b3(q-vec3(W*.5,3.02,.02),vec3(W*.5,.045,.07)),2.);U(b3(q-vec3(W*.5,3.20,.02),vec3(W*.5,.045,.06)),3.);U(b3(q-vec3(W*.5,e,.05),vec3(W*.5,.05,.10)),2.);
  float fn=mod(mid+.17,.34)-.17;U(max(max(b3(vec3(fn,q.y-(3.4+e+h*.62)*.5,q.z-.03),vec3(.060,(e+h*.62-3.4)*.5,.13)),0.*m),m-W*.19),2.);
  window(w,vec3(m-W*.34,q.y-(3.35+e)*.5-.05,q.z),vec2(W*.085,max(.3,(e-3.35)*.5-.42)),1.,0.,0.,sd);
  vec3 cn=q-vec3(W*.5,2.55,.52);U(b3(cn,vec3(W*.44,.13,.50))-.06,3.);U(b3(cn-vec3(0,0,.0),vec3(W*.44+.075,.035,.575)),2.);U(b3(cn-vec3(0,.34,.40),vec3(W*.30,.17,.03)),2.);
  w=max(w,-b3(q-vec3(W*.5,1.12,0),vec3(W*.17,1.10,.55)));U(b3(q-vec3(W*.5,1.08,-.53),vec3(W*.17,1.08,.01)),4.);U(max(b3(q-vec3(W*.5,1.08,-.50),vec3(W*.17,1.08,.03)),min(abs(mod(mid,W*.17)-W*.085)-(W*.085-.035),1.)*-1.),3.);
  window(w,vec3(m-W*.33,q.y-1.40,q.z),vec2(W*.095,.62),0.,0.,0.,sd);
 }else{ // ---- a garden behind a low wall
  w=max(b3(q-vec3(W*.5,.50,-.15),vec3(W*.5,.50,.15)),-(abs(mid)-.55-.12));w=max(w,-(b2(vec2(mid,q.y-1.),vec2(.55,1.6))));U(max(b3(q-vec3(W*.5,1.04,-.15),vec3(W*.5,.05,.21)),.62-abs(mid)),6.);
  U(b3(vec3(abs(mid)-.68,q.y-.95,q.z+.15),vec3(.15,.95,.17)),1.);U(b3(vec3(abs(mid)-.68,q.y-1.95,q.z+.15),vec3(.20,.05,.22)),6.);U(length(vec3(abs(mid)-.68,q.y-2.12,q.z+.15))-.13,6.);
  U(max(max(abs(mod(q.x,.15)-.075)-.014,abs(q.z+.15)-.014),max(q.y-1.35-.22*cos(mid*2.6),abs(mid)-.53)),3.);U(max(abs(q.y-1.30-.22*cos(mid*2.6))-.022,max(abs(q.z+.15)-.02,abs(mid)-.53)),3.);
  U(max(max(q.y-.04,q.z+.3),-6.-q.z),19.);
  float hd=max(b3(q-vec3(W*.5,.75,-.95),vec3(W*.5-.1,.72,.38))-.12,.62-abs(mid)-0.);U((hd-bump(q*.8+sd)*.34+.10)*.55,7.);
  float hb=b3(q-vec3(W*.5,1.3,-3.6),vec3(W*.5-.02,1.35,.7))-.2;U((hb-bump(q*.55+sd)*.62+.2)*.50,20.);
  float ar=ex(abs(length(vec2(mid,max(q.y-1.95,0.)))-.68)-.05,q.z+.15,.16);if(q.y>1.9)U((ar-bump(q*1.2+sd)*.24+.02)*.55,7.);
 }
 if(st>2.5&&st<4.5&&h1(sd+2.2)>.42)awning(q-vec3(0,0,.05),W*.04,W*.58,2.66,.98);
 U(w,1.);
 if(isOpen(j)){D=max(D,-room(j,q));furnish(j,q);}
}
void map(vec3 p){
 int j=FJ<0?houseAt(p.z,p.x>0.?16:0):FJ;vec4 A=HA[j];house(j,vec3(p.z-A.x,p.y,A.z-abs(p.x)));
 BD=min(p.z-A.x,A.y-p.z)+.03;D=min(D,abs(p.x)+3.2);}
const vec3 SUND=vec3(.4146,.8292,.3731);
float shade(vec3 p,vec3 n,float dist){ // is the way to the sun free? the further the edge, the softer
 float res=1.,t=.03+.004*dist;FJ=-1;
 for(int i=0;i<60;i++){vec3 q=p+n*.012+SUND*t;if(q.y>10.5||abs(q.x)>13.)break;map(q);res=min(res,.5+.5*D/(.0045+.022*t));if(res<.02)return 0.;t+=clamp(min(D*.9,BD),.02,.8);}
 res=clamp(res,0.,1.);return res*res*(3.-2.*res);}
float hollow(vec3 p,vec3 n){float a=0.,k=1.;FJ=-1;for(int i=0;i<6;i++){float h=.03+.17*float(i*i)*.42;map(p+n*h);a+=(h-min(D,h))*k/h;k*=.72;}return clamp(1.-a*.36,0.,1.);}
vec3 normal(vec3 p,float e){vec3 n=vec3(0);for(int i=0;i<4;i++){vec3 k=.5773*(2.*vec3(((i+3)>>1)&1,(i>>1)&1,i&1)-1.);map(p+k*e);n+=k*D;}return normalize(n);}

// what each thing is made of
vec3 skin(int j,vec3 q,vec3 n,float m,float px,out float gloss){
 vec4 A=HA[j];float W=A.y-A.x,e=A.w,st=HB[j].x,sd=HB[j].y*37.+float(j);vec3 C1=HC[j],C2=HD[j];gloss=0.;
 float side=step(.7,abs(n.x)),X=side>.5?q.z:q.x,Y=q.y,age=ns(vec3(X*.9,Y*.7,sd)),fine=ns(vec3(X*9.,Y*9.,sd+q.z*5.)),near=clamp(1.4-px*26.,0.,1.);
 vec3 stone=vec3(.60,.60,.62)*(.80+.35*fine);
 if(m<1.5||m==14.||m==13.){
  vec3 c=m==14.?mix(C2,vec3(.90),.16):C1;c*=.80+.30*age+.10*(fine-.5);
  c*=1.-.16*sst(.45,.95,ns(vec3(X*2.3,Y*.35,sd+4.)))*sst(e,e-2.2,Y); // rain has run down here for years
  if(st<.5||st>4.5&&st<5.5&&Y>2.8){float rw=floor(Y*(st<.5?8.:9.)),br=h1(floor(X*3.6+.5*mod(rw,2.))*3.1+rw*7.7);float jt=1.-step(.13,fract(Y*(st<.5?8.:9.)))*step(.06,fract(X*3.6+.5*mod(rw,2.)));c*=mix(1.,.80+.36*br,.75);c=mix(c,vec3(.72,.70,.70),jt*.55*near);}
  else if(st>.5&&st<1.5&&Y<2.6){float rw=floor(Y*2.6),br=h1(floor(X*1.7+.43*rw)*5.+rw*11.);c=vec3(.66,.64,.65)*(.74+.42*br)*(.86+.24*fine);float jt=1.-step(.07,fract(Y*2.6))*step(.05,fract(X*1.7+.43*rw));c*=1.-.35*jt*near;}
  else if(st>1.5&&st<2.5){if(m==13.){float rw=floor(Y*5.2),a=fract(X*4.2+.5*mod(rw,2.))-.5,b=fract(Y*5.2);float sc=sst(.52,.40,length(vec2(a,b-.62)*vec2(1.,.9)));c=C2*mix(1.1,.45+.85*sc,.8*near)*(.85+.3*h1(floor(X*4.2)+rw*3.));}else{float b=fract(Y*5.6);c*=1.-(.42*sst(.16,.0,b)+.12*b)*mix(.35,1.,near);}}
  else if(st>2.5&&st<3.5&&Y<2.75)c=mix(c,vec3(.84,.83,.84),.55)*(1.-.30*(1.-step(.10,fract(Y*2.5)))*near);
  if(side>.5){float iv=leaf(vec2(X,Y)*1.7,sd);if(h1(sd+9.)>.4&&st<6.5)c=mix(c,mix(vec3(.05,.15,.09),vec3(.22,.38,.18),fine),sst(.0,.12,iv-.40-.13*Y-.05*X));}
  return c*mix(.72,1.,sst(.0,.7,Y));}
 if(m==2.)return vec3(.84,.84,.86)*(.88+.16*fine);
 if(m==3.&&j==17&&q.y<2.45&&q.x>2.)return vec3(.56,.84,.78)*(.86+.2*fine); // the open door, light against the plum turret
 if(m==3.)return C2*(.82+.3*age)*(.92+.16*fine)+.01;
 if(m==4.){gloss=1.;return vec3(.03,.04,.06);}
 if(m==5.){
  if(st>4.5&&st<5.5)return mix(vec3(.20,.25,.33),vec3(.36,.41,.49),.5+.5*sin(q.x*17.))*(.82+.3*fine);
  if(st>3.5&&st<4.5)return vec3(.66,.33,.29)*(.70+.45*h1(floor(q.x*2.39)+floor(q.z*3.5)*7.))*(.88+.2*fine);
  vec3 t=st>2.5&&st<3.5?C2:mix(vec3(.24,.31,.46),vec3(.58,.29,.28),step(.5,h1(sd*.37)));float k=st>2.5&&st<3.5?Y:q.z,rw=floor(k*4.5),b=fract(k*4.5);
  return t*(.72+.5*h1(floor(q.x*4.+.5*mod(rw,2.))*3.+rw*9.))*mix(1.,.62+.45*sst(.0,.22,b),near);}
 if(m==6.)return stone;
 if(m==7.){vec3 g=mix(vec3(.05,.16,.08),vec3(.24,.42,.17),ns(q*11.+sd));vec3 q_=st>1.5&&st<2.5?q-vec3(W*.24,j==17?.60:.98,1.18):q;float hd=heads(onto(q_),sd),wh=h1(sd*3.3+floor(q.x*1.1)*2.7+floor(q.y*.7));vec3 f_=st>3.5&&st<4.5&&q.y<e&&abs(q.z)<.6?mix(vec3(.84,.18,.46),vec3(.58,.32,.84),step(.5,h1(sd))):bloom(wh);return mix(g,f_*(.72+.40*sst(.9,.1,hd))*(.9+.2*fine),sst(1.04,.84,hd));}
 if(m==8.)return vec3(.060,.075,.105);
 if(m==9.){float k=step(.5,fract(q.x*2.1+.25));return mix(vec3(.86,.87,.90),cloth(h1(sd+8.)),k)*(.93+.1*fine);}
 if(m==11.)return vec3(.60,.085,.095)*(.86+.25*fine);
 if(m==12.)return C2*(.70+.55*ns(vec3(q.x*3.,q.y*3.,q.z*9.)+sd));
 if(m==15.)return vec3(.60,.30,.27)*(.75+.4*fine);
 if(m==16.){float a=abs(fract(q.x*2.)-.5);return mix(vec3(.07,.20,.38),mix(vec3(.42,.68,.70),vec3(.80,.82,.86),step(.36,a)),sst(.14,.22,a)*sst(.10,.05,abs(q.y-2.6)));}
 if(m==17.)return mix(C2,vec3(.30,.14,.12),.35)*(.75+.35*fine);
 if(m==18.)return vec3(.52,.56,.62)*(.85+.2*fine);
 if(m==19.)return vec3(.16,.32,.12)*(.7+.6*fine);
 return mix(vec3(.05,.15,.09),vec3(.22,.38,.18),ns(q*5.+sd));}

// inside the open houses: papered walls, a wooden floor, things of someone's own
vec3 indoors(int j,vec3 q,vec3 n,float m){
 vec3 t=q-nook(j);float fine=ns(q*17.),r_=length(t.xz);
 if(m==21.)return vec3(.42,.24,.19)*(.8+.3*fine);
 if(m==22.)return mix(vec3(.10,.30,.14),j==1?vec3(.90,.85,.96):vec3(.92,.92,.97),sst(.40,.52,ns(t*19.)));
 if(m==23.)return vec3(1.25,1.12,1.06);
 if(m==24.)return (j==1?vec3(.21,.33,.51):mix(vec3(.66,.20,.32),vec3(.86,.85,.88),step(.5,fract(r_*4.7))))*(.85+.25*fine);
 if(m==25.)return j==1?vec3(.90,.89,.92):vec3(.22,.42,.72);
 if(m==26.){vec2 u=q.zy-vec2(-1.05,1.62);if(max(abs(u.x)-.24,abs(u.y)-.30)>0.)return vec3(.88);return mix(mix(vec3(.16,.44,.46),vec3(.36,.62,.50),fine),mix(vec3(.93,.72,.74),vec3(.45,.66,.92),sst(-.05,.28,u.y)),sst(-.02,.02,u.y+.05*sin(u.x*13.)));}
 if(n.y>.7)return vec3(.52,.34,.27)*(.74+.40*h1(floor(q.z*7.)*3.1+float(j)))*(.86+.24*fine);
 if(n.y<-.7)return vec3(.88);
 if(j==1&&n.z>.7&&abs(q.x-2.10)<1.75&&q.y<2.22){float y=q.y-1.19;return abs(abs(q.x-2.10)-.60)<.02?vec3(.88):y<-.80?vec3(.80):mix(vec3(.46,.64,.32),mix(vec3(.74,.88,1.05),vec3(.36,.60,1.),sst(0.,.9,y)),sst(.0,.12,y));} // the window
 float X=abs(n.x)>.7?q.z:q.x;if(q.y<nook(j).y+.13)return vec3(.88);
 return j==1?vec3(.17,.25,.36):vec3(.60,.78,.82)*(1.-.09*step(.5,fract(X*4.)));}

`+DOOR+`
void main(){
 vec2 g_=gl_FragCoord.xy+jit,u=(g_*2.-R)/R.y*wide;u.y-=TILT;vec3 ro=vec3(0,EYE,0),d=normalize(vec3(u,fov));
 float zz=1./d.z,tmax=66.*zz;bool gr=d.y<-.0005&&EYE/-d.y<tmax;if(gr)tmax=EYE/-d.y;
 float t=3.1/max(abs(d.x),1e-4);bool hit=false;FJ=-1;
 if(t<tmax)for(int i=0;i<150;i++){map(ro+d*t);if(D<min(.0010*t,.010)){hit=true;break;}t+=min(D*.88,BD);if(t>tmax)break;}
 vec3 a=vec3(0),s=vec3(0);float z=1e3;
 if(hit||gr){
  if(!hit)t=tmax;vec3 p=ro+d*t,n=vec3(0,1,0),alb;z=p.z;bool in_=false;int FJ_=-1;vec3 glow=vec3(0);float gloss=0.,px=t/(R.y*.5*fov);
  if(hit){
   int j=houseAt(p.z,p.x>0.?16:0);vec4 A=HA[j];FJ=FJ_=j;map(p);float m=MT;n=normal(p,.0025+.0006*t);
   vec3 q=vec3(p.z-A.x,p.y,A.z-abs(p.x)),nl=vec3(n.z,n.y,-n.x*sign(p.x));alb=skin(j,q,nl,m,px*8.,gloss);
   in_=isOpen(j)&&room(j,q)<.02;if(in_){alb=indoors(j,q,nl,m);gloss=0.;vec3 l=q-nook(j)-vec3(0,1.6,0);glow=vec3(1.02,.92,.90)*(m==23.?1.3:.40+.75/(1.+.8*dot(l,l)));}
   if(!in_&&(m==1.||m==6.)){vec3 w=p*14.;float e=.35,b0=ns(w);n=normalize(n-.10*clamp(1.5-t*.08,0.,1.)*vec3(ns(w+vec3(e,0,0))-b0,ns(w+vec3(0,e,0))-b0,ns(w+vec3(0,0,e))-b0)/e);}
  }else{
   float ln=abs(abs(p.x)-2.55),line=sst(.17,.14,ln);vec2 st=mix(vec2(p.x*2.9,p.z*2.1),vec2((abs(p.x)-2.40)*3.3,p.z*.8),step(.5,line));st.x+=line>.5?0.:.5*mod(floor(st.y),2.)+.12*sin(floor(st.y)*2.3);
   vec2 e=abs(fract(st)-.5),tile=floor(st);float jt=sst(.40,.49,max(e.x,e.y))*clamp(1.3-t*.035,0.,1.);
   alb=mix(mix(vec3(.47,.49,.53),vec3(.56,.48,.50),h1(tile.x*3.3+tile.y*5.9)*.8),vec3(.60,.60,.61),line)*(.84+.28*h1(tile.x*7.1+tile.y*13.7))*(1.-.38*jt)*(.90+.10*ns(vec3(p.xz*3.,4.))+.12*ns(vec3(p.xz*21.,2.)));
   n=normalize(vec3((h1(tile.x*2.+tile.y*9.)-.5)*.05,1.,(h1(tile.x*5.+tile.y*3.)-.5)*.05));}
  float nl=max(dot(n,SUND),0.),sh=nl>.0?shade(p,n,t):0.,ao=hollow(p,n);
  vec3 up=mix(vec3(.30,.31,.33),AIR*1.25,clamp(.5+.5*n.y,0.,1.));up+=vec3(.20,.19,.19)*clamp(-n.x*sign(p.x)*.8,0.,1.)*sst(9.,0.,p.y); // light thrown back by the sunlit stones and the houses opposite
  if(in_){up=glow;ao=mix(1.,ao,.6);}
  a=alb*up*ao*1.02;s=alb*SUNC*(hit?1.62:1.24)*nl*sh;
  if(gloss>.5){vec3 rf=reflect(d,n);float fr=.10+.90*pow(1.-max(dot(-d,n),0.),4.);rf.y=abs(rf.y)+.04;
   vec3 sk=mix(vec3(.50,.72,1.05),vec3(.10,.27,.72),sst(.0,.7,rf.y))+.35*sst(.55,.75,ns(rf*4.+p*.3));float cur=sst(.45,.62,ns(vec3(p.z*2.1,floor(p.y*.6),3.)));
   float opp=sst(.02,-.02,rf.y-.16-.13*h1(floor(p.z*.22+rf.z*3.)));sk=mix(sk,vec3(.34,.33,.37)+.22*vec3(h1(floor(p.z*.22+rf.z*3.)),h1(floor(p.z*.22+rf.z*3.)+3.),h1(floor(p.z*.22+rf.z*3.)+7.)),opp);
   a=mix(vec3(.030,.040,.065)+cur*vec3(.24,.23,.25),sk,clamp(fr*1.1+.10,0.,1.))*(.35+.65*ao);s*=.4;}
 if(in_&&FJ_==1&&pictured)seen(p,a,s,z);
  float f=exp(-z*.0095)*(1.-sst(46.,66.,z));vec3 hz=hazeC()/max(amb,1e-4);a=a*f+hz*(1.-f);s*=f;
 }else a=mix(sky(d)/max(amb,1e-4),hazeC()/max(amb,1e-4),sst(.05,.0,d.y)*.6);
 oA=vec4(a,1./z);oS=vec4(s,1.);
}`;

// Showing the street: a little movement of the head, and a real lens that finds its focus
export const STREET=`
uniform sampler2D PA,PS;uniform float wide;out vec4 o;
void main(){
 vec2 u=(gl_FragCoord.xy*2.-R)/R.y,k=vec2(R.y/R.x,1.)/wide;
 #define UV(q) ((q)*k*.5+.5)
 vec2 q=u;float w=0.;for(int i=0;i<4;i++){vec4 a=texture(PA,UV(q));w=a.a/max(texture(PS,UV(q)).a,1e-3);q=u+vec2(sway*fov*w,0.);}
 #define COC(w) (ap*abs((w)-1./zf)*.26+.0010)
 float c0=COC(w),rad=max(c0,COC(1./62.)*step(w,.02)),big=c0;
 for(int i=0;i<6;i++){float a=float(i)*1.0472;vec2 g=q+vec2(cos(a),sin(a))*ap*.03;float wn=texture(PA,UV(g)).a/max(texture(PS,UV(g)).a,1e-3);if(wn>w)big=max(big,COC(wn));}
 big=min(big,.16);vec3 A=vec3(0),S=vec3(0);float n=0.,W=0.,tw=h1(dot(gl_FragCoord.xy,vec2(.0671,.5837)))*6.283;
 float N=clamp(floor(big*R.y*1.1),14.,40.);tw*=sst(.012,.030,big);
 for(float i=0.;i<N;i++){
  float f=(i+.5)/N,l=sqrt(f)*big,a=i*2.39996+tw;vec2 g=q+vec2(cos(a),sin(a))*l;
  vec4 pa=texture(PA,UV(g)),ps=texture(PS,UV(g));float m=max(ps.a,1e-3),wn=pa.a/m,cn=wn<w-.004?min(COC(wn),c0*1.02):COC(wn);
  float k_=sst(l*.86-.0022,l*1.0+.0006-.0022,cn);A+=pa.rgb/m*k_;S+=ps.rgb/m*k_;W+=wn*k_;n+=k_;}
 if(n<.5){vec4 pa=texture(PA,UV(q)),ps=texture(PS,UV(q));A=pa.rgb/max(ps.a,1e-3);S=ps.rgb/max(ps.a,1e-3);W=w;n=1.;}
 float z=1./max(W/n,1e-3),L=mix(litAt(z,0.),litAt(z,16.),sst(-.15,.15,u.x));
 o=vec4(A/n*amb+S/n*L,1);
}`;

// Everything that stands in the street: trees, people and their shadows
export const THING_V=`
layout(location=0)in vec2 q;layout(location=1)in vec4 A;layout(location=2)in vec4 B;layout(location=3)in vec4 C;layout(location=4)in vec4 D;layout(location=5)in vec4 E;
out vec2 w,uv,gp;flat out vec4 b,k,m,e2;flat out float bl,z,sz,sunny,soft;
#ifdef WALK
uniform vec3 cam;uniform mat3 M;uniform float tilt,pan;
#endif
void main(){
#ifdef WALK
 vec3 cp=transpose(M)*(vec3(A.x,EYE,A.z)-cam);z=max(cp.z,.05); // seen from anywhere on the way into the house
#else
 z=A.z;
#endif
 sz=A.w;b=B;k=C;m=D;e2=E;bl=coc(z)*z/fov*.58;
 soft=max(0.,coc(z)-.06)*z/fov*.58/sz; // how far the inner pattern has to melt while the eye is still finding its focus; 0 once it has
 vec2 half_=vec2(sz+bl),mid=vec2(0);
 if(C.x==2.||C.x==3.)bl=min(bl,.26);
 if(C.x>=4.){bl=min(bl,.24+min(.4*soft*sz,.16));half_=(D.x<2.5?vec2(1.62,2.05):vec2(1.05,.86))*sz+bl*1.2;mid.y=(D.x<2.5?1.98:.80)*sz;}
 if(C.x==2.||C.x==3.){float big=D.x==6.||D.x==7.||D.x==10.?1.:0.;half_=vec2(.62*max(1.,D.y)+.16+big*.34*D.y,1.34*D.z)*sz+bl*(1.2+big*.9);mid.y=1.24*D.z*sz;}
 uv=q;w=mid+q*half_;vec2 s=w;gp=vec2(0);sunny=sunAt(vec3(A.x,1.2,A.z),.5)*litAt(A.z,0.);
 if(C.x==2.)sunny*=1.-sst(0.,.7,abs(A.x)-HA[houseAt(A.z,A.x>0.?16:0)].z); // no sun once inside a house
 if(C.x==3.||C.x==5.){ // a shadow lies on the stone, falling towards the viewer and to the left
  if(C.x==3.)sunny=1.-A.y; // it fades as someone reaches a doorstep
  gp=vec2(A.x+s.x-s.y*SUNX,max(A.z-s.y*SUNZ,.6));
#ifdef WALK
  vec3 g3=transpose(M)*(vec3(gp.x,0.,gp.y)-cam);gp.y=max(g3.z,.05);gl_Position=vec4((g3.x*fov-pan*g3.z)*R.y/R.x,g3.y*fov+tilt*g3.z,0,g3.z);return;
#endif
  gl_Position=vec4((gp.x-sway)*fov*R.y/R.x,-EYE*fov+TILT*gp.y,0,gp.y);return;}
#ifdef WALK
 vec2 g=(cp.xy+vec2(0,A.y-EYE)+s)*fov/z+vec2(-pan,tilt);
#else
 vec2 g=(A.xy+s-vec2(sway,EYE))*fov/z;g.y+=TILT;
#endif
 gl_Position=vec4(g.x*R.y/R.x,g.y,0,1);
}`;
// ... and how each of them is painted
export const THING_F=`
in vec2 w,uv,gp;flat in vec4 b,k,m,e2;flat in float bl,z,sz,sunny,soft;out vec4 o;
float B1,al=0.,edge=1e3,seed;vec3 pre=vec3(0);
float cap(vec2 p,vec2 a,vec2 c,float r,float s){vec2 e=p-a,f=c-a;float h=clamp(dot(e,f)/dot(f,f),0.,1.);return length(e-f*h)-mix(r,s,h);}
float ell(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;return (length(q)-1.)*min(r.x,r.y);}
// a flat hat (r.x>r.y): the same outline as ell, but the distance is true in every direction, so that blur does not pull the brim out sideways
float brim(vec2 p,vec2 c,vec2 r){p-=c;float f=r.x*r.x-r.y*r.y,t=clamp(p.x/r.x,-1.,1.)*f/r.x;return length(p-vec2(t,0))-r.y*sqrt(1.-t*t/f);}
float sm(float a,float c,float t){float h=clamp(.5+.5*(c-a)/t,0.,1.);return mix(c,a,h)-t*h*(1.-h);}
// lay one patch of paint over what is already there
void lay(float d,vec3 c){d*=sz;float a=sst(B1,-B1,d);pre=mix(pre,c,a);al=a+al*(1.-a);edge=min(edge,d);}
#ifdef WALK
`+FILM_AT+`
#else
uniform sampler2D PA,PS;uniform float wide;
#endif
float fade(float f){float g=soft*f*.6;return exp(-g*g);} // what is left of a pattern with f patches to a metre
#ifdef WALK
float clear_(vec2 q){return 1.-sst(.10,.22,depthAt(q)*z-1.);}
#else
float clear_(vec2 q){q=q*vec2(R.y/R.x,1.)/wide*.5+.5;float w_=texture(PA,q).a/max(texture(PS,q).a,1e-3);return 1.-sst(.004,.016,w_-1./z);}
#endif
float inFront(){vec2 q=(gl_FragCoord.xy*2.-R)/R.y;
#ifndef WALK
 q.x+=sway*fov/z;
#endif
 if(soft<=0.)return clear_(q);
 float r=min((coc(z)-.06)*.26,.12),a=0.,j=h1(dot(gl_FragCoord.xy,vec2(.0671,.5837)))-.5;for(float i=-4.;i<5.;i++)a+=clear_(q+vec2((i+j)*.25*r,0.))*(5.-abs(i));return a/25.;} // a blurred wall hides things with a blurred edge
#ifdef WALK
void shadow(float a){float s=sunAtFilm((gl_FragCoord.xy*2.-R)/R.y)*litAt(4.5,0.);a*=.66*s*exp(-gp.y*.017)*sst(.7,1.6,gp.y);o=vec4(vec3(.055,.085,.16)*amb*a,a);}
#else
void shadow(float a){vec2 q=(gl_FragCoord.xy*2.-R)/R.y;q.x+=sway*fov/max(gp.y,.5);vec4 t_=texture(PS,q*vec2(R.y/R.x,1.)/wide*.5+.5);float s=clamp(dot(t_.rgb/max(t_.a,1e-3),vec3(.33))/.42,0.,1.)*litAt(gp.y,0.);a*=.66*s*exp(-gp.y*.017)*sst(.7,1.6,gp.y);o=vec4(vec3(.055,.085,.16)*amb*a,a);}
#endif
void main(){
 float fog=exp(-z*.011);
 vec2 p=w/sz;seed=k.w*57.;

 if(k.x>3.5){ // things that grow. m = kind, density of blossom, swing;  b = leaf, e2 = blossom
  B1=max(bl,.02)+(k.x>4.5?.07:0.);float kd=floor(m.x+.5),d,light,hole=0.;p.x-=m.z*p.y*p.y*.05+.02*sin(T*.7+seed)*p.y*.4;
  float n1=leaf(p*2.6,seed),n2=leaf(p*7.5+vec2(sin(T*.8+p.y*2.)*.08,0.),seed),n3=leaf(p*19.,seed+3.),spots=clamp(1.-heads(p*(m.x<2.5?6.5:9.)+vec2(0.,.0),seed)*.55+(n1-.5)*.35,0.,1.);
  n1=mix(.5,n1,fade(2.));n2=mix(.5,n2,fade(7.5));n3=mix(.5,n3,fade(19.));
  vec3 dark=b.rgb*.17,mid=b.rgb,flower=e2.rgb;
  if(kd<2.5){
   if(kd<.5){ // a round crown
    d=min(min(ell(p,vec2(0.,2.55),vec2(1.02,.92)),ell(p,vec2(-.52,2.15),vec2(.70,.58))),min(ell(p,vec2(.55,2.20),vec2(.68,.60)),ell(p,vec2(.10,3.20),vec2(.68,.60))))+(n1-.5)*.75+(n2-.5)*.42;
    lay(cap(p,vec2(0,.1),vec2(.03,2.2),.062,.042),vec3(.17,.14,.14));hole=1.;
   }else if(kd<1.5){ // slim and tall, like a flame
    d=ell(p+vec2(.03*sin(p.y*2.),0.),vec2(0,2.05),vec2(.40*(1.15-.16*p.y),1.85))+(n2-.5)*.26+(n1-.5)*.12;lay(cap(p,vec2(0,.05),vec2(0,.5),.06,.05),vec3(.17,.14,.14));
   }else{ // wide, with hanging branches
    float str=mix(.5,ns(vec3(p.x*9.,p.y*1.3,seed)),fade(9.));d=min(ell(p,vec2(0,2.75),vec2(1.25,.70)),max(ell(p,vec2(0,2.15),vec2(1.30,1.10)),.20-(str-.18)))+(n1-.5)*.5+(n2-.5)*.25;
    lay(cap(p,vec2(-.05,.05),vec2(.02,1.3),.085,.06),vec3(.20,.16,.18));lay(min(cap(p,vec2(.02,1.3),vec2(-.45,2.5),.05,.03),cap(p,vec2(.02,1.3),vec2(.42,2.55),.05,.03)),vec3(.20,.16,.18));hole=.7;}
   light=clamp(.42+.50*p.x+.38*(p.y-2.3)+(n2-.5)*2.0+(n3-.5)*.9,0.,1.);
  }else if(kd<3.5){ // a bush by the wall
   d=min(ell(p,vec2(0,.62),vec2(.78,.60)),min(ell(p,vec2(-.52,.45),vec2(.46,.44)),ell(p,vec2(.50,.50),vec2(.50,.48))))+(n1-.5)*.35+(n2-.5)*.20;light=clamp(.35+.4*p.x+.7*(p.y-.5)+(n2-.5)*1.6,0.,1.);
  }else if(kd<4.5){ // a pot, overflowing
   lay(max(abs(p.x)-.24-.10*p.y,abs(p.y-.21)-.21),mix(vec3(.62,.34,.30),vec3(.24,.40,.62),step(.5,h1(seed)))*(.85+.3*p.x));lay(max(abs(p.x)-.31,abs(p.y-.42)-.035),mix(vec3(.68,.40,.35),vec3(.30,.47,.70),step(.5,h1(seed))));
   d=min(ell(p,vec2(0,.72),vec2(.46,.36)),ell(p,vec2(.08,.50),vec2(.44,.18)))+(n2-.5)*.24+(n1-.5)*.12;light=clamp(.4+.6*p.x+.9*(p.y-.6)+(n2-.5)*1.5,0.,1.);
  }else{ // tall stems with spires of flowers
   float gx=p.x*5.2,ii=floor(gx),fx=(fract(gx)-.5)/5.2+.03*sin(p.y*3.+ii),ht=.75+.70*h1(ii*3.7+seed)-.35*abs(p.x);ht=mix(1.05-.35*abs(p.x),ht,fade(5.));
   d=max(abs(p.x)-.62,min(max(abs(fx)-.013,p.y-ht+.2),max(abs(fx)-.050*sst(ht+.02,ht-.45,p.y),max(ht-.55-p.y,p.y-ht))));light=.6+.5*(n2-.5);
   d=mix(max(abs(p.x)-.50,p.y-.85+.35*abs(p.x)),d,fade(9.)); // far out of focus the single stems are gone and one soft patch is left
   lay(ell(p,vec2(0,.20),vec2(.66,.26))+(n2-.5)*.2,mix(dark,mid,clamp(n3*1.3-.1,0.,1.)));spots=sst(ht-.62,ht-.50,p.y)*.9+(n3-.5)*.2;}
  float fl=m.y<.02?0.:sst(.90-.52*m.y,1.02-.50*m.y+bl,spots);fl=mix(kd<4.5?.65*m.y*step(.02,m.y):.8*sst(-.1,.9,p.y),fl,fade(8.));
  {float a0=al;vec3 p0=pre;lay(d,mix(mix(dark,mid,light),flower*(.52+.62*light),fl));if(kd>4.5){float t_=mix(.5,1.,fade(9.));al=mix(a0,al,t_);pre=mix(p0,pre,t_);}}
  float hl=hole*sst(.56,.68,n2)*sst(-.38,-.02,d);al*=1.-.75*hl;pre*=1.-.75*hl;
  if(soft>0.){float rim=mix(sst(1.,.72,uv.y)*sst(1.,.80,abs(uv.x)),1.,fade(6.));al*=rim;pre*=rim;}
  if(al<.004)discard;
  if(k.x>4.5){shadow(al*.85);return;}
  float lt=max(sunny,.0);vec3 c=pre*(SUNC*1.12*lt*(.25+light)+AIR*1.05*amb);c=mix(hazeC()*al,c,fog);o=vec4(c,al)*b.a*sst(2.,3.4,z)*inFront();return;}

 // ---- People, painted loosely: each one is a few brush shapes, never the same twice ----
 // m = kind, width, height, lean;  b = main cloth, e2 = second cloth, accent picked from the seed
 B1=max(bl,.012);
 float kind=floor(m.x+.5),go=e2.a,st=sin(k.y)*go,up=k.z;
 p.y/=m.z;p.x-=m.w*p.y*(.6+.4*p.y);
 p.x+=(ns(vec3(p.y*4.5,seed,T*.35))-.5)*.075+(ns(vec3(p.y*15.,p.x*5.,seed))-.5)*.035; // the hand of the brush
 p.x/=m.y;vec2 q=p-vec2(st*.014,abs(cos(k.y))*.024*go);
 float str=.62+.72*ns(vec3(p.x*15.,p.y*2.3,seed))+.22*(ns(vec3(p.x*42.,p.y*5.,seed))-.5);
 vec3 c1=b.rgb*str,c2=e2.rgb*str;float hs=h1(seed);
 vec3 ac=(hs<.22?vec3(.60,.16,.26):hs<.42?vec3(.12,.42,.52):hs<.62?vec3(.66,.72,.80):hs<.80?vec3(.34,.26,.62):vec3(.10,.22,.70))*(.8+.4*str);
 float hq=h1(seed+3.1);vec3 hair=hq<.62?vec3(.018,.018,.028):hq<.78?vec3(.10,.065,.055):hq<.9?vec3(.34,.35,.40):vec3(.20,.10,.22);
 vec3 skin=mix(vec3(.46,.315,.275),vec3(.22,.14,.12),h1(seed+7.)*h1(seed+7.));
 vec2 F1=vec2(-.085,.05+max(0.,st)*.14),F2=vec2(.085,.05+max(0.,-st)*.14),H=vec2(0,1.60);float hr=.098;
 bool longH=h1(seed+11.)>.52,hat=false;
 float hem=st*.03;
 #define LEGS(r0,r1,sp,hp) min(cap(q,vec2(-(sp)*.7,hp),vec2(-(sp),F1.y),r0,r1),cap(q,vec2((sp)*.7,hp),vec2((sp),F2.y),r0,r1))
 #define ARMS(sh,r0,r1,ox,hy) min(cap(q,vec2(-(sh),1.33),vec2(-(ox)-.02*st,hy),r0,r1),cap(q,vec2((sh),1.33),vec2((ox)-.02*st,hy),r0,r1))
 if(kind==0.){ // a long coat, collar up
  lay(LEGS(.055,.042,.075,.6),c2);
  lay(sm(cap(q,vec2(0,1.32),vec2(hem,.50),.145,.235),cap(q,vec2(-.12,1.35),vec2(.12,1.35),.075,.075),.06),c1);
  lay(ARMS(.18,.062,.045,.235,.84),c1*.8);lay(cap(q,vec2(-.07,1.43),vec2(.07,1.43),.05,.05),ac);
 }else if(kind==1.){ // a round puffer jacket, thin legs, a wool hat
  float quilt=mix(.5,sst(.0,.5,abs(fract(q.y*7.)-.5)),fade(9.));
  lay(LEGS(.062,.050,.095,.85),c2);
  lay(ell(q,vec2(0,1.12),vec2(.285,.31)),c1*(.72+.5*quilt));
  lay(ARMS(.24,.095,.075,.315,.93),c1*(.65+.5*quilt));
  lay(min(ell(q,vec2(0,1.665),vec2(.112,.082)),length(q-vec2(0,1.775))-.042),ac);hat=true;
 }else if(kind==2.){ // a full skirt that swings
  lay(LEGS(.036,.028,.055,.6),skin*.8);
  lay(cap(q,vec2(0,1.04),vec2(hem*2.2,.56),.085,.330+.03*sin(q.x*26.+k.y)),c1);
  lay(cap(q,vec2(0,1.33),vec2(0,1.08),.120,.088),c2);lay(ARMS(.13,.038,.028,.215,.93),mix(c2,skin,.5));longH=true;
 }else if(kind==3.){ // a robe with wide sleeves, almost a brush stroke
  lay(cap(q,vec2(0,1.34),vec2(hem*2.5,.14),.115,.300+.02*sin(q.x*30.)),c1);
  lay(min(cap(q,vec2(-.13,1.33),vec2(-.33-.02*st,.86),.055,.135),cap(q,vec2(.13,1.33),vec2(.33-.02*st,.86),.055,.135)),mix(c1,c2,.55));
  lay(cap(q,vec2(-.115,1.06),vec2(.115,1.06),.036,.036),ac);
  lay(cap(q,vec2(.03,1.05),vec2(.09+.05*sin(T*.9+seed),.38),.016,.026),ac*.9);
  lay(length(q-vec2(0,1.755))-.048,hair);
 }else if(kind==4.){ // a big hoodie, wide trousers, headphones; walks with a bounce
  q.y+=abs(st)*.03;
  lay(LEGS(.115,.128,.135,.92),c2);lay(min(ell(q,vec2(-.15,F1.y),vec2(.10,.05)),ell(q,vec2(.15,F2.y),vec2(.10,.05))),vec3(.62,.66,.74));
  lay(sm(cap(q,vec2(0,1.27),vec2(0,.93),.205,.245),cap(q,vec2(-.15,1.33),vec2(.15,1.33),.08,.08),.05),c1);
  lay(ARMS(.24,.090,.072,.325,.84),c1*.82);
  lay(ell(q,vec2(0,1.565),vec2(.142,.155)),c1*.9);
  lay(min(ell(q,vec2(-.128,1.60),vec2(.030,.052)),ell(q,vec2(.128,1.60),vec2(.030,.052))),ac);
 }else if(kind==5.){ // a cape and a wide hat
  lay(LEGS(.050,.038,.070,.55),c2);
  lay(cap(q,vec2(0,1.34),vec2(hem*2.,.60),.120,.345),c1);lay(cap(q,vec2(0,1.36),vec2(hem*1.4,.80),.030,.060),c1*.45);
  lay(cap(q,vec2(0,1.655),vec2(0,1.735),.098,.082),c2*.9);lay(brim(q,vec2(0,1.650),vec2(.260,.034)),c2);hat=true;
 }else if(kind==6.){ // someone carrying an armful of flowers
  lay(LEGS(.060,.048,.080,.88),c2);lay(sm(cap(q,vec2(0,1.31),vec2(0,.93),.150,.175),cap(q,vec2(-.12,1.34),vec2(.12,1.34),.07,.07),.05),c1);
  // loose blossoms, pink with white over them; their edges melt together as the figure goes out of focus
  vec2 fc=vec2(.13,1.23);float pk=heads(q*15.,seed),wh=heads(q*13.+4.7,seed+5.),sf=.12+B1/sz*14.,far_=sst(.3,1.6,sf);
  vec3 po=mix(vec3(.13,.33,.18),vec3(.80,.27,.42)*(1.+(.55-min(pk,1.))*.35/(1.+sf)),mix(sst(.62+sf,.62-sf,pk),.60,far_));
  po=mix(po,vec3(.92,.90,.94)*(1.+(.40-min(wh,1.))*.25/(1.+sf)),mix(sst(.36+sf,.36-sf,wh),.28,far_));
  lay(cap(q,fc-vec2(.03,.34),fc,.035,.10),vec3(.14,.34,.22)*str);
  lay(ell(q,fc+vec2(.02,.12),vec2(.215,.185))+(min(pk,1.3)-.7)*.035,po);
  lay(ARMS(.17,.055,.044,.10,1.02),c1*.85);
 }else if(kind==7.){ // a child with a balloon
  H=vec2(0,1.44);hr=.185;
  lay(LEGS(.085,.080,.110,.6),c2);lay(cap(q,vec2(0,1.12),vec2(0,.66),.170,.270),c1);lay(ARMS(.17,.068,.060,.30,.82),c1*.85);
  lay(cap(q,vec2(.30,.84),vec2(.44+.04*sin(T*.8+seed),1.86),.007,.007),vec3(.4,.45,.55));
  vec2 bc=vec2(.44+.05*sin(T*.8+seed),2.08);lay(ell(q,bc,vec2(.215,.25)),ac*(.8+.9*exp(-dot(q-bc-vec2(-.07,.09),q-bc-vec2(-.07,.09))*70.)));
 }else if(kind==8.){ // a child riding on a parent's shoulders
  lay(LEGS(.078,.060,.095,.86),c2);lay(cap(q,vec2(0,1.32),vec2(0,.92),.175,.185),c1);
  lay(cap(q,vec2(0,1.80),vec2(0,2.00),.120,.095),ac);
  lay(min(cap(q,vec2(-.08,1.76),vec2(-.125,1.42),.050,.040),cap(q,vec2(.08,1.76),vec2(.125,1.42),.050,.040)),c2*1.2);
  lay(min(cap(q,vec2(-.20,1.32),vec2(-.150,1.46),.062,.045),cap(q,vec2(.20,1.32),vec2(.150,1.46),.062,.045)),c1*.8);
  lay(length(q-vec2(0,2.185))-.098,hair);if(b.a>0.)lay(ell(q,vec2(0,2.165),vec2(.070,.074)),skin);
 }else if(kind==9.){ // an old person with a stick, in no hurry
  H=vec2(.10,1.44);lay(LEGS(.066,.055,.080,.7),c2);
  lay(sm(cap(q,vec2(.05,1.20),vec2(0,.72),.185,.195),length(q-vec2(-.02,1.18))-.20,.08),c1);
  lay(cap(q,vec2(.18,1.20),vec2(.29,.90),.058,.045),c1*.8);lay(cap(q,vec2(.31,.93),vec2(.36+.03*st,.03),.014,.012),vec3(.16,.13,.13));
  lay(brim(q,vec2(.10,1.525),vec2(.125,.050)),ac*.8);hat=true;hair=vec3(.42,.44,.50);longH=false;
 }else if(kind==10.){ // very thin and tall, a long scarf in the air
  lay(LEGS(.046,.034,.055,.9),c2);lay(cap(q,vec2(0,1.34),vec2(0,.80),.105,.120),c1);lay(ARMS(.12,.042,.032,.165,.86),c1*.8);
  vec2 s1=vec2(.24,1.36+.05*sin(T*1.1+seed)),s2=vec2(.52,1.22+.10*sin(T*1.1+seed-1.));
  lay(min(cap(q,vec2(-.05,1.44),vec2(.07,1.43),.062,.060),min(cap(q,vec2(.06,1.42),s1,.052,.056),cap(q,s1,s2,.056,.040))),ac);
 }else{ // a musician with a case on the back
  lay(LEGS(.076,.064,.100,.88),c2);if(b.a>0.)lay(cap(q,vec2(-.17,1.66),vec2(.10,.85),.060,.150),ac*.45);
  lay(cap(q,vec2(0,1.31),vec2(0,.90),.170,.185),c1);lay(ARMS(.19,.060,.048,.255,.86),c1*.82);
  if(b.a<=0.){lay(sm(cap(q,vec2(-.17,1.80),vec2(-.03,1.25),.050,.075),ell(q,vec2(.05,.98),vec2(.175,.26)),.10),ac*.45);}
 }
 if(up>.02){float wv=.05*sin(T*6.)*up;lay(cap(q,vec2(.19,1.33),mix(vec2(.24,.9),vec2(.36+wv,1.80),up),.055,.042),c1*.9);lay(length(q-mix(vec2(.24,.88),vec2(.365+wv,1.86),up))-.046,skin);}
 // head
 if(kind!=4.)lay(cap(q,H-vec2(0,.05),H-vec2(0,.22),.050,.055),skin*.8);
 if(longH&&!hat&&kind!=3.&&kind!=7.){if(b.a>0.){vec2 l=vec2(abs(q.x)-hr*.92,q.y);lay(cap(l,vec2(0,H.y+.03),vec2(.012,H.y-.27),.040,.030),hair);}else lay(cap(q,H+vec2(0,.02),H-vec2(st*.015,.30),hr*1.12,hr*.95),hair);}
 if(kind!=4.||b.a>0.)lay(ell(q,H,vec2(hr,hr*1.14)),hat&&b.a>0.?skin:hair);
 if(b.a>0.)lay(ell(q,H-vec2(0,hr*.22),vec2(hr*.76,hr*.84)),skin);
 if(kind==1.)lay(ell(q,vec2(0,1.672),vec2(.112,.060)),ac);
 if(kind==5.)lay(brim(q,vec2(0,1.652),vec2(.260,.030)),c2);
 if(kind==9.)lay(brim(q,vec2(.10,1.530),vec2(.128,.046)),ac*.8);
 if(al<.004)discard;
 if(k.x>2.5){shadow(al*sunny);return;}
 float side=clamp(.52+w.x*1.9/m.y,0.,1.);
 vec3 c=pre*(SUNC*sunny*(.34+1.15*side*side)+(AIR*1.15+vec3(.20))*pow(amb,.85)*(.72+.18*p.y));
 float rim=sst(-.03-B1*.4,.0,edge)*sst(.14,.03,B1);
 c+=SUNC*rim*rim*(.05+.42*side*side)*sst(.4,1.4,p.y)*sunny*al;
 float melt=mix(.55,1.,sst(-.02,.30,p.y+(ns(vec3(p*vec2(9.,5.),seed))-.5)*.25));
 c=mix(hazeC()*al,c,fog);
 o=vec4(c,al)*melt*sst(1.,.80,abs(uv.x))*sst(1.,.86,uv.y)*sst(1.5,2.6,z)*sst(50.,42.,z)*inFront();
}`;
