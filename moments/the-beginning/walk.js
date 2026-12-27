// The walk from the street through the open door on the left to the table: where the eyes are at every second.
// The film of the houses (room/*.mp4, made by tools/bake-room) and the people who are painted over it both follow this file.
// After a change here, the films must be made again.
//
// view: p = where the eyes are, M = right, up and forward, f = lens, tilt = how far the picture is moved up,
//       pan = how far it is moved sideways, zf and ap = focus and blur, lamp = how bright the lamp in the room is
const mixn=(a,b,k)=>a+(b-a)*k, deg=Math.PI/180;
const sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(x*(6*x-15)+10)};
const lin=(x,a,b)=>Math.max(0,Math.min(1,(x-a)/(b-a)));

const V=[-.64,.768]; // the way one looks at the table
export const SHEET=[-6.2-.12*V[0],.8663,6.65-.12*V[1]]; // the middle of the sheet of paper
export const SHEET_W=.216, SHEET_H=.2794;
const STAND=[SHEET[0]-.55*V[0],SHEET[2]-.55*V[1]], DOOR=[-4.40,4.61];
const WAY=[[0,0],[-.08,1.9],[-.62,3.25],[-1.75,4.08],[-3.1,4.42],[-4.45,4.75],STAND];
// brisk in the street, slower through the doorway, unhurried in the room; BEND: seconds to lean over the sheet
const HZ=240, STREETV=1.15, ROOMV=.50, BEND=5, TURN=78;

// a smooth line through the points of the way, and the distance walked along it
const pts=[];
{const n=WAY.length-1,g=i=>i<0?[0,-1.35]:WAY[Math.min(n,i)];
 for(let i=0;i<n;i++)for(let k=0;k<200;k++){
  const P=[-1,0,1,2].map(j=>g(i+j)),T=[0];for(let j=1;j<4;j++)T.push(T[j-1]+Math.sqrt(Math.hypot(P[j][0]-P[j-1][0],P[j][1]-P[j-1][1])||1e-3));
  const q=mixn(T[1],T[2],k/200),L=(a,b,ta,tb)=>[0,1].map(c=>((tb-q)*a[c]+(q-ta)*b[c])/(tb-ta));
  const A=L(P[0],P[1],T[0],T[1]),B=L(P[1],P[2],T[1],T[2]),C=L(P[2],P[3],T[2],T[3]);pts.push(L(L(A,B,T[0],T[2]),L(B,C,T[1],T[3]),T[1],T[2]))}
 pts.push(STAND)}
const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
const LEN=len[len.length-1], doorAt=len[pts.findIndex(p=>p[0]<=DOOR[0])];
function along(d){
  let a=0,b=len.length-1;while(b-a>1){const m=a+b>>1;if(len[m]<d)a=m;else b=m}
  const k=lin(d,len[a],len[b]);return[0,1].map(c=>mixn(pts[a][c],pts[b][c],k))}

// tall: for a window that is higher than wide
export function createWalk(tall){
  const F0=tall?1.12:1.45, F=tall?1.12:2.2, ABOVE=tall?SHEET_W/2*F/.42:SHEET_H/2*F/.9076;
  const lens=t=>mixn(F0,F,sm((t-1.3)/3.6)), wideLens=t=>mixn(1.45,2.2,sm((t-1.3)/3.6));
  function yawAt(d,x,z,t){
    const left=doorAt-d;let hx=0,hz=0;
    for(let k=0;k<=12;k++){const e=d-.60+k*.15,p=along(e),r=e<0?[0,.05]:along(e+.05).map((q,c)=>q-p[c]),g=1-Math.abs(k-6)/7;hx+=r[0]*g;hz+=r[1]*g}
    // look where the feet are going, but keep the neighbour's red door out of the picture; then the eyes drift to the table
    let a=-Math.atan2(hx,hz);const soft=(a,b,k)=>(a+b-Math.sqrt((a-b)**2+k*k))/2;
    if(left>0)a=mixn(a,soft(a,Math.atan2(5.2+x,3.27-z)-Math.atan(16/9/wideLens(t))-1*deg,5*deg),sm(t/2.2));
    a=mixn(a,soft(a,TURN*deg,10*deg),sm(t/2.2));
    return -mixn(a,-Math.atan2(SHEET[0]-x,SHEET[2]-z),sm(lin(left,1.0,-1.5)))*Math.min(1,t);
  }
  // worked out once in small steps of time and then smoothed, so that nothing starts, stops or turns suddenly
  const o=[];let d=0,t=0,bend=0;
  while(!bend||t<bend+BEND+.15){
    const left=doorAt-d,rest=LEN-d;if(!bend&&rest<.30)bend=t;
    const[x,z]=along(d);o.push({x,z,d,yaw:rest<.02?o[o.length-1].yaw:yawAt(d,x,z,t)});
    d=Math.min(LEN,d+mixn(ROOMV,STREETV,sm(lin(left,-.2,2.4)))*lin(t,-.15,1.1)*Math.min(1,(rest/.7)**.6)/HZ);t+=1/HZ}
  const smooth=(key,sec)=>{let a=o.map(p=>p[key]);const n=Math.round(sec*HZ/2),N=a.length;
    for(let r=0;r<3;r++){const c=[0];for(let i=0;i<N;i++)c.push(c[i]+a[i]);a=a.map((_,i)=>{const m=Math.min(n,i,N-1-i);return(c[i+m+1]-c[i-m])/(2*m+1)})}
    for(let i=0;i<N;i++)o[i][key]=a[i]};
  smooth('x',.35);smooth('z',.35);smooth('d',.35);smooth('yaw',.9);
  // on a narrow window the picture itself moves to the side, so that the door stays in sight
  const doorX=(x,z,yaw,f)=>{const h=[Math.sin(yaw),Math.cos(yaw)],dx=DOOR[0]-x,dz=DOOR[1]-z,far=dx*h[0]+dz*h[1];return(dx*h[1]-dz*h[0])*f/Math.max(far,.3)};
  for(let i=0;i<o.length;i++){const q=o[i];q.pan=doorX(q.x,q.z,q.yaw,F0)*sm(lin(doorAt-q.d,.5,2.6))}
  smooth('pan',.6);
  const seconds=o.length/HZ;
  function at(t){
    const q=Math.max(0,Math.min(o.length-1.001,t*HZ)),i=q|0,g=k=>mixn(o[i][k],o[i+1][k],q-i);
    let x=g('x'),z=g('z'),yaw=g('yaw');const left=doorAt-g('d'),b=sm((t-bend)/BEND),floor=.10*sm(lin(left,1.3,-.5));
    yaw=mixn(yaw,Math.atan2(V[0],V[1]),sm((t-bend+1)/2.5));
    x=mixn(x,SHEET[0],b);z=mixn(z,SHEET[2],b);const y=mixn(1.62+floor,SHEET[1]+ABOVE,b);
    const h=[Math.sin(yaw),Math.cos(yaw)],dist=Math.max(0,(SHEET[0]-x)*h[0]+(SHEET[2]-z)*h[1]);
    const p=Math.atan2(y-SHEET[1],dist)*sm(lin(left,.1,-1.75)),C=Math.cos(p),S=Math.sin(p),D=Math.hypot(dist,y-SHEET[1]);
    return{p:[x,y,z],M:[h[1],0,-h[0], h[0]*S,C,h[1]*S, h[0]*C,-S,h[1]*C],f:lens(t),tilt:.16*(1-sm(lin(left,1.8,-1.2))),pan:tall?g('pan'):0,
      // the door across the picture of a wide window; a narrower one follows it as far as it has to
      door:g('pan')*1.45/F0*sm(1-lin(t,3,7)),zf:mixn(7.5,D,sm((t-2.5)/3.5)),ap:mixn(.5,.5*Math.min(1,(D/9)**1.1)+.004,sm((t-.5)/4)),lamp:Math.min(1,t),left,yaw};
  }
  return{at,seconds};
}
