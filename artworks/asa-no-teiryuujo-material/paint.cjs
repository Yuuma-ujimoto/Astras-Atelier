'use strict';
const fs=require('node:fs'),z=require('node:zlib'),assert=require('node:assert/strict');
const B=require('../../atelier/expressiveness/brush.js');
process.chdir(__dirname);
const ink=JSON.parse(fs.readFileSync('../asa-no-teiryuujo/strokes.json','utf8'));
const previous=JSON.parse(fs.readFileSync('../asa-no-teiryuujo-detail/strokes.json','utf8'));
const d=B.create('朝の停留所｜質感の習作',ink.width,ink.height);
d.paper={color:'#f2e9d4',tooth:.48,seed:ink.paper.seed};d.layers=[];
const V=[800,358],F=754,eye=1.64;
const P=([x,y,z])=>[V[0]+F*x/z,V[1]+F*(eye-y)/z];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const tintHex=(a,b,t)=>[0,2,4].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
let layerId,idx=0;
const stages=[];
function layer(id,name){
 layerId=id;d.layers.push({id,name,role:'paint',visible:true,opacity:1});
}
function s(c,w,points,opt={}){
 const W=Math.max(w,opt.stamp??(w<4?12:29.35));
 const keys=points.map(([x,y,p=1,a=1,k])=>({at:[+clamp(x,0,d.width).toFixed(3),+clamp(y,0,d.height).toFixed(3)],p:clamp(p*w/W,.002,1),a,...(k?{color:'#'+k}:{})}));
 if(keys.length<2||keys.every(k=>k.at[0]===keys[0].at[0]&&k.at[1]===keys[0].at[1]))return;
 const q={...opt};delete q.smooth;delete q.stamp;
 d.strokes.push({id:'paint-'+(++idx),layer:layerId,style:{medium:'flat',size:W,color:'#'+c,shape:'round',grain:.12,opacity:1,taperIn:0,taperOut:0,mix:0,...q},keys:opt.smooth===0?keys:B.sculpt(keys,opt.smooth??.54)});
}
function hand(c,w,paths,opt={}){
 for(const p of paths.trim().split(/\s*[;\n]\s*/)){
  if(!p)continue;
  s(c,w,p.trim().split(/\s+/).map(q=>q.split(',').map((e,i)=>i===4?e:+e)),opt);
 }
}
const f=(c,w,p,a=1)=>hand(c,w,p,{opacity:a});
const wet=(c,w,p,a=.86)=>hand(c,w,p,{opacity:a,medium:'watercolor',mix:.13,taperIn:2,taperOut:25});
const dry=(c,w,p,a=.87)=>hand(c,w,p,{opacity:a,medium:'dry',shape:'oval',aspect:.52,follow:true,taperIn:2,taperOut:9});
const h=(c,w,p,a=.97)=>hand(c,w,p,{opacity:a,taperIn:1.2,taperOut:3.1});
function lp(c,w,wp,opt={}){
 const pts=wp.map(q=>[...P(q),q[3]??1,q[4]??1,q[5]]);
 if(pts.every(p=>p[0]<0||p[0]>d.width||p[1]<0||p[1]>d.height)&&!opt.clip)return;
 const q={...opt};delete q.clip;
 s(c,w,pts,q);
}
function clip(poly,i,k,sig){
 let a=[];for(let j=0;j<poly.length;j++){
  const X=poly[j],Y=poly[(j+1)%poly.length],p=(X[i]-k)*sig,q=(Y[i]-k)*sig;
  if(p>=0)a.push(X);if(p*q<0)a.push(mix(X,Y,p/(p-q)));
 }return a;
}
// Broad, optically overlapping chisel passes inside authored construction planes.
// No coverage is sampled from the old artwork; every region comes from the scene geometry.
function block(poly,c, opt={}){
 for(const [i,v,s] of [[0,0,1],[0,d.width,-1],[1,0,1],[1,d.height,-1]])poly=clip(poly,i,v,s);
 if(poly.length<3)return;
 const {angle=0,thick=100,opacity=.99,grain=.08, tip=.32, max=68,medium='flat'}=opt,rad=Math.PI*angle/180;
 const sn=Math.sin(rad),cs=Math.cos(rad),p=poly.map(([x,y])=>[x*cs+y*sn,-x*sn+y*cs]);
 const un=([x,y,p])=>[x*cs-y*sn,x*sn+y*cs,p??1];
 const ys=p.map(q=>q[1]),lo=Math.min(...ys),hi=Math.max(...ys),dY=hi-lo;
 if(dY<.66)return;
 const N=Math.max(1,Math.min(max,Math.ceil(dY/Math.min(58,thick)))), band=dY/N;
 for(let j=0;j<N;j++){
  const y=lo+band*(j+.5);
  const ends=p.flatMap((a,i)=>{const b=p[(i+1)%p.length];if(Math.min(a[1],b[1])<=y&&y<Math.max(a[1],b[1]))return [a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])];return []}).sort((a,b)=>a-b);
  if(ends.length<2)continue;
  const [x0,x1]=[ends[0],ends.at(-1)],r=(x1-x0)*.5,W=Math.min(192,Math.max(.72,Math.min(band*1.24,r*5.8))),pad=Math.min(r*.9,W*tip*.377);
  const v0=x0+pad,v1=x1-pad;
  const base=W<4?Math.max(4,W*1.34):W<10?Math.min(15,W*1.47):29.35;
  if(v1-v0<.10)continue;
  s(c,W,[un([v0,y,.89]),un([mix([v0],[v1],.41)[0],y,.99]),un([v1,y,.91])],{stamp:base,shape:'chisel',aspect:Math.max(tip,.14),angle:angle+90,medium,opacity,grain,smooth:0});
 }
}
const b3=(p,c,o)=>{p=clip(p,2,.79,1);if(p.length>=3)block(p.map(P),c,o)};
const bp=(p,c,y,w=110,op=.99)=>b3(p.map(([x,z])=>[x,y,z]),c,{thick:w,opacity:op});
const xp=(x,c,p,o)=>b3(p.map(([y,z])=>[x,y,z]),c,o);
const zp=(z,c,p,o)=>b3(p.map(([x,y])=>[x,y,z]),c,o);
const X=(x,z0,z1,y0,y1)=>[[x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0]];
const Z=(z,x0,x1,y0,y1)=>[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];
function savePNG(file,{width:w,height:h,data}){
 const long=n=>{let a=Buffer.alloc(4);a.writeUInt32BE(n);return a};const chunk=(k,b)=>{const x=Buffer.concat([Buffer.from(k),b]);return Buffer.concat([long(b.length),x,long(z.crc32(x))])};
 const raw=Buffer.alloc((w*4+1)*h);for(let y=0;y<h;y++)raw.set(data.subarray(y*w*4,(y+1)*w*4),y*(w*4+1)+1);
 fs.writeFileSync(file,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([long(w),long(h),Buffer.from([8,6,0,0,0])])),chunk('IDAT',z.deflateSync(raw,{level:7})),chunk('IEND',Buffer.alloc(0))]));
}
const dabs=doc=>doc.strokes.reduce((t,s)=>{const L=s.keys.slice(1).reduce((v,b,i)=>{const a=s.keys[i],u=a.out??a.at,k=b.in??b.at,D=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);return v+D(a.at,u)+D(u,k)+D(k,b.at)},0);return t+Math.ceil(L/Math.max(.27,Math.min(2.7,s.style.size*.092)))+1},0);
function phase(i,label){
 B.validate(d);stages.push({label,document:structuredClone(d)});console.log(i,idx,'dabs',dabs(d));
 if(process.argv[2]===i){savePNG('studies/'+i+'.png',B.raster(d));process.exit(0)}
}
const cool='8ca6a3',cold='779496',steel='5c7379',navy='465a65',blue='54757e',deep='465d62',dusk='514e4b',stone='c0aa8c',
pale='e8d4af',light='f4ddb0',ochre='c89c72',wood='af8059',wood2='997055',glaze='829fa0',win='4b6a71',amber='ecba7a';
layer('dawn','夜色の雲と、朝の近い地平');
const veil=(c,w,p,a)=>hand(c,w,p,{stamp:w,medium:'watercolor',opacity:a,grain:.13,mix:.18,taperIn:6,taperOut:28});
veil('b8c3c1',178,'460,12,.26,.36 627,23,.75,.64 808,21,.92,.69 952,10,.79,.64 1136,8,.38,.40 1263,0,.15,.15',.83);
veil('a7b8ba',106,'898,13,.17,.12 1049,22,.63,.54 1168,30,.90,.70 1305,27,.78,.60 1440,14,.58,.56',.72);
veil('a8b6ba',74,'561,42,.12,.15 637,49,.53,.46 730,64,.73,.67 823,73,.54,.44 924,66,.20,.12 956,58,.07,.10',.73);
veil('bdc3bd',64,'780,116,.12,.18 886,121,.47,.36 947,121,.59,.53 1053,109,.78,.62 1184,89,.63,.47 1294,78,.56,.34 1392,69,.34,.21',.73);
veil('aebebf',58,'999,150,.15,.15 1068,146,.54,.4 1156,130,.72,.49 1242,117,.30,.36 1329,97,.09,.12',.75);
veil('ddd1ba',59,'534,143,.12,.07 623,151,.63,.28 687,153,.70,.39 755,151,.53,.39 861,147,.11,.1',.71);
veil('edd9b7',96,'578,209,.15,.17 692,223,.53,.39 789,218,.85,.54 917,214,.85,.49 1034,200,.66,.44 1146,174,.32,.25 1205,153,.06,.08',.75);
veil('eaccaa',90,'635,283,.1,.1 719,287,.42,.42 832,280,.86,.77 904,280,.84,.75 983,269,.58,.49 1034,250,.21,.17',.89);
veil('fce3ad',62,'622,334,.09,.06 731,334,.44,.23 802,331,.94,.78 879,326,.99,.78 954,313,.67,.51 1079,291,.17,.12',.94);
veil('fef0c8',94,'689,369,.12,.13 757,366,.59,.35 837,357,.94,.72 906,350,.82,.68 971,344,.34,.24',.94);
h('f8dfb0',7.9,'697,258,.07 722,257,.52 745,258,.22;867,265,.14 906,262,.65 931,256,.43 967,253,.13',.73);
layer('land','霞んだ丘と、並木');
veil('99a8a0',91,'1,300,.72,.53 107,323,.92,.7 208,320,.75,.62 303,344,.67,.49 433,350,.73,.48 536,374,.49,.32 685,390,.33,.19 769,384,.09,.07',.85);
veil('a3b3a7',70,'0,348,.73,.48 88,353,.56,.54 168,346,.88,.61 262,367,.68,.52 405,370,.63,.40 514,385,.41,.37 643,391,.23,.28 765,384,.08,.11',.83);
veil('ddd6b8',64,'1,354,.44,.37 127,370,.67,.64 222,372,.8,.62 328,366,.67,.65 477,380,.85,.59 576,387,.97,.54 688,387,.70,.46 751,382,.18,.18',.86);
veil('afad8d',60,'0,419,.47,.57 153,401,.73,.66 257,408,.73,.57 369,402,.89,.74 498,400,.79,.63 601,398,.61,.37 701,395,.4,.33 757,402,.08,.12',.82);
veil('eadfb9',101,'387,376,.14,.05 438,371,.57,.34 493,368,.72,.63 556,378,.53,.46 631,389,.35,.20 706,397,.07,.07',.91);
layer('floor','ホームと軌道の色面');
const ground=(p,c,o={})=>b3(p.map(([x,z])=>[x,0,z]),c,{thick:116,...o});
function edge(c,w,x,y,n,far=80,opacity=1,back=0.7){
 const a=P([x,y,n]), b=P([x,y,far]);
 const ratio=(k,i)=>Math.abs(b[i]-a[i])<1e-7?0:(k-a[i])/(b[i]-a[i]);
 const t=Math.max(0,...a.flatMap((n,i)=>n<1?[ratio(1,i)]:n>(i?d.height:d.width)-1?[ratio((i?d.height:d.width)-1,i)]:[]));
 const q=Math.min(t,1);
 const p=mix(a,b,q);
 s(c,w,[[...p,1-q*.87],[...mix(p,b,.48),.64-q*.54],[...b,.025]],{opacity,smooth:0,taperIn:0,taperOut:0,stamp:w<11?12.5:29.35});
}
ground([[-2.2,1.02],[2.2,1.02],[2.2,78],[-2.2,78]],'a7a18c',{thick:150,angle:90,opacity:.99});
b3([[-8.9,.255,1.05],[-1.52,.255,1.05],[-1.52,.255,44],[-8.9,.255,44]],'b7c0ab',{thick:35,angle:90,opacity:1});
b3([[1.52,.255,1.05],[9.4,.255,1.05],[9.4,.255,44],[1.52,.255,44]],'dcc5a0',{thick:34,angle:90,opacity:1});
// Long raking bands terminate gradually rather than as a notched hard edge.
veil('829894',182,'1,796,.67,.61 82,742,.92,.69 187,653,.93,.72 283,596,.81,.64 389,537,.68,.57 503,475,.43,.43 618,444,.12,.11',.85);
veil('849a98',170,'1,638,.90,.59 108,607,.86,.67 221,562,.69,.52 338,515,.63,.43 422,478,.27,.41 497,461,.11,.23',.81);
veil('a2aca0',153,'0,931,.59,.49 113,861,.85,.65 224,772,.82,.64 336,686,.83,.51 403,611,.61,.47 491,554,.36,.30 566,502,.17,.15',.79);
veil('e2c99e',83,'358,599,.12,.06 419,565,.42,.32 498,518,.77,.59 572,481,.85,.72 636,454,.58,.50 695,418,.15,.20',.87);
veil('cbd4ac',46,'381,615,.11,.08 430,577,.48,.46 505,527,.72,.66 565,489,.71,.44 634,454,.43,.30',.70);
veil('c2a383',112,'977,453,.17,.19 1077,492,.63,.46 1221,545,.73,.55 1363,583,.57,.45 1440,607,.39,.39',.77);
wet('f2d6a3',99,'872,415,.06 1012,470,.38 1164,533,.64 1315,607,.95 1435,650,.61',.91);
// Keep the two projected faces of each coping distinct; cover the chunky base in one continuous pass.
for(const [x,n] of [[1.52,1.58],[-1.52,-1.58]]){
 const side=Math.sign(x);
 edge(side>0?'ae9477':'9c9981',69,x,.132,1.47,43,.99);
 edge(side>0?'c9ad85':'b5b091',55,x,.190,1.51,43,.99);
 edge(side>0?'dbc097':'c7c4a3',29,side*1.614,.254,1.46,43,.98);
 edge(side>0?'e3c79b':'d0c7a3',16,n,.254,1.51,43,.96);
 edge(side>0?'edcf9e':'ddd3ad',5.5,side*1.565,.262,1.51,43,.95);
 edge(side>0?'827d68':'6d7f76',9.4,x,.031,1.52,43,.95);
}
phase('01-masses','01　朝の面と遠景');
layer('distance-light','軌道に差す光と遠い空気');
veil('d4bd97',134,'621,910,.15,.09 663,795,.51,.23 705,683,.57,.32 746,558,.40,.46 782,461,.24,.34 801,408,.09,.28',.91);
veil('8a9187',130,'1111,913,.43,.62 1060,848,.60,.50 1007,764,.74,.59 954,685,.60,.40 913,593,.41,.40 859,482,.23,.18',.85);
veil('deca9e',70,'717,572,.12,.15 742,508,.42,.29 772,459,.57,.44 794,414,.37,.62 815,390,.1,.21',.81);
layer('station','煉瓦駅舎の石・面・屋根');
const SX=3.85,RX=9.1,Z0=4.91,Z1=29.7,E=3.32,R=4.87,RXmid=6.48;
const W=(z,y)=>[...P([SX-.011,y,z])];
const ww=(c,w,ps,opt={})=>s(c,w,ps.map(([z,y,p=1])=>[...W(z,y),p]),opt);
const wall=(c,ps,opt={})=>xp(SX,c,ps,opt);
const wallRect=(z0,z1,y0,y1,c,o={})=>b3(X(SX-.02,z0,z1,y0,y1),c,{angle:-6,thick:72,...o});
wallRect(Z0,Z1,.31,3.28,'d4a67f',{angle:90,thick:34});
wallRect(Z0+.034,Z1,.29,.50,'ac8b6a',{angle:15,thick:18});
wallRect(Z0+.02,Z1,.50,.63,'c3a17d',{angle:16,thick:17});
wallRect(Z0,Z1,3.08,3.29,'e5bd8b',{angle:-22,thick:18});
zp(Z0-.008,'ba9379',[[SX,.275],[RX,.275],[RX,E],[SX,E]],{angle:90,thick:86});
zp(Z0-.017,'bb9771',[[SX,.28],[RX,.28],[RX,.53],[SX,.53]],{angle:0,thick:53});
zp(Z0-.017,'e6b986',[[SX,3.24],[RX,3.24],[RX,3.34],[SX,3.34]],{angle:0,thick:62});
veil('edd0a4',116,'903,339,.14,.21 1001,317,.66,.43 1100,287,.89,.47 1238,236,.88,.38 1360,184,.61,.28',.79);
veil('b78f75',134,'961,394,.13,.11 1042,414,.58,.35 1149,442,.69,.51 1266,474,.77,.55 1353,494,.54,.48',.83);
veil('e6ba90',81,'1041,292,.16,.22 1164,255,.48,.40 1300,219,.57,.40 1367,193,.39,.29',.75);
const roofL=[[SX-.37,E,Z0-.25],[RXmid,R,Z0-.25],[RXmid,R,Z1+.28],[SX-.37,E,Z1+.28]];
const roofR=[[RXmid,R,Z0-.25],[RX+.34,E,Z0-.25],[RX+.34,E,Z1+.28],[RXmid,R,Z1+.28]];
b3(roofL,'84776c',{angle:-28,thick:14});
lp('5b5a53',18,[[SX-.36,E,Z0-.24,1],[SX-.36,E,Z0+4,.78],[SX-.36,E,Z0+13,.40],[SX-.36,E,Z1,.18]],{clip:true});
lp('c39d73',16,[[SX-.36,E-.073,Z0-.24,1],[SX-.36,E-.073,Z0+4,.86],[SX-.36,E-.073,Z0+13,.47],[SX-.36,E-.073,Z1,.18]],{clip:true});
lp('f3cd96',9.1,[[SX-.345,E-.084,Z0-.25,1],[SX-.345,E-.084,Z0+4,.86],[SX-.345,E-.084,Z0+13,.48],[SX-.345,E-.084,Z1,.18]],{clip:true});
for(const h of [.33,.53,3.085,3.138,3.24]){
 ww(h===3.085?'b08762':'e7bd8a',h===3.24?6.0:5.1,[[Z0+.04,h,.97],[7.7,h,.86],[13.4,h,.49],[20,h,.29],[Z1,h,.15]]);
}
const openings=[[6.67,0],[9.83,1],[13.21,0],[16.45,0],[19.68,1],[23.14,0],[26.44,0]];
function arch(z,half,bottom,sideY,ry){
 const p=[[bottom,z-half],[bottom,z+half],[sideY,z+half]];
 for(let i=1;i<=18;i++){let t=i*Math.PI/18; p.push([sideY+ry*Math.sin(t),z+half*Math.cos(t)])}
 return p;
}
for(const [z,t] of openings){
 const half=t?.50:.65,H=t?2.73:2.59,lo=t?.275:1.0, near=z<8;
 const pane=c=>near?tintHex(c,'9d9b8a',.20):c;
 const brightarch=arch(z,half+.077,lo-.09,H-.255,.335);
 const trimarch=arch(z,half+.008,lo,H-.255,.272);
 const archPane=arch(z,half-.103,lo+.097,H-.254,.174);
 wall('eecc9f',brightarch,{angle:90,thick:17});
 wall(t?'906444':pane('52696a'),trimarch,{angle:90,thick:16});
 wall(t?'b48362':pane('6d8c91'),archPane,{angle:90,thick:16});
 const px=754*3.85/z/z;
 if(t){
  ww('7d5848',px*.16,[[z+.20,lo+.1,.76],[z+.20,H-.37,1]],{opacity:.92});
  for(const h of [.71,1.285,1.785,2.145])ww('c39b79',Math.max(1.2,px*.043),[[z+.37,h,.72],[z-.36,h,.79]],{opacity:.94});
  ww('e5bd8d',Math.max(1.34,px*.048),[[z+.27,1.106,.85],[z+.27,1.242,.88]],{opacity:.96});
 }else{
  wall(pane('4e707a'),[[lo+.125,z-.04],[lo+.125,z-.48],[H-.34,z-.48],[H-.24,z-.12]],{angle:90,thick:75});
  // Reflected shelter geometry, not arbitrary diagonals. Map the virtual image to the glass plane.
  const paneX=SX-.025;
  const reflect=([x,y,z0])=>{const scale=paneX/(paneX*2-x);return [eye+(y-eye)*scale,z0*scale]};
  const glassZ=[z-.50,z-.236,z-.165,z+.17,z+.242,z+.49];
  const glassY=[[lo+.129,lo+.54],[lo+.626,lo+1.047],[lo+1.132,H-.283]];
  const clips=glassY.flatMap(([y0,y1])=>[0,2,4].map(k=>[y0,y1,glassZ[k],glassZ[k+1]]));
  const glazed=(poly,c,op=.77)=>{
   for(const [y0,y1,z0,z1] of clips){
    let g=poly;
    for(const [i,n,v] of [[0,y0,1],[0,y1,-1],[1,z0,1],[1,z1,-1]])g=clip(g,i,n,v);
    if(g.length>2)wall(c,g,{angle:90,thick:12,opacity:op});
   }
  };
  if(z<15){
   const refRoof=[[-1.75,3.37,2.65],[-1.75,3.37,31.4],[-1.75,4.95,31.4],[-1.75,4.95,2.65]].map(reflect);
   glazed(refRoof,'8f9f94',.55);
   for(const Z0 of [11.4,15.27,19.14,23.01,26.88,30.75]){
    const reflectPost=[[-2.34,.473,Z0-.135],[-2.34,.473,Z0+.135],[-2.34,3.12,Z0+.135],[-2.34,3.12,Z0-.135]].map(reflect);
    glazed(reflectPost,'627c7a',.61);
    const pZ=[[-2.34,.5,Z0-.16],[-2.34,.5,Z0-.105],[-2.34,3.09,Z0-.105],[-2.34,3.09,Z0-.16]].map(reflect);
    glazed(pZ,'a2ab97',.43);
   }
   // Single reflected horizontal beam, then a restrained lower ground reflection.
   glazed([[-1.76,3.03,2.65],[-1.76,3.03,31.4],[-1.76,3.16,31.4],[-1.76,3.16,2.65]].map(reflect),'4e696c',.69);
   glazed([[lo+.12,z-.50],[lo+.12,z+.48],[lo+.28,z+.48],[lo+.34,z+.22],[lo+.31,z-.16],[lo+.24,z-.50]],'9b9e8c',.41);
  }
  // Thin inner rebate and a lower sill face. These contact edges keep the glass behind the timber.
  ww('445f64',Math.max(1.25,px*.046),[[z-.49,lo+.105,.8],[z-.49,H-.275,.63]],{opacity:.91,stamp:9});
  ww('9a9a88',Math.max(1.3,px*.052),[[z+.50,lo+.14,.60],[z+.50,H-.30,.83]],{opacity:.88,stamp:9});
  for(const h of [lo+.58,lo+1.085]){ ww(pane('4e6665'),Math.max(1.1,px*.105),[[z+.485,h-.015,.94],[z-.492,h-.015,.92]],{opacity:.98,stamp:11.5,smooth:0}); ww(near?'a9aa98':'b7b7a1',Math.max(1.2,px*.063),[[z+.476,h+.012,.89],[z-.483,h+.012,.90]],{opacity:.98,stamp:11.2,smooth:0}); }
  for(const z2 of [z-.20,z+.205])ww(near?'9ea69a':'aeb2a0',Math.max(1.5,px*.064),[[z2,lo+.101,.79],[z2,H-.251,.71]],{opacity:.99,stamp:11.4,smooth:0});
  ww('f3d6a6',Math.max(1.6,px*.115),[[z+.77,lo-.090,.73],[z-.75,lo-.09,.91]],{opacity:.93});
  ww('9b7c65',Math.max(1.12,px*.055),[[z+.73,lo-.169,.76],[z-.74,lo-.169,.85]],{opacity:.89});
 }
}
const sxw=(z,h)=>[...P([SX-.018,h,z])];
for(const z of [5.06,14.81,25.33]){
 const w=754*3.85/z/z*.067;
 ww('827d6f',Math.max(2.4,w),[[z,.36,.93],[z,3.17,.95]],{opacity:.99});
 ww('b9ad91',Math.max(1.16,w*.28),[[z-.022,.40,.7],[z-.027,3.13,.84]],{opacity:.99});
}
layer('rail','砕石・枕木・鋼の接地');
const tieZ=Array.from({length:55},(_,i)=>1.33+i*.63);
const railNear=1.47;
function trackWet(x,y,z,dx,c=0){
 return [x+dx,y,z+c];
}
// Two recessed ballast runs. Light remains unbroken down the centre, so the foreground does not compete with the tram.
for(const [x,c,k] of [[-.78,'8e8e81',.90],[-.29,'979487',.72],[.24,'9b9988',.61],[.83,'868e88',.76]]){
 lp(c,113,[[x-.038,-.002,2.11,.71,k],[x+.012,-.002,2.43,.82,k],[x-.015,-.002,2.89,.80,k*.92],[x-.025,-.002,3.46,.68,k*.81],[x+.05,-.002,4.92,.39,k*.61],[x+.01,-.002,6.62,.15,.25]],{stamp:113,clip:true,medium:'watercolor',grain:.31,mix:.14,opacity:.79,taperOut:13,smooth:.31});
}
for(const [x,seed] of [[-.93,0],[.93,1]]){
 const edgeColor=seed?'84908a':'918c7d';
 lp(edgeColor,64,[[x,.005,2.12,.89,.41],[x+.014,.005,2.43,.99,.53],[x-.028,.005,3.04,.79,.37],[x,.005,4.15,.47,.25],[x,.005,6.8,.15,.10]],{medium:'watercolor',mix:.18,opacity:.68,clip:true,stamp:64});
 lp(seed?'b0a490':'ab9e86',26,[[x-.20,.003,2.12,.85,.52],[x-.23,.003,2.52,.94,.59],[x-.19,.003,3.4,.57,.42],[x-.22,.003,5.5,.30,.24]],{medium:'dry',shape:'oval',follow:true,aspect:.64,opacity:.66,clip:true});
}
// Low, irregular bedding facets keep the shadows of individual stones attached to a single ground, not islands.
for(const [x,y,w,c,shape] of [
 [448,854,46,'898b7e','-23,10,.31 -4,-3,.81 12,1,.71 30,-3,.28'],[489,807,32,'a69c86','-16,2,.26 4,-3,.71 27,1,.3'],
 [582,867,34,'909083','-20,4,.22 2,0,.73 25,-4,.61 34,-3,.15'],[650,911,46,'969186','-25,3,.17 -3,-3,.71 20,-2,.57 38,2,.26'],
 [668,841,29,'999283','-21,-2,.21 5,-3,.65 28,4,.32'],[728,864,34,'a89c86','-32,-1,.27 -9,-2,.62 11,-3,.58 29,-6,.2'],
 [792,907,44,'979688','-31,-4,.29 -12,3,.56 9,1,.71 33,6,.18'],[853,847,32,'8f9085','-17,0,.34 0,3,.64 29,-2,.17'],
 [913,872,49,'8b8c80','-29,-1,.32 -8,-4,.66 17,-7,.68 43,-9,.25'],[972,858,27,'a69c87','-27,6,.28 -6,2,.76 21,4,.21'],
 [1064,879,40,'8b8e85','-18,-6,.23 2,-2,.73 21,5,.40 35,5,.18'],[1085,914,47,'949181','-30,-11,.21 -13,1,.69 10,5,.73 36,4,.31'],
 [571,705,15,'9c9687','-15,3,.2 3,0,.7 24,-3,.21'],[727,755,21,'8d8d7f','-29,3,.16 -7,1,.67 18,0,.64 27,-1,.25'],
 [824,748,18,'a39c86','-28,0,.27 -9,2,.73 14,0,.68 31,-5,.31'],[950,709,17,'919182','-16,-3,.43 0,0,.76 17,0,.26']
]){
 const ps=shape.split(' ').map(e=>{const [dx,dy,p]=e.split(',').map(Number);return [x+dx,y+dy,p*.72]});
 s(c,w,ps,{stamp:w,shape:'chisel',angle:13,aspect:.37,medium:'dry',opacity:.59,grain:.74,taperIn:1,taperOut:6,smooth:.19});
}
// Art-directed pockets of ballast in the bed and against the ends. Every high stone has a contact side and a single sunward facet.
const group=[
 [-1.24,2.20,.18,.09,11],[-1.13,2.43,.22,.14,14],[-1.25,2.72,.16,.13,11],[-1.17,3.10,.21,.20,15],[-1.20,3.65,.17,.20,12],
 [1.23,2.20,.18,.09,12],[1.16,2.42,.23,.12,15],[1.18,2.74,.17,.15,13],[1.18,3.11,.23,.20,13],[1.19,3.72,.18,.18,10],
 [-.49,2.23,.27,.06,10],[-.38,2.58,.21,.09,12],[-.16,2.67,.34,.10,11],[.33,2.87,.27,.12,13],[.49,2.28,.29,.07,9],[.47,3.10,.23,.15,15],[.0,3.44,.35,.18,14],[-.47,3.97,.21,.15,11],
 [-1.10,4.5,.20,.20,9],[1.14,4.43,.29,.21,10],[.45,4.79,.26,.23,8],[-.55,5.13,.27,.26,8]
];
const fract=t=>t-Math.floor(t);
const facets=['77796e','8a8376','999084','878a80','aa9d8b','9c978a','777c79'];
for(const [g,[cx,cz,rx,rz,N]] of group.entries()){
 for(let k=0;k<N;k++){
  const q=k+g*13, theta=q*2.399963, radius=Math.sqrt((k+.2)/N);
  const x=cx+rx*radius*Math.cos(theta)*(.78+fract(q*.7182)*.22),z=cz+rz*radius*Math.sin(theta);
  const base=.019+(1-radius)*.024+fract(q*.3742)*.012;
  const [X0,Y0]=P([x,-.007,z]),r=754*base/z;
  if(Y0<630||Y0>d.height-2 || X0<45 || X0>d.width-45)continue;
  const sl=fract(q*.681)*.75-.28;
  const col=tintHex(facets[(g*3+k)%facets.length],'9c9883',(.22+radius*.22)),top=tintHex(col,'e0cba5',.48),dark=tintHex(col,'62655a',.37);
  s(dark,r*.65,[[X0-r*.65,Y0+r*.22,.58],[X0-r*.17,Y0+r*.25,.94],[X0+r*.44,Y0+r*.11,.55]],{stamp:8,smooth:0,opacity:.83,taperIn:.3,taperOut:1.2});
  s(col,r*.76,[[X0-r*.56,Y0+r*sl,.56],[X0-r*.17,Y0-r*.27,1],[X0+r*.36,Y0-r*.17,.87],[X0+r*.66,Y0+r*.14,.41]],{stamp:8,smooth:0,shape:'chisel',aspect:.49,angle:16+g*23%78,opacity:.92});
  if((g+k)%4!==0)s(top,r*.34,[[X0-r*.25,Y0-r*.26,.52],[X0+r*.12,Y0-r*.43,.88],[X0+r*.46,Y0-r*.22,.49]],{stamp:7,smooth:0,opacity:.9,taperIn:.35,taperOut:.6});
 }
}
for(const [j,z] of tieZ.entries()){
 if(P([0,0,z])[1]>966) continue;
 const haze=clamp((z-3.7)/19,0,1), prominent=z<6.1;
 const high=tintHex(['8b7c69','91846d','9d896e','877e70','93816b'][j%5],'baba9d',haze*.88);
 const dark=tintHex(high,'545a52',prominent?.53:.28);
 const end=1.15+((j%4)*.006-.01);
 if(prominent){
  lp('64675d',Math.min(23,60/z),[[-end-.033,-.017,z-.025,.63],[-.70,-.019,z-.032,.96],[.42,-.016,z-.023,1],[end+.033,-.017,z-.023,.47]],{clip:true,medium:'watercolor',stamp:35,mix:.14,opacity:.75});
  zp(z,dark,[[-end,-.032],[end,-.032],[end,.021],[-end,.021]],{thick:12,angle:0});
  b3(X(end,z,z+.228,-.028,.021),tintHex(high,'57584e',.39),{thick:14});
 }
 b3([[-end,.021,z],[end,.021,z],[end,.021,z+.23],[-end,.021,z+.23]],high,{angle:0,thick:27,opacity:.99});
 if(prominent){
  lp(tintHex(high,'d2bc98',.61),Math.min(5.7,11/z),[[-end+.04,.021,z+.019,.52],[-.62,.024,z+.023,.93],[.2,.023,z+.022,.49],[.61,.023,z+.021,.69],[end-.05,.023,z+.025,.37]],{opacity:.94,clip:true,taperIn:3,taperOut:8});
  const seam=(-.44+(j%4)*.21),w=Math.min(5.8,10/z);
  for(const [i,k] of [.063,.108,.184].entries()){
   const a=seam-.53+i*.15,b=seam+.66-i*.16;
   lp(tintHex(high,i%2?'d3ba95':'666154',.53),w*(i===1?.88:.70),[[a,.024,z+k,.19],[a+.21,.024,z+k+.011,.64],[a+.41,.024,z+k-.006,.55],[b,.024,z+k+.006,.20]],{opacity:.84,clip:true,medium:'dry',shape:'oval',aspect:.73,follow:true,taperIn:3,taperOut:13});
  }
 }
 if(prominent&&z<4.4){
  const w=Math.min(4.8,9.3/z),a=.41+(j%2)*.16;
  for(const [q,b,c] of [[.035,-.90,.11],[.054,-.50,.49],[.096,-.20,.84],[.146,-1.07,-.24],[.177,.24,1.03]]){
   lp(tintHex(high,'625a4e',.58),w,[[b,.023,z+q,.12],[b+(c-b)*.29,.024,z+q+.005,.79],[b+(c-b)*.67,.024,z+q-.004,.58],[c,.023,z+q+.004,.21]],{stamp:10,opacity:.87,clip:true,taperIn:2.2,taperOut:8,smooth:.42});
  }
  lp(tintHex(high,'e1c49a',.68),w*.66,[[-a,.026,z+.107,.26],[-.14,.026,z+.110,.84],[.15,.026,z+.113,.68],[.46,.026,z+.106,.19]],{stamp:9,clip:true,opacity:.85,taperIn:2,taperOut:7});
  zp(z,'625d53',[[-end+.075,-.019],[-end+.041,.002],[-end+.014,.01],[-end+.017,-.019]],{angle:90,opacity:.73,thick:10});
 }
 if(j<12)for(const x of [-.76,.76]){
   const k=z+.113;
   bp([[x-.119,z+.036],[x+.120,z+.036],[x+.126,z+.204],[x-.123,z+.204]],'5e5c53',.028,16);
   zp(z+.033,'564c42',[[x-.118,.023],[x+.124,.023],[x+.113,.046],[x-.111,.046]],{thick:6});
   lp('a48e71',Math.min(5.2,10/z),[[x-.114,.045,z+.046,.84],[x-.055,.046,z+.046,.40],[x+.098,.045,z+.045,.81]],{clip:true,opacity:.89});
   for(const side of [-1,1]){
    const a=x+side*.089,ww=Math.min(11.5,25/z);
    lp('5f5349',ww,[[a,.054,k+.055,.53],[a+side*.014,.057,k+.017,1],[a+side*.007,.054,k-.026,.82],[a-side*.016,.051,k-.027,.44]],{opacity:.99,smooth:.36});
    lp('a28364',ww*.48,[[a+side*.012,.058,k+.036,.68],[a+side*.015,.059,k+.008,.89],[a+side*.006,.063,k-.012,.53]],{opacity:.98});
    lp('b8a283',ww*.51,[[a,.067,k+.024,.65],[a,.067,k+.029,.91]],{opacity:.92});
   }
 }
}
for(const x of [-.76,.76]){
 const inner=-Math.sign(x);
 edge('615c4f',28,x,.017,railNear,80,.95);
 edge('554f48',25,x,.041,railNear,80,.99);
 edge('886e57',14,x+inner*.015,.055,railNear,49,.86);
 edge('6a7373',22,x,.080,railNear,80,.99);
 edge('a9b2a5',12.5,x-.012,.102,railNear,80,.97);
}
layer('vehicle','遠い緑の電車');
const zt=19.35,zt2=29.98;
b3(X(-.99,zt,zt2,.29,2.81),'6d8476',{thick:57,opacity:1});
b3(X(.99,zt,zt2,.29,2.81),'849184',{thick:57,opacity:1});
zp(zt,'658a73',[[-.99,.31],[.99,.31],[.99,2.82],[.86,3.06],[.66,3.16],[-.72,3.17],[-.91,3.00],[-.99,2.77]],{angle:90,thick:52,opacity:1});
zp(zt-.02,'dab985',[[-.96,2.72],[.96,2.72],[.84,3.03],[.61,3.125],[-.66,3.125],[-.86,2.96]],{angle:0,thick:41,opacity:.99});
for(const [x,u] of [[-.88,-.615],[-.564,.564],[.615,.88]]){
 zp(zt-.023,'2e5057',[[x,1.58],[u,1.58],[u,2.59],[x,2.59]],{thick:41,angle:90,opacity:1});
 zp(zt-.036,'7f9ca0',[[x,2.32],[u,2.47],[u,2.59],[x,2.59]],{thick:25,angle:90,opacity:.99});
}
for(const [y,c,w] of [[.38,'4c584e',7],[.59,'568169',6],[1.39,'d6b384',5],[1.52,'d7bd8c',2.4],[2.75,'857d57',2.9]]){
 lp(c,w,[[-.91,y,zt-.04,.74],[0,y,zt-.04,1],[.91,y,zt-.04,.87]]);
}
for(const [x,y,w] of [[-.59,.81,8.8],[0,1.02,11.7],[.59,.81,8.9]]){
 lp('c7a875',w,[[x-.03,y,zt-.05,1],[x+.03,y,zt-.05,1]]);
 lp('f1d7a0',w*.53,[[x-.02,y+.027,zt-.06,1],[x+.025,y+.026,zt-.06,1]]);
}
zp(zt-.06,'6a7355',[[-.34,2.84],[.34,2.84],[.34,3.035],[-.34,3.035]],{thick:19,angle:0});
lp('292f33',3.2,[[-.68,.25,zt-.03,.4],[0,.25,zt-.03,1],[.69,.25,zt-.03,.45]],{opacity:.92});
h('ecd29b',4.4,'769,301,.22 786,300,.78 812,300,.85 828,300,.86 836,304,.66',.96);
h('b8c2a2',3.6,'837,309,.24 838,324,.75 839,342,.63 838,358,.27',.96);
h('82a181',7,'825,370,.32 830,381,.66 829,392,.46 827,399,.18',.94);
h('fce6b0',3.2,'798,381,.79 801,381,.87',1);
phase('02-built','02　駅舎と軌道、遠い車両');
layer('canopy','ホームの木庇・明るい小口と天井');
const postZ=[3.66,7.53,11.4,15.27,19.14,23.01,26.88,30.75];
const roofCeil=[[-8.67,3.48,2.65],[-1.75,3.48,2.65],[-1.75,3.48,31.4],[-8.67,3.48,31.4]];
b3(roofCeil,'596f72',{angle:12,thick:21,opacity:1});
veil('86a096',116,'25,142,.52,.14 149,142,.67,.28 289,170,.74,.41 408,184,.78,.62 516,201,.57,.56 604,237,.31,.36 648,265,.12,.13',.79);
veil('9bb1a0',70,'159,171,.27,.18 258,193,.46,.23 372,218,.70,.53 489,249,.68,.56 596,267,.64,.41 682,288,.20,.21',.75);
const roofM=[[ -1.75,3.48,2.65],[-1.75,3.48,31.4],[-1.75,3.66,31.4],[-1.75,3.66,2.65]];
b3(roofM,'537372',{angle:46,thick:16,opacity:1});
const canopyEdge=(c,w,y,x,n=2.8,h=31.4)=>edge(c,w,x,y,n,h,.98);
canopyEdge('496867',38,3.492,-1.75,2.66);
canopyEdge('78968a',17,3.591,-1.766,2.66);
canopyEdge('c4bc98',10.8,3.644,-1.754,2.66);
canopyEdge('e5ca99',4.9,3.654,-1.737,2.66);
for(const [j,x] of [-8.1,-6.6,-5.1,-3.6,-2.05].entries()){
 canopyEdge(j%2?'4c6b6a':'516f71',10,3.467,x,3.03);
 canopyEdge('788b86',5.5,3.472,x+.023,3.02);
}
for(const z0 of postZ.slice().reverse()){
 const z=z0-.085;
 b3(Z(z,-8.34,-1.76,3.324,3.49),'718e82',{angle:0,thick:40});
 b3([[-8.34,3.324,z],[-1.76,3.324,z],[-1.76,3.324,z+.17],[-8.34,3.324,z+.17]],'466663',{angle:0,thick:24});
 const [u,y]=P([-1.76,3.43,z]);
 if(y>0){
  lp('9aaa93',Math.max(2,20/z),[[-8.34,3.425,z,.49],[-4.07,3.425,z,.78],[-1.767,3.425,z,.84]],{clip:true});
  lp('3a5c5c',Math.max(2,16/z),[[-8.35,3.324,z,.54],[-4.11,3.324,z,.82],[-1.766,3.324,z,.79]],{clip:true});
 }
}
layer('left-flora','ホーム向こうの垣根');
wet('a4a58a',54,'1,410,.91 84,389,.89 163,398,.78 229,389,.71 329,407,.96 437,391,.84 524,401,.8 612,390,.57 697,398,.28',.81);
wet('a4a58d',25,'6,412,.41 82,389,.78 157,397,.84 225,386,.51 308,405,.19;316,408,.24 371,399,.71 414,384,.91 468,396,.38 521,399,.21;496,400,.15 542,392,.65 581,400,.75 641,398,.52 689,405,.18',.84);
wet('cdc7ab',20,'1,384,.37 57,377,.87 114,385,.68 127,381,.25;155,386,.26 178,378,.81 213,370,.54 248,383,.29;334,387,.15 381,384,.74 421,374,.66 456,388,.27;472,388,.18 512,384,.71 562,389,.54',.92);
for(const [x1,x2,A] of [[8,106,.85],[139,232,.82],[311,414,.73],[429,514,.68],[526,588,.65],[601,687,.62]]){
 h('c0bea4',6.8,`${x1},409,.24 ${x1+(x2-x1)*.35},405,${A} ${x2},405,.22`,.91);
}
layer('bench','木のベンチと脚');
const Xb=-4.1;
const beam2=(x0,x1,y0,y1,z0,z1,colors)=>{
 b3(X(x1,z0,z1,y0,y1),colors[0],{angle:y1-y0>z1-z0?90:0,thick:33,opacity:1});
 b3(Z(z0,x0,x1,y0,y1),colors[1],{angle:y1-y0>x1-x0?90:0,thick:29,opacity:1});
 b3([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],colors[2],{angle:0,thick:29,opacity:1});
};
for(const z of [7.23,4.82]){
 beam2(Xb-.226,Xb-.158,.259,1.332,z-.05,z+.05,['8d725b','695d4d','a28361']);
 beam2(Xb+.195,Xb+.27,.266,.727,z-.05,z+.05,['a48b66','776a52','bb986e']);
 lp('817662',Math.max(3,24/z),[[Xb-.218,.423,z],[Xb+.24,.423,z]],{opacity:.9});
}
for(const h of [.971,1.107,1.241]){
 lp('9a7350',18,[[Xb-.185,h+.039,4.655,.96],[Xb-.184,h+.039,5.67,.81],[Xb-.184,h+.039,7.42,.64]],{smooth:0});
 lp('c09a70',11.8,[[Xb-.184,h+.052,4.655,.96],[Xb-.184,h+.052,5.64,.81],[Xb-.184,h+.052,7.42,.64]],{smooth:0});
 lp('cfa574',2.9,[[Xb-.184,h+.07,4.66,.77],[Xb-.183,h+.07,5.62,.9],[Xb-.186,h+.071,7.4,.55]]);
 lp('795e47',1.92,[[Xb-.19,h+.022,4.67,.8],[Xb-.186,h+.021,5.93,1],[Xb-.185,h+.02,7.41,.53]]);
}
// The bench seat is an oblique, thin slab, not a horizontal band across the leg opening.
b3(X(Xb+.32,4.64,7.42,.727,.787),'987757',{angle:-13.2,thick:7.4,opacity:1});
b3(Z(4.64,Xb-.24,Xb+.32,.727,.787),'ae855f',{angle:0,thick:6.8,opacity:1});
b3([[Xb-.24,.787,4.64],[Xb+.32,.787,4.64],[Xb+.32,.787,7.42],[Xb-.24,.787,7.42]],'bd9f74',{angle:-12.7,thick:10.5,opacity:1});
lp('785d46',2.3,[[Xb+.324,.727,4.661,.83],[Xb+.324,.728,5.78,.85],[Xb+.323,.729,7.39,.59]],{smooth:0,stamp:9.4,opacity:.94});
lp('d5b284',2.75,[[Xb+.321,.785,4.659,.86],[Xb+.32,.785,5.78,.9],[Xb+.32,.786,7.39,.53]],{smooth:0,stamp:10.2,opacity:.99});
for(const x of [Xb-.117,Xb+.06,Xb+.206]){
 lp('927354',2.05,[[x,.793,4.655,.87],[x,.793,5.62,.86],[x,.793,7.41,.60]],{opacity:.93});
 lp('d8b083',2.85,[[x-.022,.795,4.656,.92],[x-.021,.795,5.64,.87],[x-.023,.797,7.41,.68]],{opacity:.98});
}
layer('figures','待つ人と革鞄');
const pz=9.88,px=-4.02;
const U=(x,y)=>[px+x,.26+y,pz-.22*x];
const figure=(poly,col,o={})=>b3(poly.map(p=>U(...p)),col,{thick:24,angle:90,...o});
const fsig=(c,w,p,o={})=>lp(c,w,p.map(([x,y,m=1])=>[...U(x,y),m]),o);
figure([[-.154,1.29],[-.22,1.14],[-.203,.95],[-.244,.73],[-.198,.611],[.203,.608],[.235,.72],[.208,1.05],[.168,1.177],[.095,1.262],[-.09,1.303]],'a56f52');
figure([[-.101,1.266],[-.171,1.156],[-.134,1.017],[-.165,.773],[-.143,.66],[.007,.643],[.053,.834],[.031,1.103],[.016,1.238]],'b98762');
figure([[.072,1.256],[.111,1.176],[.137,1.063],[.124,.91],[.078,.837],[.114,.762],[.192,.826],[.208,1.042],[.157,1.175]],'c99a6e');
figure([[-.097,.606],[-.124,.48],[-.119,.106],[-.040,.052],[.018,.14],[.023,.362],[.039,.602]],'657d80');
figure([[.095,.608],[.076,.349],[.087,.11],[.159,.044],[.203,.106],[.204,.363],[.193,.605]],'728586');
figure([[-.13,.118],[-.139,.059],[-.195,.055],[-.183,.008],[-.056,.014],[.012,.05],[-.012,.112]],'49565a');
figure([[.086,.107],[.067,.048],[.082,.015],[.229,.018],[.219,.057],[.17,.106]],'4d585c');
figure([[-.092,1.573],[-.148,1.513],[-.153,1.478],[-.181,1.45],[-.147,1.416],[-.142,1.365],[-.094,1.352],[-.098,1.299],[.068,1.29],[.089,1.42],[.088,1.513],[.037,1.571]],'d6ac80',{angle:0});
figure([[-.14,1.48],[-.147,1.563],[-.079,1.623],[.033,1.615],[.09,1.56],[.099,1.507],[.007,1.511],[-.061,1.491]],'9f9070',{angle:0});
fsig('d0a775',5.1,[[-.140,1.496,.60],[-.058,1.517,.88],[.042,1.535,.65]]);
fsig('edd0a0',4.9,[[-.106,1.379,.18],[-.062,1.371,.88],[.028,1.391,.27]],{opacity:.96});
fsig('b85d4e',6.0,[[-.147,1.293,.53],[-.018,1.269,.96],[.139,1.232,.67]],{opacity:1});
fsig('d0a070',2.3,[[-.08,1.226,.489],[-.059,1.08,.82],[-.046,.922,.62],[-.038,.808,.38]]);
fsig('805f51',2.1,[[.149,1.075,.38],[.14,.937,.92],[.092,.848,.32]]);
beam2(-3.70,-3.42,.261,.555,9.79,9.98,['9e7654','ad8057','c2996d']);
lp('7c694e',3.2,[[-3.645,.557,9.80],[-3.622,.616,9.80],[-3.490,.615,9.80],[-3.466,.559,9.80]],{smooth:.28});
lp('d9b286',2.1,[[-3.682,.402,9.785,.61],[-3.565,.401,9.786,.85],[-3.431,.402,9.785,.61]],{opacity:.91});
layer('posts','柱の明暗・石の台座');
for(const x of [-7.8,-2.34]){
 for(const z of postZ.slice().reverse()){
  const dist=clamp((z-3.7)/24,0,1);
  beam2(x-.11,x+.11,.27,3.495,z-.11,z+.11,[tintHex('99a898','b2bca9',dist),tintHex('627d7b','a0b1a2',dist*.78),'b6bfaa']);
  beam2(x-.152,x+.152,.256,.473,z-.154,z+.154,['baad94','8b9c91','ccbc9c']);
  beam2(x-.151,x+.151,3.08,3.48,z-.151,z+.151,['a2b09d','718c83','b7bea7']);
  const w=754/z*.019;
  lp('d0c5a2',Math.max(1.8,w*1.30),[[x+.106,3.051,z-.114,.68],[x+.105,2.12,z-.112,.94],[x+.107,.498,z-.115,.58]],{clip:true});
  lp('547772',Math.max(1.1,w),[[x-.103,3.044,z-.113,.64],[x-.108,1.99,z-.115,.9],[x-.108,.5,z-.116,.72]],{clip:true});
  for(const y of [.477,.525,3.092,3.131]) lp('a1a58e',Math.min(3.1,w*1.17),[[x-.11,y,z-.112,.69],[x+.11,y,z-.111,1]],{clip:true});
 }
}
for(const [z,x,c] of [[8.714,-3.74,'8f9376'],[12.479,-3.61,'a9ab88']]){
 const y=z<10?2.63:1.56,H=z<10?3.05:2.16,L=z<10?1.08:.52;
 zp(z-.011,c,[[x,y],[x+L,y],[x+L,H],[x,H]],{thick:41,angle:0});
 zp(z-.014,(z<10?'c7bb9d':'d6c6a0'),[[x+.045,y+.035],[x+L-.046,y+.037],[x+L-.045,H-.041],[x+.047,H-.045]],{thick:25,angle:0});
 for(let j=0;j<(z<10?3:6);j++){
  const a=H-.12-j*.070;
  lp('898b72',1.6,[[x+L*.15,a,z-.016,.55],[x+L*.84,a,z-.017,.98]]);
 }
 if(z<10)for(const s of [x+.12,x+.93]) lp('859587',2.5,[[s,H,z],[s,3.45,z]],{});
}

layer('structural-shadows','接地影・前景の後ろへ');
d.layers.splice(d.layers.findIndex(l=>l.id==='bench'),0,d.layers.pop());
const shadowCol='657e76';
for(const z of [3.66,7.53,11.4,15.27,19.14,23.01,26.88,30.75]){
 const o0=[-2.494,.256,z+.105],o1=[-2.45,.256,z-.112],u0=[-5.08,.256,z+.92],u1=[-4.97,.256,z+.7];
 lp(shadowCol,Math.max(3.4,122/z),[o0,[...mix(o0,u0,.32),.9],[...mix(o0,u0,.72),.66],[...u0,.13]],{clip:true,opacity:.49,taperIn:0,taperOut:31,smooth:0});
 const w=754*.19/z;
 lp('687e74',Math.max(2.6,w*.50),[[-2.489,.259,z+.155,.35],[-2.422,.258,z+.161,.83],[-2.224,.258,z+.158,.60]],{clip:true,opacity:.89});
}
wet('809388',35,'71,567,.15 121,568,.60 167,561,.75 198,550,.51 251,530,.37 286,509,.13',.83);
wet('758a7e',23,'380,474,.11 426,471,.47 463,463,.86 490,462,.62 503,459,.25;464,478,.11 482,473,.75 505,465,.58 537,465,.23',.87);
h('667a74',4.2,'478,462,.1 489,463,.96 513,464,.58 537,465,.44;272,659,.14 297,660,.72 323,659,.64 344,648,.31;105,577,.08 125,578,.84 159,571,.61 179,563,.19',.79);
wet('aa8e70',41,'894,417,.08 969,441,.64 1054,475,.87 1177,508,.71 1323,555,.68 1411,586,.17',.81);
phase('03-forms','03　面と重なりの修正');
layer('stone-course','煉瓦の色差と日の縁');
const stoneShadow='ad7c57',scar='c08860',creamLight='ead2a5';
for(const y of [.67,.94,1.194,1.45,1.71,1.97,2.228,2.486,2.745,3.004]){
 let from=Z0+.036;
 for(const [zz,type] of openings){if(y>(type?.27:1.0)-.085&&y<(type?2.73:2.59)+.085){
  const gap=type?.59:.75;
  if(zz-gap>from)ww(stoneShadow,Math.max(.88,2.45*5.3/from),[[from,y,.86],[(from+zz-gap)/2,y,.76],[zz-gap,y,.58]],{opacity:.79});
  from=zz+gap;
 }}
 if(from<Z1)ww(stoneShadow,Math.max(.9,2.4*5.4/from),[[from,y,.62],[(from+Z1)/2,y,.78],[Z1,y,.55]],{opacity:.77});
}
for(let j=0;j<10;j++)for(let k=0;k<24;k++){
 const z=5.08+k*.493+(j%2)*.25,y=.668+j*.261;
 if(z>=18||openings.some(([zz,t])=>{const apar=t?.618:.758;return z<zz+apar&&z+.455>zz-apar&&y+.25>(t?.19:.9)&&y<(t?2.81:2.67)}))continue;
 const w=Math.max(1.1,2.4*(5.4/z));
 ww(j%3===1?'b28761':'bc906a',w,[[z,y+.020,.46],[z,y+.158,.76],[z,y+.242,.44]],{opacity:.88});
  // Chipped brick lips and a shaded recess share the exact bed-joint coordinates.
  if(z<8.8&&j<9){
   const near=(8.8-z)/3.72,alpha=.38+near*.28;
   if((j+k)%3!==1)ww('a47b5e',w*.74,[[z+.028,y-.006,.51],[z+.118,y-.010,.76],[z+.341,y-.010,.89],[z+.434,y-.005,.3]],{opacity:alpha,taperOut:1.6,smooth:0});
   if((j+k)%3===0)ww('eed0a6',w*.77,[[z+.052,y+.015,.32],[z+.19,y+.017,.91],[z+.34,y+.014,.66],[z+.424,y+.017,.38]],{opacity:.71,taperIn:1.6,taperOut:3,smooth:0});
   if((j*2+k)%5===0){
    const y0=y+.051;
    ww('a7846a',w*.65,[[z+.02,y0-.009,.55],[z+.084,y0,.84],[z+.136,y0+.026,.81]],{opacity:.76,smooth:0});
    ww('ebcfaa',w*.54,[[z+.035,y0+.009,.61],[z+.084,y0+.017,.78],[z+.128,y0+.044,.49]],{opacity:.76,smooth:0});
   }
  }
 if(j<8&&k<10&&(j+k)%3===0){
   ww('e9bf8b',w*1.4,[[z+.045,y+.044,.40],[z+.245,y+.044,.89],[z+.438,y+.046,.46]],{opacity:.95});
 }
}
for(const [z,y,l,col] of [
 [5.1,.78,.37,'bb8058'],[5.37,1.14,.38,'bb885e'],[5.19,1.42,.35,'cb9566'],[5.50,1.66,.40,'e7b581'],
 [5.30,1.928,.31,'b2835d'],[5.20,2.20,.47,'eab381'],[5.51,2.40,.34,'b99066'],[5.19,2.71,.44,'c48860'],
 [5.42,2.945,.34,'c39871'],[6.02,.83,.30,'b58159'],[6.4,.93,.28,'ba8d64'],[6.80,.81,.34,'ca946b'],
 [7.40,2.928,.40,'b99066'],[7.64,2.67,.42,'ba8b61'],[7.9,2.38,.33,'deae7f'],[7.68,1.88,.29,'e4a677'],
 [7.43,1.61,.28,'b58a62'],[8.21,1.39,.40,'c99469'],[8.15,.813,.40,'ba8d61'],[8.52,2.188,.36,'bc8c64'],
 [11.2,2.2,.41,'c3946d'],[11.6,2.88,.45,'bc986d'],[11.7,1.10,.34,'c4966d']]){
 const main=Math.max(2.6,28/z);
 ww(col,main,[[z,y,.25],[z+l*.25,y-.04,.91],[z+l*.68,y-.037,.81],[z+l,y-.025,.23]],{medium:'dry',shape:'oval',aspect:.53,follow:true,taperIn:1.2,taperOut:3,opacity:.84});
 ww('f8d4a0',main*.40,[[z+.06,y+.025,.38],[z+l*.59,y+.026,.89],[z+l*.92,y+.033,.27]],{opacity:.93});
}
// Rain-darkened mortar directly below the most protruding sill. Breaks where the later sill layer sits.
for(const [z,y,length,c] of [[6.22,.810,.24,'a88e73'],[6.44,.798,.22,'a38366'],[6.87,.817,.20,'a68668'],[7.15,.787,.14,'ad9579'],[5.15,.83,.47,'ac9077']]){
 const w=7.5*(6.67/z);
 ww(c,w,[[z,y,.41],[z+.011,y-length*.43,.90],[z+.019,y-length,.29]],{opacity:.54,medium:'watercolor',stamp:16,mix:.22,smooth:.18});
}
for(const [z,t] of openings){
 const half=t?.50:.65,H=t?2.73:2.59,lo=t?.275:1.0, w=Math.min(5.0,30/z);
 for(let j=1;j<15;j++){
  const u=j*Math.PI/15,co=Math.cos(u),si=Math.sin(u);
  const k1=half+.012,k2=half+.109;
  ww(j%3===0?'ae8059':'bd976f',w*.40,[[z+k1*co,H-.255+.271*si,.6],[z+k2*co,H-.255+.348*si,.78]],{opacity:.91});
 }
 ww('f5d5a6',w*.59,[[z+half+.085,lo+.02,.54],[z+half+.085,H-.32,.83],[z+half*.93,H-.22,.38]],{opacity:.97});
}
wet('f2cda0',35,'1311,185,.13 1354,165,.84 1387,160,.16;1274,231,.12 1336,207,.89 1384,203,.14;1152,301,.15 1174,292,.73 1188,282,.23',.73);
dry('f5d2a2',12,'1204,430,.18 1234,435,.89 1261,441,.25;1201,438,.23 1237,445,.72 1284,455,.22;1312,487,.18 1341,499,.82 1366,503,.35;1343,484,.14 1371,496,.79 1386,500,.27',.88);
// Remove the etched-looking window diagonals. Reflected light is repainted as broader isolated colour inside the panes.
layer('wood-finish','木の木口と金具');
d.layers.splice(d.layers.findIndex(l=>l.id==='posts'),0,d.layers.pop());
const woodSt=(c,w,wp,opt={})=>lp(c,w,wp,{taperIn:1.5,taperOut:5,grain:.32,opacity:.88,...opt});
for(const [i,Y] of [.971,1.107,1.241].entries()){
 for(const [j,[z,len]] of [[4.67,.41],[5.19,.62],[6.16,.53],[6.86,.41]].entries()){
  const y=Y+.038+i*.003-(j%2)*.008;
  woodSt('8b634b',2.45,[[Xb-.178,y,z,.28],[Xb-.178,y+.005,z+len*.32,.83],[Xb-.178,y-.002,z+len*.66,.63],[Xb-.178,y+.004,z+len,.23]],{medium:'dry',shape:'oval',aspect:.61,follow:true});
  if(j===i||j===1)woodSt('e0bc8c',1.8,[[Xb-.179,y+.018,z+.024,.27],[Xb-.179,y+.016,z+len*.48,.76],[Xb-.179,y+.018,z+len-.036,.17]]);
 }
 const z=5.18+i*.11,y=Y+.047;
 woodSt('88624a',2.1,[[Xb-.180,y-.012,z-.070,.38],[Xb-.180,y+.004,z-.018,.82],[Xb-.180,y+.007,z+.027,.68],[Xb-.180,y-.006,z+.079,.41]],{smooth:.29});
 for(const z of [4.84,7.21]){
  woodSt('66574c',3.1,[[Xb-.177,Y+.041,z-.01,.81],[Xb-.177,Y+.041,z+.007,.95]],{taperIn:0,taperOut:0});
  woodSt('ceb38e',1.7,[[Xb-.177,Y+.047,z+.002,.69],[Xb-.177,Y+.047,z+.015,.8]],{taperIn:0,taperOut:0});
 }
}
for(const z of [4.82,7.23]){
 // Seat on leg: a short occlusion under the lip, wear on the upper face, one head of a driven fixing.
 woodSt('675745',3.7,[[Xb+.208,.728,z-.031,.38],[Xb+.215,.717,z+.016,.73],[Xb+.258,.712,z+.031,.68]],{smooth:0});
 woodSt('ddb78c',2.3,[[Xb+.237,.782,z-.09,.32],[Xb+.235,.785,z+.05,.90],[Xb+.238,.786,z+.17,.45]],{smooth:0});
 woodSt('65594b',3.1,[[Xb+.233,.800,z-.008,.79],[Xb+.235,.800,z+.011,.91]],{taperIn:0,taperOut:0});
}
// End-grain across the exposed end of the seat, interrupted on the joints between slats.
for(const [x,k] of [[-.21,.03],[-.055,.019],[.10,.028],[.239,.015]]){
 const y=.74+k;
 const z=4.641;
 woodSt('815c43',1.65,[[Xb+x,y,z,.19],[Xb+x+.027,y+.004,z,.66],[Xb+x+.056,y+.006,z,.69],[Xb+x+.075,y+.002,z,.36]],{smooth:.50});
 woodSt('d9b386',1.72,[[Xb+x+.012,y+.012,z,.37],[Xb+x+.039,y+.017,z,.85],[Xb+x+.061,y+.017,z,.51]],{smooth:.41});
}
h('765541',1.9,'119,464,.22 154,460,.79 199,453,.25;112,502,.24 131,500,.87 161,493,.35;166,488,.16 192,483,.81 222,476,.42',.89);
h('d9af78',2.35,'107,416,.23 148,411,.86 183,408,.19;191,407,.16 220,403,.88 259,400,.24;111,438,.26 144,433,.83 183,427,.21;190,426,.19 226,421,.85 260,416,.25;108,458,.24 155,451,.91 201,445,.24;155,491,.16 181,485,.77 203,481,.24',.89);
layer('column-wear','石台の欠けと柱のかすれ');
dry('d8b990',8.8,'273,619,.32 292,619,.84 316,619,.38;271,631,.19 288,631,.68 314,630,.19;333,626,.17 344,620,.71 351,615,.32;275,644,.19 288,647,.71 318,646,.30',.93);
h('7b897a',2.6,'275,634,.20 294,635,.77 314,633,.29;277,639,.24 293,640,.74 308,639,.27;313,645,.26 319,646,.72 324,645,.23',.82);
dry('86a69d',14,'300,82,.14 298,147,.87 299,237,.64 300,330,.43 299,420,.11;301,391,.06 302,453,.88 301,536,.75 301,588,.24',.92);
h('c3b896',4.2,'325,97,.21 327,161,.82 327,278,.45;327,342,.19 326,438,.89 327,551,.48 327,593,.16;284,71,.21 301,71,.85 320,66,.54',.90);
h('5e8076',3.2,'285,86,.27 283,158,.84 283,283,.43;283,331,.19 284,424,.88 284,524,.54;286,563,.18 286,589,.82 310,592,.36',.89);
layer('small-spans','手前石畳と軌道の小さな形');
const railside=(side,c,w,z0,z1)=>{
 for(const y of [.10,.24]){
  lp(c,w,[[side*1.51,y,z0,.76],[side*1.51,y,z1,.63]],{clip:true,opacity:.84});
 }
};
for(const side of [-1,1])for(let j=0;j<17;j++){
 const z=2.18+j*.84;
 const a=side*1.565,b=side*(j<3?2.3:j<7?3.15:3.9);
 const w=Math.max(1.25,7.6/z);
 lp(side>0?'b8a17d':'96a293',w,[[a,.258,z,.95],[b,.258,z,.55]],{clip:true,opacity:.91});
 if(j<7){
  const z2=z+.033;
  lp(side>0?'e9cf9f':'d6d0b1',w*.73,[[a,.261,z2,.84],[b,.261,z2,.66]],{clip:true,opacity:.86});
 }
}
for(const [side,x,z1,z2] of [[1,1.91,1.8,9.2],[1,2.52,1.8,8.8],[1,3.17,2.4,10.4],[1,3.74,3.6,14.8],[-1,1.9,2.08,12.5],[-1,2.52,2.4,9.65],[-1,3.15,2.8,6.1],[-1,3.76,3.12,5.98]]){
 lp(side>0?'b8a27c':'97a597',3.2,[[side*x,.261,z1,.68],[side*x,.262,(z1+z2)/2,.58],[side*x,.262,z2,.28]],{clip:true,opacity:.92});
}
h('deca9d',2.3,'72,684,.21 185,633,.74 243,611,.30;31,788,.16 194,722,.76 250,700,.23;1234,782,.16 1321,801,.70 1399,820,.21;1141,709,.17 1219,727,.72 1287,745,.24',.77);
layer('light','細い架線、風、焦点');
for(const X of [-.2,.22]) edge('788984',3.9,X,4.15,4.23,62,.62);
for(const [x,y,c] of [[821,394,'7b8e69'],[796,359,'c7be96'],[813,370,'e1c799']])f(c,3.1,`${x-1},${y},.5 ${x+1},${y},.92`,.98);
h('efcca0',2.6,'774,356 790,357 825,356;800,382 801,382;777,390 778,390;824,390 826,389;779,311 789,311 791,310;793,309 793,312;795,312 799,308 799,312',.94);
h('3a5960',1.85,'785,352 794,348 798,344;817,351 811,347;793,344 799,344',.9);
h('f0c79b',3.4,'485,351 487,350 491,350 493,354;488,362 487,360 482,359;493,367 498,369 500,371;497,374 500,379 501,387;528,446 529,449 529,453',.91);
h('795e50',2.1,'480,379 482,382 484,389;490,384 493,389 493,398;524,451 529,453 534,453;529,458 537,459 540,458',.9);

layer('observations','窓の丸い縁・人のシルエット・砕けた石');
for(const [z,t] of openings.slice(0,4)){
 const half=t?.50:.65,H=t?2.73:2.59,lo=t?.275:1.0,w=Math.max(3,66/z);
 const arc=(dr,hr)=>Array.from({length:23},(_,j)=>[z+(half+dr)*Math.cos(j/22*Math.PI),H-.255+hr*Math.sin(j/22*Math.PI),.88+.11*Math.sin(j/22*Math.PI)]);
 ww('c09266',w*1.36,arc(.025,.269),{opacity:1,grain:.06});
 ww((z<8?'e6be91':'efd0a0'),w*.81,arc(.093,.315),{opacity:1,grain:.06});
 ww(t?'835f49':'55757b',w*.68,arc(-.059,.184),{opacity:.98,grain:.06});
 ww('d4b184',w*.68,[[z-half-.083,H-.258,.88],[z-half-.083,lo-.039,.81]],{opacity:.99});
 ww((z<8?'e4c495':'efcf9a'),w*.63,[[z+half+.08,H-.257,.81],[z+half+.08,lo-.041,.94]],{opacity:.99});
}
f('a87253',28,'490,374,.22 492,384,.91 493,395,.95 495,405,.73',.99);
f('985e48',19,'481,374,.2 483,388,.87 484,403,.66',.97);
f('c39b74',16,'489,368,.22 496,374,.75 498,385,.89 496,396,.45',.98);
f('6b7772',10,'487,412,.57 489,424,1 487,439,.83 487,451,.45;499,413,.62 499,422,.94 501,438,.72 501,451,.48',.98);
f('52666a',8,'487,451,.28 486,457,1 483,459,.42;501,451,.40 502,457,.86 505,460,.63');
f('c49969',15,'486,350,.44 488,354,1 490,360,.64;483,357,.3 483,359,.57 487,361,.43',.98);
f('a79a74',12,'484,344,.36 488,345,.92 490,350,.65 493,351,.35',.99);
h('e0b887',2.8,'482,355 481,357 484,358;484,361 487,363 489,362;490,367 493,369 496,371;486,372 490,378 492,383;494,387 495,394 497,402;525,445 529,447 534,446',.99);
h('8e453a',6.1,'484,365,.38 489,366,.93 495,369,.69 499,369,.25',.99);
h('c69162',3.7,'489,375 487,383 489,390;501,376 503,382 501,389;486,399 493,402 500,403',.97);
h('6b6253',2.3,'483,354 484,353 486,354;484,360 486,361;479,379 480,388 482,398;484,406 495,408 501,407;521,447 523,453 523,459;533,450 534,454 534,459',.88);
// Warm reflected highlights belong to the side facing the rails, broken by cloth folds.
h('dda778',4.4,'495,371,.3 500,375,.70 503,380,.87 505,387,.42;504,393,.40 505,400,.74 506,407,.32',.96);
h('ebc398',3.6,'489,353,.35 491,355,.77 492,359,.64 491,362,.25;495,368,.33 498,369,.76',.98);
h('d3ad78',3.4,'523,443,.44 528,443,.79 534,443,.8 537,446,.52 539,451,.22',.95);
veil('d9c69e',27,'327,361,.11,.11 328,420,.33,.21 329,485,.58,.31 329,541,.53,.37 330,585,.33,.28',.80);
dry('50746b',9.3,'284,110,.11 286,174,.73 286,220,.58 287,259,.24;285,236,.23 285,300,.75 286,398,.53 286,437,.10;288,445,.14 288,502,.76 287,570,.61 289,594,.22',.9);
dry('a4b7a4',9.1,'306,99,.27 305,157,.79 305,225,.68 306,268,.18;307,276,.22 307,344,.82 308,411,.47 309,434,.16;308,435,.19 309,482,.86 308,545,.61 310,583,.18',.94);
dry('c5c9ab',9.4,'338,120,.28 338,165,.78 339,228,.66 339,263,.14;343,283,.21 343,331,.89 341,405,.55 344,461,.10;341,472,.26 342,521,.83 342,578,.70 342,595,.18',.93);
h('d6c59c',2.9,'333,593 341,593 351,590;278,610 300,612 318,612;346,600 352,598 361,597;285,626 292,628 302,628;314,641 324,643 326,641',.88);
layer('woodland','左の細い枝と遠景の段');
d.layers.splice(d.layers.findIndex(l=>l.id==='bench'),0,d.layers.pop());
wet('aeb4a3',37,'14,365,.12 82,345,.61 107,349,.83 163,332,.73 204,355,.38 234,370,.13;187,368,.09 264,331,.58 297,344,.78 341,357,.32 380,378,.17;336,370,.10 415,350,.66 452,352,.71 491,375,.44 565,385,.12',.73);
wet('a8aa95',23,'14,382,.16 36,375,.69 58,365,.77 89,369,.53 126,364,.21;116,386,.19 137,379,.64 174,357,.84 202,362,.59 231,374,.17;238,389,.11 272,366,.78 293,371,.63 318,377,.33;341,389,.11 365,375,.39 394,372,.77 419,360,.66 438,373,.36;443,383,.14 467,379,.61 495,383,.39 521,390,.22',.80);
wet('c1bda2',17,'28,371,.13 49,365,.75 73,368,.54 97,364,.15;129,373,.12 156,362,.74 168,359,.73 188,366,.18;244,377,.14 262,369,.81 279,370,.48 301,374,.27;376,376,.16 397,369,.69 410,363,.63 425,365,.19',.90);
layer('finish-glints','軒先の反射と鉄・石の仕上げ');
// Roof lighting must sit behind every hanging sign and support.
const edgeGlint=d.layers.pop();
d.layers.splice(d.layers.findIndex(l=>l.id==='canopy')+1,0,edgeGlint);
canopyEdge('c6b791',5.6,3.639,-1.757,2.66);
canopyEdge('68897d',2.7,3.569,-1.746,2.66,21.7);
h('978b75',9.8,'1429,54,.42 1360,86,.93 1270,127,.71 1177,169,.44 1075,219,.17',.95);
h('f2d19b',4.8,'1428,61,.51 1367,91,.9 1282,129,.82 1193,170,.52 1153,194,.17;1149,194,.13 1113,209,.8 1067,231,.72 1007,260,.30',.98);
dry('a98465',8.3,'1370,538,.27 1359,522,.8 1344,518,.42;1370,537,.14 1341,530,.76 1314,522,.47;1340,500,.14 1365,508,.79 1380,510,.44;1291,494,.18 1310,503,.73 1336,510,.51',.9);
h('a6aea0',2.9,'534,882,.54 557,844,.92 589,785,.45;592,779,.18 619,735,.82 672,641,.32;1047,838,.22 1066,876,.94 1086,909,.51;1026,806,.22 1033,824,.86 1044,838,.45',.91);
h('c2b696',5.1,'174,919,.15 234,857,.86 293,804,.74 344,755,.26;358,738,.14 412,688,.85 460,642,.25;1128,650,.19 1186,704,.92 1251,767,.51;1271,788,.19 1329,844,.81 1417,925,.64',.9);
for(const z0 of [6.67,13.21,16.45]){
 const ww0=Math.max(4,94/z0);
 ww('d0ab7f',ww0,[[z0+.77,.929,.73],[z0+.12,.929,.99],[z0-.75,.929,.88]],{opacity:.98});
 ww('e6c596',ww0*.71,[[z0+.73,.973,.76],[z0+.14,.973,.94],[z0-.73,.973,.91]],{opacity:.98});
 ww('aa8d6c',ww0*.23,[[z0+.68,.881,.78],[z0+.12,.881,.92],[z0-.68,.881,.75]],{opacity:.96});
}
layer('focal-accents','朝日の届くわずかな輪郭');
h('f1d4a0',3.5,'757,352,.12 758,361,.69 758,369,.55 759,374,.21;837,316,.18 838,327,.70 838,335,.46',.63);
h('f0ce9b',2.1,'494,372,.35 498,374,.83 500,376,.72;500,389,.37 502,391,.73 502,395,.20',.93);
layer('track-junction','摩耗した頭頂と、側面の赤錆');
for(const x of [-.76,.76]){
 const side=Math.sign(x),polish=x-.013;
 edge('758382',13.6,x,.082,railNear,51,.98);
 edge('b3b8a7',8.6,polish,.102,railNear,47,.99);
 edge(side<0?'ddd3b3':'c3c2a9',3.5,x-.024,.104,railNear,41,.88);
 lp(side<0?'f4dcb0':'e4d0a9',4.7,[[polish,.105,2.13,.34],[polish,.105,2.29,.84],[polish,.105,2.64,.57],[polish,.105,3.14,.16]],{opacity:.86,clip:true,taperIn:4,taperOut:16,smooth:0});
 lp('aa8265',4.2,[[x-side*.017,.063,2.19,.14],[x-side*.017,.063,2.44,.62],[x-side*.017,.063,2.58,.86],[x-side*.017,.063,3.02,.22]],{opacity:.78,clip:true,taperIn:4,taperOut:12,smooth:0});
}
phase('finish','03　素材の接地と朝の反射');

const doc=structuredClone(d);
const previousDoc=JSON.parse(fs.readFileSync('../asa-no-teiryuujo-spatial/strokes.json','utf8'));
const track=v('review/track-checkpoint.json');
const mixed=v('review/material-candidate.json');
function v(f){return JSON.parse(fs.readFileSync(f,'utf8'))}
const bundle={format:'atelier-project',version:1,document:doc,checkpoints:[
{label:'00　前版・朝霧と反射光',document:previousDoc},
{label:'01　軌道の接地',document:track},
{label:'02　木、煉瓦、ガラス',document:mixed},
{label:'03　仕上げ・素材の接地と朝の反射',document:doc}]};
assert(doc.layers.every(l=>l.role==='paint'));assert.deepEqual([doc.width,doc.height],[1440,940]);
B.project(doc).load(bundle);
const pic=B.raster(doc);
savePNG('media/asa-no-teiryuujo-material.png',pic);
const J=(f,x)=>fs.writeFileSync(f,JSON.stringify(x)+'\n');
J('strokes.json',doc);J('media/asa-no-teiryuujo-material-project.json',bundle);
savePNG('review/thumbnail.png',B.raster(doc,{scale:.36}));
function crop(x,y,w,h,img,name){
 const data=new Uint8ClampedArray(w*h*4);for(let j=0;j<h;j++){
  const i=((j+y)*img.width+x)*4;data.set(img.data.subarray(i,i+w*4),j*w*4);
 }
 savePNG('review/'+name+'.png',{width:w,height:h,data});
}
crop(438,658,702,271,pic,'track');
crop(1067,232,330,247,pic,'window');
crop(77,373,362,216,pic,'bench');
const pre=B.raster(previousDoc);
const wPlate=1244,hPlate=503,plate=new Uint8ClampedArray(wPlate*hPlate*4);
for(let i=0;i<plate.length;i+=4){plate[i]=245;plate[i+1]=242;plate[i+2]=234;plate[i+3]=255}
function panel(img,x,y,w,h,X,Y){for(let j=0;j<h;j++){
 const q=((y+j)*img.width+x)*4;
 plate.set(img.data.subarray(q,q+w*4),((Y+j)*wPlate+X)*4);
}}
for(const [idx,img] of [pre,pic].entries()){
 const X=624*idx;
 panel(img,500,658,612,260,X,0);
 panel(img,1054,244,308,230,X,273);
 panel(img,82,381,292,230,X+320,273);
}
savePNG('media/asa-no-teiryuujo-material-compare.png',{width:wPlate,height:hPlate,data:plate});
console.log({strokes:doc.strokes.length,dabs:dabs(doc),layers:doc.layers.length});
