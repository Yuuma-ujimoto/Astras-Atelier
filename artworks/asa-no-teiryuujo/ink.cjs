'use strict';
const fs=require('node:fs'),z=require('node:zlib'),B=require('../../atelier/expressiveness/brush.js');
process.chdir(__dirname);
const d=B.create('朝の停留所',1440,940);
d.paper={color:'#faf6ed',tooth:.23,seed:2003};
d.layers=[];
let at,serial=0;
const sessions=[];
function layer(id,name,pos=d.layers.length,role='paint'){at=id;d.layers.splice(pos,0,{id,name,role,visible:true,opacity:1})}
function pen(c,w,paths,config={}){
  for(let line of paths.trim().split(/\s*[;\n]\s*/)){
    if(!line)continue;
    const st=line.trim().split(/ +/).map(tok=>{let [x,y,p,cl,a]=tok.split(',');return {at:[+x,+y],p:+(p||1),...(cl?{color:'#'+cl}:{}),...(a?{a:+a}:{})}});
    const {smooth=.92,medium='ink',opacity=1,taperIn=3,taperOut=6,...rest}=config;
    const weight=Math.max(1,9.66/w);if(weight>1) for(const pt of st)pt.p/=weight; d.strokes.push({id:'s'+(++serial),layer:at,style:{medium,color:'#'+c,size:w*weight,opacity,taperIn,taperOut,mix:0,...rest},keys:B.sculpt(st,smooth)})
  }
}
const ink='352938',rust='84412f',brown='643735',leaf='77462b',blue='2f424b',sea='286673';
const i=(w,p,c=ink,a=1)=>pen(c,w,p,{opacity:a});
const k=(w,p,c=ink,a=.8)=>pen(c,w,p,{medium:'pencil',shape:'round',opacity:a,taperIn:2,taperOut:5});
const f=(c,w,p,a=1,taperIn=0,taperOut=0)=>pen(c,w,p,{medium:'flat',shape:'round',opacity:a,taperIn,taperOut});
const wash=(c,w,p,a=.8,ti=9,to=21)=>pen(c,w,p,{medium:'watercolor',opacity:a,taperIn:ti,taperOut:to,mix:.13});
const dry=(c,w,p,a=.68)=>pen(c,w,p,{medium:'dry',follow:true,opacity:a,taperIn:5,taperOut:13,aspect:.64});
function png(file,p){
 const long=n=>{let a=Buffer.alloc(4);a.writeUInt32BE(n);return a};
 const chunk=(k,b)=>{const x=Buffer.concat([Buffer.from(k),b]);return Buffer.concat([long(b.length),x,long(z.crc32(x))])};
 const {width:w,height:h,data}=p, raw=Buffer.alloc((w*4+1)*h);
 for(let y=0;y<h;y++)raw.set(data.subarray(4*w*y,4*w*(y+1)),(4*w+1)*y+1);
 fs.writeFileSync(file,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([long(w),long(h),Buffer.from([8,6,0,0,0])])),chunk('IDAT',z.deflateSync(raw,{level:7})),chunk('IEND',Buffer.alloc(0))]));
}
function save(doc,name){B.validate(doc);fs.writeFileSync(name+'.json',JSON.stringify(doc)+'\n');png(name+'.png',B.raster(doc))}
function phase(name,label){B.validate(d);sessions.push({label,document:structuredClone(d)});console.log(label,serial);if(process.argv[2]===name){save(d,'studies/'+name);process.exit()}}
const VP=[800,358],F=754,EYE=1.64,zmin=.8;
const opaque=[], paths=[], checks=[];
const project=([x,y,z])=>[VP[0]+F*x/z,VP[1]+F*(EYE-y)/z];
const V=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,e,i)=>s+e*b[i],0);
const cross3=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const cross2=([x,y],[u,v])=>x*v-y*u;
const mul=(p,q,t)=>p.map((n,i)=>n+(q[i]-n)*t);
function clip(poly, coord, limit, keepSign=1){
 if(!poly.length) return [];
 const result=[];
 for(let i=0;i<poly.length;i++){
  let a=poly[i],b=poly[(i+1)%poly.length],g=(a[coord]-limit)*keepSign,h=(b[coord]-limit)*keepSign;
  if(g>=0)result.push(a);if((g<0&&h>0)||(g>0&&h<0))result.push(mul(a,b,g/(g-h)));
 }
 return result;
}
function surface(pts){
 pts=clip(pts,2,zmin);if(pts.length<3)return;
 const norm=cross3(V(pts[1],pts[0]),V(pts[2],pts[0])),offset=dot(norm,V(pts[0],[0,EYE,0])),p=pts.map(project);
 if(Math.abs(offset)<1e-7)return;
 opaque.push({norm,offset,p,min:[Math.min(...p.map(a=>a[0])),Math.min(...p.map(a=>a[1]))],max:[Math.max(...p.map(a=>a[0])),Math.max(...p.map(a=>a[1]))]});
}
const archInk='293540',architect='354653',muted='596975';
function draw3(label,w,pts,color=archInk,kind=0){paths.push({label,w,pts,color,kind})}
function fixed(p,color='4e6170',w=1,dm={}){pen(color,w,p.map((z,i)=>[z[0].toFixed(3),z[1].toFixed(3),z[2]??1].join(',')).join(' '),{taperIn:0,taperOut:0,...dm})}
function line2(p,q){
 let [lo,hi]=[0,1];
 for(const [i,lim] of [[0,d.width-5],[1,d.height-5]]){
  const u=q[i]-p[i]; if(Math.abs(u)<1e-10){if(p[i]<5||p[i]>lim)return} else {
    const a=(5-p[i])/u,b=(lim-p[i])/u;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  }
 }
 if(hi<=lo)return;return [lo,hi];
}
function inside(p,poly){
 let test=false;for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length];
  if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])test=!test;
 }
 return test;
}
function piece(a,b,s){
 if(a[2]<zmin&&b[2]<zmin)return;
 if(a[2]<zmin)a=mul(a,b,(zmin-a[2])/(b[2]-a[2]));
 if(b[2]<zmin)b=mul(a,b,(zmin-a[2])/(b[2]-a[2]));
 const p=project(a),q=project(b),pl=line2(p,q);if(!pl)return;
 const [lo,hi]=pl,pts=[lo,hi],v=V(q,p),r=1/a[2],t=1/b[2],cand=[];
 const Mn=mul(p,q,lo),Mx=mul(p,q,hi);
 for(const o of opaque){
  if([0,1].some(i=>o.min[i]>Math.max(Mn[i],Mx[i])||o.max[i]<Math.min(Mn[i],Mx[i])))continue;
  cand.push(o); for(let i=0;i<o.p.length;i++){
   const k=o.p[i],n=o.p[(i+1)%o.p.length],u=V(n,k),w=V(k,p),z=cross2(v,u);if(Math.abs(z)<1e-7)continue;
   const alpha=cross2(w,u)/z,beta=cross2(w,v)/z;
   if(alpha>lo+1e-7&&alpha<hi-1e-7&&beta>=0&&beta<=1)pts.push(alpha);
  }
 }
 pts.sort((a,b)=>a-b);
 let start=null,end=null;
 const emit=()=>{
  if(start===null||end===null||end-start<.000001)return;
  const A=mul(p,q,start),B=mul(p,q,end);if(Math.hypot(...V(A,B))<.37)return;
  const mid=(start+end)/2, depth=1/(r+(t-r)*mid),w=Math.max(depth>18?1.08:1.18,s.w*(depth>31?.51:depth>16?.77:depth>8?.89:1));
  fixed([[...A,.83],[...mul(A,B,.43),1],[...B,.96]],s.color,w,{smooth:0,taperIn:0,taperOut:0});
 };
 for(let k=1;k<pts.length;k++){
  const l=pts[k-1],h=pts[k];if(h-l<1e-7)continue;
  const mid=(l+h)/2,[x,y]=mul(p,q,mid),Linv=r+(t-r)*mid,R=[(x-VP[0])/F,(VP[1]-y)/F,1];
  const occluded=cand.some(o=>{
    if(x<o.min[0]||x>o.max[0]||y<o.min[1]||y>o.max[1])return false;
    const depth=o.offset/dot(o.norm,R);
    return depth>zmin&&depth<1/Linv-.015&&inside([x,y],o.p);
  });
  if(occluded){emit();start=end=null;}else{if(start===null)start=l;end=h;}
 }emit();
}
function box(a,b,label='',w=2,col=archInk){
 const [x,y,z]=a,[u,v,t]=b;
 const P=[[x,y,z],[u,y,z],[u,v,z],[x,v,z],[x,y,t],[u,y,t],[u,v,t],[x,v,t]];
 const faces=[[0,1,2,3],[4,5,6,7],[0,3,7,4],[1,2,6,5],[0,1,5,4],[3,2,6,7]];
 for(const f of faces)surface(f.map(i=>P[i]));
 for(const [i,j] of [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]])draw3(label,w,[P[i],P[j]],col);
}
function seg(a,b,label='',w=1,c=architect){draw3(label,w,[a,b],c)}
function poly3(l,pts,w=2,c=architect,mask=false){if(mask)surface(pts);draw3(l,w,[...pts,pts[0]],c)}
function Lx(l,c,w,x,u,y,z){seg([x,y,z],[u,y,z],l,w,c)}
function Lz(l,c,w,x,y,z,t){seg([x,y,z],[x,y,t],l,w,c)}
function Ly(l,c,w,x,y,v,z){seg([x,y,z],[x,v,z],l,w,c)}
// Track bed. The rails, sleepers, tile joints and roofs use identical camera coordinates.
for(const x of [-.76,.76]) for(const [dx,y,w] of [[-.04,.095,3.1],[.04,.095,2.2],[-.04,.026,1.5],[.04,.026,1.2]])
 Lz('rail',archInk,w,x+dx,y,1.07,82);
for(let j=0;j<52;j++){
 const z=1.33+j*.63;
 for(const dz of [0,.23]) Lx('sleepers',muted,j<7?1.6:1.05,-1.16,1.16,.019,z+dz);
 for(const x of [-1.16,1.16]) Lz('sleepers',architect,1.2,x,.019,z,z+.23);
 if(j<22)for(const x of [-.94,-.62,.62,.94]){
  Lx('rail bolts',architect,1.15,x-.044,x+.034,.048,z+.12);
  Lz('rail bolts',muted,1.01,x,.053,z+.066,z+.172);
 }
}
box([-8.9,-.05,1.1],[-1.52,.255,42],'platform',2.48);
box([1.52,-.05,1.1],[9.4,.255,42],'platform',2.48);
for(const side of [-1,1]){
 for(let x=1.72;x<9.1;x+=.63){Lz('pavement',muted,1.05,side*x,.258,1.5,42);}
 for(let z=1.7;z<39;z+=.84){Lx('pavement',muted,1.03,side*1.54,side*8.89,.259,z);}
 for(const x of [1.57,1.66])Lz('platform edge',architect,1.22,side*x,.260,1.2,42);
}
for(const side of [-1,1])for(let j=0;j<45;j++){
 const z=1.61+j*.89,x=side*1.515;
 seg([x,.226,z],[x,.021,z],'platform masonry',1.24,architect);
}
for(const [s,x] of [[1,1.514],[-1,-1.514]])for(const h of [.108,.156])Lz('platform coping',architect,1.39,x,h,1.15,42);
// Timber shelter. Cross members have the same slope because all are actual x-directed spans.
box([-8.7,3.48,2.65],[-1.75,3.66,31.4],'canopy fascia',2.66);
for(const x of [-7.8,-2.34])for(const z of [3.66,7.53,11.4,15.27,19.14,23.01,26.88,30.75]){
 box([x-.11,.258,z-.11],[x+.11,3.51,z+.11],'post shaft',2.69);
 box([x-.151,.258,z-.154],[x+.151,.47,z+.154],'post foot',2.14);
 box([x-.151,3.08,z-.151],[x+.151,3.48,z+.151],'post cap',2.22);
}
for(const x of [-8.1,-6.6,-5.1,-3.6,-2.05]){
 Lz('soffit seam',architect,1.34,x,3.473,2.69,31.4);Lz('soffit seam',muted,.84,x-.04,3.473,2.69,31.4);
}
for(let z=3.66;z<31;z+=3.87){
 box([-8.34,3.32,z-.085],[-1.76,3.48,z+.085],'crossbeam',2.12);
 const gusset=x=>[[x,2.85,z+.042],[x,3.33,z+.042],[x-.58,3.33,z+.042]];
 poly3('timber knee',gusset(-2.38),1.48,architect,true);
 for(const x of [-7.68,-2.45])for(const q of [2.99,3.16])Lx('timber connection',muted,1.05,x-.022,x+.025,q,z-.117);
}
for(const y of [3.53,3.58,3.62])Lz('fascia groove',muted,1.23,-1.747,y,2.67,31.35);
// Bench viewed along the platform, with a separate back and slatted seat.
const bench=(-4.1);
box([bench-.24,.727,4.64],[bench+.32,.787,7.42],'bench seat',2.14);
for(const h of [.97,1.105,1.24])box([bench-.25,h,4.64],[bench-.19,h+.077,7.42],'bench back',1.78);
for(const z of [4.82,7.23]){
 box([bench-.226,.258,z-.05],[bench-.155,1.33,z+.05],'bench rear leg',1.61);
 box([bench+.195,.258,z-.05],[bench+.27,.729,z+.05],'bench front leg',1.61);
 Lx('bench brace',architect,1.46,bench-.20,bench+.24,.423,z);
}
for(const x of [bench-.117,bench+.06,bench+.205])Lz('bench plane',muted,1.18,x,.789,4.65,7.41);
box([-3.74,2.62,8.714],[-2.66,3.05,8.80],'hanging placard',2.4);
for(const x of [-3.62,-2.78])Ly('placard hanger',architect,1.6,x,3.05,3.47,8.74);
const Psign=(x,y)=>[-3.49+x*.65,2.75+y*.178,8.709];
for(const [a,b] of [[0,.12],[.16,.28],[.32,.44],[.48,.6],[.64,.76],[.80,.92]]){
 draw3('station label',1.25,[[a,.5],[b,.5],[b,1],[a+0.036,1],[a,.83],[a,.5],[a,.04],[b,.04]].map(p=>Psign(...p)),muted);
}
// Masonry depot on the right side, ridge and eaves rotate in the transverse plane only.
const SX=3.85, RX=9.1,Z0=4.91,Z1=29.7, E=3.32,R=4.87,RXmid=6.48;
box([SX,.257,Z0],[RX,E,Z1],'depot mass',2.35);
const wall=(z,y)=>[SX-.009,y,z],corner=(x,y)=>[x,y,Z0-.009];
const roofL=[[SX-.30,E,Z0-.25],[RXmid,R,Z0-.25],[RXmid,R,Z1+.28],[SX-.30,E,Z1+.28]];
const roofR=[[RXmid,R,Z0-.25],[RX+.32,E,Z0-.25],[RX+.32,E,Z1+.28],[RXmid,R,Z1+.28]];
poly3('left roof',roofL,2.66,archInk,true);poly3('right roof',roofR,2.66,archInk,true);
poly3('gable',[[SX,E,Z0],[RX,E,Z0],[RXmid,R-.018,Z0]],2.28,archInk,true);
for(const h of [.48,.58,3.12,3.24]) Lz('depot trim',architect,1.29,SX-.01,h,Z0-.001,Z1);
for(let j=1;j<15;j++){
 const t=j/15, x=(SX-.30)*(1-t)+RXmid*t,y=E*(1-t)+R*t+.006;
 Lz('roof standing seam',muted,j%3===0?1.22:.98,x,y,Z0-.24,Z1+.28);
}
for(let j=1;j<=35;j++){
 const z=Z0-.24+j*.69;
 if(z>Z1+.24)break;
 const x=SX-.3+((j%2)*.11);
 seg([x,E+.012,z],[RXmid,R+.008,z],'roof tile course',.97,muted);
}
const openings=[];
for(const [z,type] of [[6.67,0],[9.83,1],[13.21,0],[16.45,0],[19.68,1],[23.14,0],[26.44,0]])openings.push({z,type,half:type?.50:.65,lo:type?.27:1.0,hi:type?2.73:2.59});
for(let h=.41;h<3.23;h+=.259){
 let mark=Z0+.02;
 for(const o of openings)if(h>o.lo-.03&&h<o.hi+.12){
  Lz('brick courses',muted,.85,SX-.010,h,mark,o.z-o.half-.081);
  mark=o.z+o.half+.081;
 }
 Lz('brick courses',muted,.85,SX-.010,h,mark,Z1);
}
for(let k=0;k<11;k++)for(let j=0;j<53;j++){
 const z=Z0+.37+j*.48+(k%2)*.24,h=.41+k*.259;
 if(z>Z1-.05||openings.some(o=>h+.25>=o.lo&&h<o.hi+.12&&Math.abs(z-o.z)<o.half+.08))continue;
 Ly('brick headers',muted,.83,SX-.012,h,h+.25,z);
}
for(const o of openings){
 const {z,type,half,lo,hi}=o;
 const a=z-half,b=z+half;
 const curve=(pad,levels)=>{
  let l=[wall(a+pad,lo+pad),wall(b-pad,lo+pad),wall(b-pad,hi-.26)];
  for(let j=0;j<=10;j++){
   const u=j/10, ph=u*Math.PI;
   l.push(wall(z+(half-pad)*Math.cos(ph),hi-.255+(.255-pad)*Math.sin(ph)));
  }l.push(wall(a+pad,lo+pad));return l;
 };
 draw3('arch outer moulding',1.92,curve(-.068),architect);
 draw3('arch recess',1.57,curve(.02),architect);
 draw3('arched glazing',1.29,curve(.089),muted);
 for(let j=1;j<=9;j++){
  const u=j*Math.PI/10,co=Math.cos(u),si=Math.sin(u);
  seg(wall(z+half*co,hi-.255+.255*si),wall(z+(half+.068)*co,hi-.255+(.255+.068)*si),'arch masonry',1,muted);
 }
 for(const y of type?[lo+.39,lo+1.01,lo+1.51]:[lo+.54,lo+1.069])Lz('glass crossbar',architect,1.28,SX-.012,y,a+.07,b-.07);
 for(const zz of type?[z+.12]:[z-.202,z+.203])Ly('window mullion',architect,1.34,SX-.011,lo+.096,hi-.12,zz);
 for(const z2 of [a-.084,b+.084])Ly('pilaster',muted,1.06,SX-.012,lo-.02,hi-.26,z2);
 if(!type){
  for(const y of [lo-.081,lo-.125])Lz('stone window sills',architect,1.38,SX-.015,y,a-.17,b+.16);
 }else{
  for(const dz of [0,.03])Ly('door handle',architect,1.45,SX-.014,1.11,1.29,z-.23+dz);
 }
}
for(let i=0;i<10;i++)for(let j=0;j<9;j++){
 const x=SX+.31+j*.52+(i%2)*.26,y=.45+i*.26;
 if(x<RX-.14)Ly('gable brick joints',muted,1.0,x,y,y+.251,Z0-.013);
}
for(let i=0;i<11;i++)Lx('gable horizontal mortar',muted,.95,SX+.04,RX-.041,.44+i*.26,Z0-.014);
for(const y of [.55,.67,3.15,3.295])Lx('gable courses',architect,1.31,SX-.035,RX+.02,y,Z0-.018);
for(const z of [5.06,14.81,25.33]){
 box([SX-.075,.251,z-.037],[SX-.014,3.22,z+.035],'downspout',1.48,architect);
}
// Distant buffer-stop and the waiting vehicle. Front glass and panel lines lie on the same face.
const zt=19.35,zt2=29.98;
box([-.99,.29,zt],[.99,2.81,zt2],'cab body',2.47);
const cab=[[-.99,2.81],[-.9,3.07],[-.74,3.18],[.73,3.18],[.9,3.07],[.99,2.81]];
for(let i=0;i<cab.length-1;i++){
 const [a,b]=cab[i], [c,e]=cab[i+1];
 poly3('cab crown',[[a,b,zt],[a,b,zt2],[c,e,zt2],[c,e,zt]],1.73,archInk,true);
}
poly3('front crown',cab.map(([x,y])=>[x,y,zt]),1.64,archInk,true);
const cabFront=(x,y)=>[x,y,zt-.016];
for(const [x,u] of [[-.88,-.615],[-.564,.564],[.615,.88]]){
 poly3('windscreen',[[x,1.4],[x,2.61],[u,2.61],[u,1.4]].map(v=>cabFront(...v)),1.52,architect);
 Lx('front sill',architect,1.28,x,u,1.479,zt-.017);
}
for(const zz of [zt+1.8,zt+3.79,zt+5.78,zt+7.77]){
 for(const side of [-1,1]){
  const x=side*1.01;
  poly3('car side windows',[[x,1.26,zz],[x,2.51,zz],[x,2.51,zz+1.21],[x,1.26,zz+1.21]],1.39,architect);
 }
}
for(const y of [.52,.61,1.29,1.385,2.74,2.82,3.02])Lx('vehicle seams',architect,1.19,-.993,.993,y,zt-.018);
for(const x of [-.60,0,.60]){
 const r=x===0?.16:.103,y=x===0?.98:.813;
 draw3('lamp housing',1.32,Array.from({length:19},(_,i)=>cabFront(x+r*Math.cos(i/18*Math.PI*2),y+r*Math.sin(i/18*Math.PI*2))),architect);
}
poly3('fleet plate',[[-.34,2.84],[.34,2.84],[.34,3.04],[-.34,3.04]].map(v=>cabFront(...v)),1.29,architect);
for(const [a,b,c,e] of [[-.52,1.49,-.12,1.84],[.47,1.492,.27,1.94]])seg(cabFront(a,b),cabFront(c,e),'windscreen wiper',1.19,muted);
for(let j=0;j<6;j++)Lx('lower bumper ribs',muted,1.13,-.28,.28,.65+j*.047,zt-.019);
for(const z of [32,40,48.4,55]){
 const xx=2.71;
 box([xx-.024,.258,z-.023],[xx+.024,4.33,z+.023],'catenary mast',1.28,muted);
 Lx('catenary bracket',muted,1.11,.24,xx,4.2,z);
 Lx('catenary beam brace',muted,1.05,1.7,xx,4.08,z);
}
for(const x of [-.20,.22])Lz('overhead wire',muted,1.18,x,4.15,4.2,62);
for(let z=11;z<57;z+=8) Lx('catenary span',muted,.91,-1.8,2.70,4.15,z);
for(const X of [-1.07,1.10])for(let j=0;j<2;j++){
 const x=X+(j-.5)*.115;
 box([x,.255,16.8],[x+.045,.81,16.85],'marker posts',1.2,muted);
}
box([-3.36,.26,12.50],[-3.315,2.16,12.55],'timetable pole',1.34,architect);
box([-3.618,1.54,12.48],[-3.09,2.16,12.53],'notice board',1.75,architect);
for(let j=0;j<7;j++)Lx('notice inserts',muted,.99,-3.56,-3.156,2.08-j*.064,12.474);
const bagX=-3.70,bagZ=9.79;
box([bagX,.261,bagZ],[bagX+.28,.555,bagZ+.19],'waiting suitcase',1.73,architect);
draw3('suitcase handle',1.31,[[-3.005,.556,bagZ+.04],[-2.995,.61,bagZ+.04],[-2.85,.61,bagZ+.04],[-2.84,.556,bagZ+.04]],muted);
Lx('suitcase seam',muted,1.05,bagX+.014,bagX+.267,.391,bagZ-.007);
// A waiting passenger, built as a continuous 3D contour for silhouette occlusion.
const personZ=9.88,personX=-4.02;
const U=(x,y)=>[personX+x,.26+y,personZ-.22*x];
const body=[
[-.154,1.29],[-.22,1.16],[-.191,1.02],[-.245,.73],[-.202,.61],[-.135,.602],[-.124,.36],[-.119,.12],[-.191,.057],[-.194,.017],
[-.074,.017],[-.006,.043],[.021,.14],[.002,.34],[.04,.594],[.104,.59],[.076,.35],[.086,.104],[.070,.069],[.071,.022],[.185,.019],[.228,.045],
[.20,.124],[.207,.34],[.203,.58],[.176,.66],[.238,.726],[.224,.88],[.21,1.057],[.18,1.172],[.10,1.262],[.079,1.352],[.095,1.495],
[.036,1.595],[-.063,1.621],[-.119,1.571],[-.147,1.486],[-.182,1.449],[-.154,1.419],[-.143,1.365],[-.098,1.356],[-.101,1.302]
];
poly3('traveller silhouette',body.map(p=>U(...p)),1.76,archInk,true);
const humano=(w,...ls)=>{for(const v of ls)draw3('traveller coat and scarf',w,v.map(p=>{const q=U(...p);q[2]-=.013;return q}),architect)};
humano(1.12,[[-.162,1.452],[-.079,1.482],[.036,1.485],[.093,1.5]],[[-.121,1.383],[-.063,1.387],[-.024,1.417],[-.019,1.455]],[[.048,1.518],[.016,1.558],[-.067,1.574]],[[-.107,1.295],[-.026,1.260],[.09,1.265]],[[-.152,1.257],[-.079,1.235],[.055,1.213],[.166,1.198]],[[-.013,1.22],[-.018,1.06],[.026,.937],[.018,.774]],[[.092,1.149],[.155,1.04],[.147,.896],[.101,.814],[.079,.806]],[[-.126,1.146],[-.109,1.014],[-.099,.809],[-.143,.765]],[[-.204,.712],[-.089,.701],[.179,.711]],[[-.085,.598],[-.063,.418],[-.075,.231]],[[.14,.588],[.129,.345],[.148,.202]]);
// Incised joints, inset panels and caps on the nearest supports.
for(const z of [3.66,7.53,11.4,15.27,19.14]){
 const zz=z-.112;
 for(const x of [-2.403,-2.272]){
  Ly('pillar bevel',muted,1.32,x,.57,2.97,zz);
 }
 for(const y of [.529,.546,3.01,3.032]){
  Lx('pillar collar',architect,1.29,-2.43,-2.248,y,zz);
  Lz('pillar collar return',muted,1.05,-2.228,y,zz,z+.103);
 }
 for(const y of [.321,.381]){
  Lx('foot edge',architect,1.27,-2.467,-2.211,y,z-.157);
  Lz('foot edge return',muted,1.11,-2.186,y,z-.154,z+.154);
 }
 Lz('upper brace edge',architect,1.11,-2.223,3.17,z-.139,z+.154);
}
for(const [a,b] of [[-.965,-.912],[.907,.961]])Lx('cab edge sample',archInk,1.3,a,b,1.49,zt-.02);
Ly('cab side framing',architect,1.78,-.966,.34,2.82,zt-.022);
Ly('cab side framing',architect,1.78,.966,.34,2.82,zt-.022);
for(const [l,a,b,y,w] of [['windscreen visor',-.868,.868,2.658,1.97],['tram underframe',-.96,.96,.388,2.8],['front buffer',-.62,.62,.245,1.72]])Lx(l,archInk,w,a,b,y,zt-.026);
const groundCorner=[[-.80,0,2.23],[-.80,0,63]],eavesCorner=[[-1.75,3.66,3.11],[-1.75,3.66,44]],
 depotV=[[SX-.01,1.08,5.5],[SX-.01,1.08,54]],platformV=[[-1.52,.255,2.09],[-1.52,.255,58]],Rrail=[[.80,.095,2],[.80,.095,64]];
checks.push(...[groundCorner,eavesCorner,depotV,platformV,Rrail]);
for(const [a,b] of checks){
 const p=project(a),q=project(b);
 if(Math.abs(cross2(V(q,p),V(VP,p)))>1e-6)throw Error('Depth guide misses the common VP');
}
const scaleCheckpoint=(n,name)=>{const p=B.raster(d,{scale:n});png(name,p)};
layer('guides','透視ガイド（任意表示）',0,'guide');
for(const [a,b] of checks){
 const p=project(a),q=project(b),[lo,hi]=line2(p,q),G=mul(p,q,lo),H=mul(p,q,hi);
 fixed([G,H,VP],'a7a8a3',1.06,{smooth:0,opacity:.66});
}
fixed([[5,VP[1]],[d.width-5,VP[1]]],'a0a5a0',1.12,{opacity:.6,smooth:0});
fixed(Array.from({length:21},(_,i)=>[VP[0]+10*Math.cos(i*Math.PI/10),VP[1]+10*Math.sin(i*Math.PI/10)]),'8b9595',1.4,{opacity:.77});
fixed([[VP[0]-16,VP[1]],[VP[0]+16,VP[1]]],'788989',1.13,{opacity:.66});
fixed([[VP[0],VP[1]-16],[VP[0],VP[1]+16]],'788989',1.13,{opacity:.66});
d.layers[0].visible=false;
layer('ink','完成線画');
for(const s of paths) for(let j=1;j<s.pts.length;j++)piece(s.pts[j-1],s.pts[j],s);
const write=(f,o)=>fs.writeFileSync(f,JSON.stringify(o)+'\n');
B.validate(d); console.log(d.title,d.width,d.height,d.strokes.length,'strokes',checks.length,'VP checks');
write('strokes.json',d);
png('media/asa-no-teiryuujo.png',B.raster(d));
scaleCheckpoint(.45,'review/thumbnail.png');
d.layers[0].visible=true;
png('review/asa-no-teiryuujo-perspective.png',B.raster(d));
d.layers[0].visible=false;
