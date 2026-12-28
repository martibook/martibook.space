// The room behind the open door is not worked out live: that would be too much for many machines. It comes as a film of the
// houses alone, made by tools/bake-room, in the same light and with the same lens as the street. People and plants are painted
// over it as always. Each picture of the film holds three: on top what is seen, below it on the left how near it is, and on the
// right how much sun falls there.

// how to read the film. v = place in the picture, from the middle, 1 = half its height
export const FILM_AT=`
uniform sampler2D F;uniform vec4 film; // film: width of the picture for a height of 1, sideways shift, size, parallax
vec2 inFilm(vec2 u){vec2 v=u/film.z+vec2(film.y,0.);return vec2(clamp(v.x/film.x*.5+.5,.001,.999),clamp(.5-v.y*.5,.002,.998));}
float near2(vec2 p){float d=texture(F,vec2(p.x*.5,(2.+p.y)/3.)).r;return d*d*3.2;} // 1 / distance
vec2 look(vec2 u){vec2 p=inFilm(u);if(film.w!=0.)for(int i=0;i<3;i++)p.x=clamp(inFilm(u).x+film.w*near2(p)/film.x*.5,.001,.999);return p;}
float depthAt(vec2 u){return near2(look(u));}
float sunAtFilm(vec2 u){vec2 p=look(u);return texture(F,vec2(.5+p.x*.5,(2.+p.y)/3.)).r;}
`;
// What the street shows of the room through its open door is a picture of the very same room (room/door.jpg, in the layout of the
// film). DOORWAY: the middle of the picture, across and up, and its height, as slopes seen from where one stands in the street
export const DOORWAY=[-.845,-.095,.57];
export const DOOR=`
uniform sampler2D DP;uniform bool pictured;
void seen(vec3 p,inout vec3 a,inout vec3 s,inout float z){
 vec2 v=(vec2(p.x,p.y-EYE)/p.z-vec2(${DOORWAY[0].toFixed(4)},${DOORWAY[1].toFixed(4)}))/${DOORWAY[2].toFixed(4)};v=clamp(vec2(v.x/.8+.5,.5-v.y),.002,.998);
 float d=texture(DP,vec2(v.x*.5,(2.+v.y)/3.)).r;a=pow(texture(DP,vec2(v.x,v.y*2./3.)).rgb,vec3(2.2))*3.;s=vec3(0);z=1./max(d*d*3.2,1e-3);}
`;
export const SHOW=`
uniform vec2 R;uniform float mixed;out vec4 o;`+FILM_AT+`
void main(){vec2 p=look((gl_FragCoord.xy*2.-R)/R.y);o=vec4(pow(texture(F,vec2(p.x,p.y*2./3.)).rgb,vec3(2.2))*3.,mixed);}`;

// The lamp in the room answers when someone comes near the door: more light in there, and a little of it on the doorway
export const GLOW=`
uniform vec2 R;uniform float glow,fov,pan,sway;out vec4 o;
#ifdef WALK
`+FILM_AT+`
#else
uniform sampler2D PA,PS;uniform float wide;
float depthAt(vec2 u){vec2 k=vec2(R.y/R.x,1.)/wide,q=u;float w=0.;for(int i=0;i<3;i++){vec2 p=q*k*.5+.5;w=texture(PA,p).a/max(texture(PS,p).a,1e-3);q=u+vec2(sway*fov*w,0.);}return w;}
#endif
float lit(vec2 u){float z=1./max(depthAt(u),1e-3);vec3 p=vec3((u.x+pan)*z/fov+sway,1.62+(u.y-.16)*z/fov,z);
 if(p.x>-4.5||p.z<3.7||p.z>7.7||p.y>2.45||p.y<.05)return 0.;vec3 l=p-vec3(-6.2,1.8,6.65);return .30+.9/(1.+1.3*dot(l,l));}
void main(){
 vec2 u=(gl_FragCoord.xy*2.-R)/R.y;float s=0.;
 for(int i=0;i<9;i++){float a=float(i)*2.4;s+=lit(u+vec2(cos(a),sin(a))*.0035*sqrt(float(i)));}
 vec2 c=vec2((-4.35-sway)*fov/4.61-pan,(1.25-1.62)*fov/4.61+.16),d=(u-c)/vec2(.30,.42);
 o=vec4(vec3(1.05,.90,.84)*glow*(s/9.*.50+.08*exp(-dot(d,d)*2.2)),0.);}`;
