// Shaders that every moment can use

// Noise and small helpers, placed in front of every shader
export const COMMON=`#version 300 es
precision highp float;precision highp int;
float sst(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h3(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;

// Film: glow around bright things, tone, grain, dark corners
export const FILM=`
uniform sampler2D S;uniform vec2 R;uniform float T,expo,day;out vec4 o;
vec3 blur(vec2 u,float l){vec2 e=exp2(l)/vec2(textureSize(S,0));vec3 c=textureLod(S,u,l).rgb*.25;
 c+=(textureLod(S,u+e*vec2(1,0),l).rgb+textureLod(S,u-e*vec2(1,0),l).rgb+textureLod(S,u+e*vec2(0,1),l).rgb+textureLod(S,u-e*vec2(0,1),l).rgb)*.125;
 c+=(textureLod(S,u+e,l).rgb+textureLod(S,u-e,l).rgb+textureLod(S,u+e*vec2(1,-1),l).rgb+textureLod(S,u-e*vec2(1,-1),l).rgb)*.0625;return c;}
void main(){
 vec2 u=gl_FragCoord.xy/R;vec3 c=texture(S,u).rgb;
 vec3 g=blur(u,2.)*.30+blur(u,3.)*.26+blur(u,4.)*.22+blur(u,5.)*.14+blur(u,6.)*.08;
 c=mix(c*.82+g*.30,c*.90+g*.12,day)*expo;c=pow(max(c,0.)*1.1,vec3(mix(1.16,1.34,day)));
 vec2 v=u-.5;c*=1.-dot(v,v)*.75;
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);
 float l=dot(c,vec3(.3,.6,.1));c=max(mix(vec3(l),c,mix(.94,1.05,day)),0.);
 c=pow(c,vec3(1./2.2));
 float n=fract(sin(dot(gl_FragCoord.xy+fract(T)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;
 c+=n*.035*(1.-l*.6)*min(1.,expo*2.);
 o=vec4(c,1);
}`;
