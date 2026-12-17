#!/usr/bin/env node
'use strict';
/* 音がやむところ. A score for pen paths, not an SVG traced or a pixel field.
   All surfaces are made of the same physical mark: a line of finite width. */
const fs=require('node:fs'),A=require('../../atelier/engine.js'),{performance}=require('node:perf_hooks');
const start=performance.now();
const W=1920,H=1280;
const {sin,cos,exp,PI,hypot,abs,min,max,round,floor,sqrt,atan2}=Math;
const color={
 paper:'201a1c',deep:'141619',back:'1a191b',soot:'222023',shadow:'292426',umber:'3a2827',darkwood:'422e2c',walnut:'513731',ebony:'30282a',brown:'614138',iron:'373631',cast:'4a453e',ash:'504945',sienna:'754e3e',tobacco:'86583f',
 chestnut:'926349',oldwood:'a07857',honeywood:'ab8160',oldleaf:'6d674b',stone:'626151',olive:'777256',cedar:'b99169',chip:'b38964',glaze:'9b7556',oak:'937c5c',
 teal:'3e5050',glaucus:'586861',pond:'53625f',brass:'b08858',metal:'987851',antique:'8f6d4b',bronze:'735942',fossil:'645747',etched:'a79572',bleach:'dccba0',
 moss:'677663',silver:'a7a18d',silverlight:'c0b294',pale:'efd5a6',beam:'eed7b2',bone:'f5e5c4',cream:'fae8c0',light:'fff0c7',
 copper:'b77f56',burnish:'c28860',gold:'dcae74',lemon:'e5bc83',fire:'edba80',glow:'f3c992',warmwhite:'ffdfab',orange:'c18654',
 red:'a5584a',plum:'65444a',velvet:'633a3d',sangria:'57343b',wine:'82464a',vermilion:'ac6352',ox:'472e33',ruby:'91544e',
 oldink:'2e362f',ridge:'575046',dust:'c39168',tarnish:'75624f',ashlight:'8d8072',lacquer:'342226',cedarshadow:'4e342a',rust:'9b6047',flint:'67665e'
};
const C=x=>{if(!color[x])throw Error('unknown pigment: '+x);return '#'+color[x]};
const p=A.pen({version:2,title:'音がやむところ',width:W,height:H,paper:C('paper'),ink:C('deep')});
let seed=1214,points=0;const chapters=[];
const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296),R=(a,b)=>a+(b-a)*rnd(),pick=a=>a[floor(rnd()*a.length)];
const mix=(a,b,t)=>a+(b-a)*t,M=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)],cl=(x,a=0,b=1)=>max(a,min(b,x)),S=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const vv=(a,b)=>[b[0]-a[0],b[1]-a[1]],U=([x,y])=>{const n=hypot(x,y)||1;return [x/n,y/n]},times=(x,k)=>[x[0]*k,x[1]*k],plus=(a,b)=>[a[0]+b[0],a[1]+b[1]],off=(x,v,t)=>plus(x,times(v,t)),norm=([x,y])=>[-y,x];
const ri=x=>round(x*1000)/1000;
function chapter(title,s){
 if(chapters.length)chapters.at(-1).to=p.count;
 chapters.push({title,from:p.count+1});seed=s;console.log(title,p.count,points);
}
function z(c,w,q,o=1){
 const pts=q.map(([x,y])=>[ri(cl(x,0,W)),ri(cl(y,0,H))]);
 p.line(pts,ri(cl(w,.15,64)),ri(cl(o,.02,1)),C(c));points+=pts.length;
}
const dot=(c,w,x,y,o=1)=>z(c,w,[[x,y],[x+.006,y]],o);
function cubic(q,t){
 const n=(q.length-2)/6,j=min(n-1,floor(t*n)),i=j*6,s=t*n-j,r=1-s;
 if(!Number.isInteger(n))throw Error('cubic malformed');
 return [0,1].map(k=>q[i+k]*r**3+3*q[i+2+k]*r*r*s+3*q[i+4+k]*r*s*s+q[i+6+k]*s**3);
}
function curve(c,w,path,o=1,n=16){z(c,w,S(n,t=>cubic(path,t)),o)}
function route(c,w,F,o=1,n=14){z(c,w,S(n,F),o)}
function ell(cx,cy,a,b,theta=0){return (t,v=1)=>[cx+v*(a*cos(t)*cos(theta)-b*sin(t)*sin(theta)),cy+v*(a*cos(t)*sin(theta)+b*sin(t)*cos(theta))]}
function arc(c,w,E,a,b,o=1,n=24,v=1){route(c,w,t=>E(mix(a,b,t),v),o,n)}
function box(x,y,u,v){return [[x,y],[u,y],[u,v],[x,v]]}
function hatch(poly,angle,step,choice,{w=[.5,1.6],alpha=[.4,.8],cut=.02,wobble=.6}={}){
 const T=[cos(angle),sin(angle)],N=norm(T);
 const pr=([x,y],[a,b])=>x*a+y*b, pp=poly.map(a=>[pr(a,T),pr(a,N)]),q=pp.map(u=>u[1]);
 for(let u=min(...q)+.3*step;u<max(...q);u+=step){
  const v=u+R(-.29,.29)*step,r=[];
  for(let j=0;j<pp.length;j++){
   const a=pp[j],b=pp[(j+1)%pp.length];
   if((a[1]<=v&&v<b[1])||(b[1]<=v&&v<a[1]))r.push(mix(a[0],b[0],(v-a[1])/(b[1]-a[1])));
  }
  r.sort((a,b)=>a-b);
  for(let j=0;j+1<r.length;j+=2){
   const d=r[j+1]-r[j];if(d<.18)continue;
   const i=r[j]+R(0,d*cut),k=r[j+1]-R(0,d*cut),n=d>220?7:4,q=R(0,6.28);
   const h=route=>plus(times(T,route),times(N,v));
   const cc=typeof choice==='function'?choice(...h((i+k)*.5)):pick(choice);
   route(cc,R(...w),s=>{
    const a=mix(i,k,s),b=v+wobble*sin(PI*s)*sin(2*PI*s+q);
    return plus(times(T,a),times(N,b));
   },R(...alpha),n);
  }
 }
}
function grain(F,n,cc,{w=[.4,2.2],l=[.06,.55],o=[.32,.87],shift=.013,k=6}={}){
 for(let j=0;j<n;j++){
  const d=R(...l),t=R(0,1-d),v=R(.005,.995),a=R(0,5.28);
  route(typeof cc==='function'?cc(t+d*.5,v):pick(cc),R(...w),s=>F(t+s*d,cl(v+shift*sin(s*PI+a)*sin(s*PI))),R(...o),k);
 }
}
function blend(F,n,colors,width,alpha=[.38,.86]){
 for(let i=0;i<n;i++){
  const v=(i+.5)/n,c=typeof colors==='function'?colors(v):pick(colors),f=R(-.01,.01);
  route(c,R(...width),t=>F(t,cl(v+f*sin(t*PI))),R(...alpha),16);
 }
}
function band(top,bottom){return (t,v)=>M(cubic(top,t),cubic(bottom,t),v)};
// Geometric fields, shared by adjacent engravings so their seams meet exactly.
const railTop=[-39,300,350,167,705,130,1092,135,1292,139,1461,128,1731,93];
const railBot=[-49,437,301,303,674,306,1109,280,1407,264,1591,228,1823,194];
const bridge=band(railTop,railBot);
const footTop=[-152,1062,233,1051,709,1104,1114,1214];
const footBot=[-147,1151,246,1147,648,1202,1184,1288];
const foot=band(footTop,footBot);
chapter('暗い木地を起こす',41703);
function luminance(x,y){
 return .75*exp(-(((x-707)/861)**2+((y-538)/626)**2))+.69*exp(-(((x-1435)/405)**2+((y-815)/448)**2));
}
// Broad coloured pencils are used transparently, leaving a toothy paper surface.
for(let i=0;i<226;i++){
 const y=i*(H/226)+R(-1.2,1.2);
 const a=R(0,6.3),jitter=R(-124,128);
 for(let j=0;j<4;j++){
  const x0=j*W/4-R(7,173)+jitter,x1=(j+1)*W/4+R(3,145)+jitter,x=(x0+x1)/2,L=luminance(x,y);
  const ys=(y>717&&j===3)?['ebony','darkwood','cedarshadow','walnut','iron']:['ebony','umber','soot','lacquer','deep'];
  route(pick(ys),R(3.15,9.97),t=>{const x=mix(x0,x1,t);return [x,y+1.90*sin(t*4.9+a)+.91*sin(t*13+a)+7.4*sin(x/360+y/331)]},R(.13,.42)*(.81+L*.19),9);
 }
}
for(let j=0;j<428;j++){
 const x=R(-217,W-20),y=R(237,H+11),d=R(32,550),L=luminance(x,y);
 const ry=R(2,7),rw=R(-.11,.043),a=R(0,6.28);
 const cc=x<1206?['darkwood','walnut','brown','cedarshadow','umber','sienna','ebony']:['ebony','darkwood','brown','cedarshadow','lacquer','walnut','umber','sienna'];
 route(pick(cc),R(.49,2.63),t=>[x+t*d,y+t*d*rw+ry*sin(t*4.78+a)+sin(t*17+a)*.8],R(.16,.65)*cl(L,.09,.91),11);
}
for(let j=0;j<165;j++){
 const x=R(-44,W-20),y=R(322,H-17),L=luminance(x,y);
 if(j%4===0&&x<825)continue;
 route(pick(['oldwood','cedarshadow','sienna','walnut','brown','ash','oak','oldink','glaze']),R(.46,1.63),t=>[x+R(36,36)*t,y-1.03*t+sin(j+6.82*t)*.68],R(.24,.65)*cl(L,.23,.95),9);
}
// Long irregular seams lead toward the loosened copper, not along its curve.
for(const [y,d] of [[421,-15],[563,18],[750,28],[907,15],[1108,48],[1250,58]]){
 const f=t=>[W*t,y-57*t+20*sin(t*2.56)+d*sin(PI*t)+25*t**3];
 route('umber',2.6,f,.87,30);
 route('walnut',1.19,t=>off(f(t),[0,1],1.9),.59,31);
 for(let j=0;j<16;j++){
  const a=R(.05,.98),l=R(.018,.163);
  route(pick(['cedarshadow','oldwood','walnut','brown']),R(.42,1.34),t=>off(f(cl(a+l*t)),[0,1],R(-.85,.85)),R(.27,.53),8);
 }
}
const knots=[[1380,961,1.0],[655,783,.68],[1608,666,.37]];
for(const [x,y,k] of knots){
 for(let j=0;j<31;j++){
  const a=R(1,119)*k,yd=R(1,41)*k,cross=R(-.22,-.09);
  const f=t=>{
   const angle=mix(-2.58,2.92,t),u=cos(angle)*a+.17*a*sin(3*angle)+.031*a*sin(9*angle+j);
   return [x+u,y+sin(angle)*yd*(.29+.73*sin(t*PI)**1.3)+u*cross+sin(t*7+j)*1.2];
  };
  const from=R(0,.57),to=R(.68,1);
  route(pick(['brown','walnut','cedarshadow','sienna','darkwood','ox','tobacco']),R(.36,1.33),t=>f(mix(from,to,t)),R(.15,.64),17);
 }
}

chapter('蓋のすきまから入る光',5502);
const rimOuter=[1193,-54,1461,-13,1732,44,1832,263,1909,453,1906,677,1987,939];
const rimInner=[1331,-35,1531,40,1688,118,1763,332,1855,514,1833,789,1939,1013];
const rim=band(rimOuter,rimInner);
blend(rim,66,v=>pick(v<.43?['deep','back','soot','ebony']:['deep','ebony','iron','ash','soot']),[3.27,8.6],[.73,.99]);
grain(rim,220,(t,v)=>pick(v<.53?['deep','ebony','umber','shadow']:['ash','glaucus','teal','oak','iron','ebony','flint']),{l:[.04,.35],w:[.38,1.8],o:[.24,.69],shift:.044,k:8});
curve('iron',1.75,rimInner,.94,50);
route('ash',1.15,t=>cubic(rimInner,mix(.12,.87,t)),.78,32);
route('tarnish',.79,t=>cubic(rimInner,mix(.168,.49,t)),.88,23);
for(let j=0;j<99;j++){
 const x=R(1053,1819),y=R(64,1026),l=R(21,141);
 if((x>1750&&y<300)||x<1409&&y<164)continue;
 const c=pick(['ash','iron','glaucus','cedarshadow','oak','brown','teal']);
 route(c,R(.36,1.31),t=>[x+t*l,y-.16*l*t+.9*sin(t*6+x)],R(.11,.37),8);
}
// A soft stripe on the case interior. Its edges feather from short, staggered marks.
const vTop=[1389,104,1552,143,1636,246,1701,377];
const vBot=[1447,71,1597,135,1671,244,1740,360];
grain(band(vTop,vBot),160,['teal','glaucus','ash','tarnish','oldleaf','bronze','iron','umber'],
 {w:[.47,2.15],o:[.16,.61],l:[.064,.64],shift:.026,k:7});
const lip=[-49,75,288,9,732,22,1104,-35,1345,-26,1542,8,1660,142];
const lipLower=[-23,146,292,74,764,63,1115,25,1320,15,1495,51,1647,155];
const lipF=band(lip,lipLower);
blend(lipF,37,['deep','ebony','soot','lacquer','shadow'],[4.7,8.1],[.69,.98]);
grain(lipF,110,['deep','ebony','ash','oldink','tarnish','ashlight','shadow'],{w:[.38,1.78],o:[.23,.69],l:[.07,.4],k:7});
curve('ash',2.25,lipLower,.73,47);

chapter('真鍮の歯の並び',46081);
// The cast frame has a dark far shoulder and a lit facet, not a flat bar.
const topShade=(t,v)=>off(bridge(t,v),[0,1],18+24*t);
for(let j=0;j<34;j++){
 const v=(j+.25)/34;
 route(pick(['deep','back','iron','ebony','deep']),R(6.8,14),t=>topShade(t,v),R(.56,.97),24);
}
for(let j=0;j<86;j++){
 const v=(j+.4)/86,base=v<.21?['bronze','tarnish','antique','metal']:v<.54?['bronze','bronze','metal','antique','oldleaf']:v<.76?['tarnish','bronze','fossil','oak','oldleaf']:['fossil','bronze','iron','iron','oldink','oldleaf'];
 route(pick(base),R(2.01,4.47),t=>bridge(t,v),R(.76,.98),29);
 for(let k=0;k<2;k++){
  const a=k?.58+R(-.09,.04):R(.09,.20), l=k?R(.14,.42):R(.28,.55),c=k?pick(['fossil','oldink','tarnish','teal','bronze','iron','oldleaf']):pick(['bronze','brass','antique','etched','gold','ashlight','metal']);
  route(c,R(1.38,3.91),t=>bridge(cl(a+l*t),cl(v+.012*sin(t*6+j))),R(.35,.83),12);
 }
}
grain(bridge,375,(t,v)=>pick(t>.73?['oldleaf','iron','tarnish','ash','flint','ashlight','bronze','metal']:v<.37?['bronze','antique','brass','bone','gold','ashlight','cedar','metal']:['tarnish','bronze','oak','antique','fossil','metal']),{w:[.34,1.71],l:[.029,.31],o:[.36,.93],shift:.024,k:8});
for(let i=0;i<105;i++){
 const t=R(.65,.995),d=R(.049,.224),v=R(.006,.99);
 route(pick(['oldink','iron','flint','fossil','ash','teal','oldleaf','cast']),R(1.65,5.83),u=>bridge(min(1,t+u*d),v+.011*sin(u*PI)*sin(u*6)),R(.26,.69),8);
}
curve('tarnish',1.65,railTop,.83,53);
route('glaze',1.37,t=>bridge(.033+.628*t,.055),.86,43);
route('brass',1.03,t=>bridge(.19+.397*t,.111),.86,45);
route('deep',4.95,t=>bridge(t,.993),.95,52);
route('bronze',2.46,t=>bridge(t,.916),.94,49);
route('oldleaf',1.01,t=>bridge(t,.962),.84,47);
for(let j=0;j<245;j++){
 const t=R(.019,.987),v=R(.105,.86),a=bridge(t,v);
 const pal=(t>.69?v>.34?['deep','teal','flint','oldleaf','ash','tarnish']:['cast','bronze','glaucus','oldleaf','moss']:['oldink','tarnish','brass','metal','oldleaf','tobacco','teal','ashlight','antique','dust']);
 dot(pick(pal),R(.38,2.96),...a,R(.27,.81));
 if(j%5===0&&t<.69)dot('gold',R(.36,.85),a[0]-.71,a[1]-.88,R(.44,.78));
}
// The frame disappears into its shoulder under the lid, then turns dark.
const seatTop=[1574,119,1659,109,1708,95,1750,89,1794,94,1814,155,1825,195];
const seatBottom=[1571,151,1667,154,1720,154,1747,169,1789,179,1814,204,1847,230];
const seat=band(seatTop,seatBottom);
blend(seat,32,['iron','cast','iron','ash','back','iron','oldink'],[2.1,4.35],[.85,.99]);
grain(seat,96,['flint','teal','metal','ash','fossil','back','shadow','ridge'],{w:[.39,1.78],l:[.047,.527],o:[.42,.85],k:6});
curve('cast',1.19,seatTop,.88,36);
curve('deep',2.77,seatBottom,.91,44);
route('ash',.91,t=>seat(.08+t*.54,.11),.71,23);
function screw(g,a,b,rot,dim=false){
 const [x,y]=g,E=ell(x,y,a,b,rot);
 for(let i=5;i>=1;i--)arc(dim?'iron':'deep',a*.25,E,-PI,PI,.92,18,i*.19);
 arc(dim?'tarnish':'brass',max(.62,a*.105),E,-2.8,.91,.82,18);
 arc(dim?'iron':'teal',max(.65,a*.091),E,.75,2.9,.86,18);
 const i=E(-2.66,.7),j=E(.49,.7);
 z('deep',max(.63,a*.105),[i,j],.87);z(dim?'fossil':'etched',.54,[[i[0],i[1]-1],[j[0],j[1]-1]],.79);
}
for(const [t,v,a,b] of [[.113,.23,13,8.5],[.301,.24,12,7.7],[.48,.28,11.5,8.7],[.581,.68,14.2,10.6],[.648,.24,13,9],[.773,.49,16,11.2],[.845,.24,14.7,9.9],[.902,.68,12.4,7.5],[.955,.54,10,8]]){
 screw(bridge(t,v),a,b,-.25,t>.69)
}
screw(seat(.735,.456),14.5,9.6,-.23,true);
screw(seat(.36,.45),11.3,6.8,-.25,true);
const lipArc=(t,v)=>bridge(mix(.588,.879,t),.066+v*.462);
for(let j=0;j<64;j++){
 const t=R(.017,.957),v=R(.021,.978),d=R(.018,.072);const g=lipArc(t,v);
 route(pick(['teal','ash','glaucus','moss','oldleaf','bronze','flint']),R(.43,2.17),s=>lipArc(cl(t+d*s),cl(v+.04*sin(s*PI))),R(.36,.71),5);
 if(j%3===0)dot('oldleaf',R(.49,1.43),...g,.71);
}
// Cabinetmaker's faint stamped flourishes. They are interrupted by tarnish.
const sig=(t,v)=>bridge(mix(.75,.901,t),mix(.22,.49,v));
for(const [a,c] of [[.04,'oldleaf'],[.72,'fossil']]){
 const poly=[[a,.72],[a+.064,.36],[a+.128,.72],[a+.109,.62],[a+.029,.62],[a,.72]];
 z(c,.81,poly.map(q=>sig(...q)),.8);
}
route('fossil',.95,t=>sig(.14+.43*t,.68-.23*sin(PI*t)),.71,14);
route('tarnish',.86,t=>sig(.24+.53*t,.81+.06*sin(4*PI*t)),.68,18);

chapter('張力を受ける小さな柱',517911);
const AN=t=>bridge(mix(.035,.548,t),.706);
const EN=t=>foot(mix(.026,.957,t),.423);
const looseAnchor=bridge(.567,.715);
const pins=[];
function pin(x,y,slant,dim=false,missing=false){
 const r=dim?6.5:7.2;
 const recess=ell(x,y,r*1.3,5.9,slant),cap=ell(x+3,y-13,r*.84,5.2,slant);
 for(let j=6;j>=1;j--)arc('deep',1.7,recess,-PI,PI,dim?.72:.92,19,j*.16);
 arc(dim?'antique':'gold',.95,recess,-2.96,-.07,.88,20);
 arc('oldink',1.08,recess,.06,3.2,.77,17);
 if(missing){arc('burnish',1.42,recess,-2,.9,.95,21,.77);return}
 for(let j=0;j<=10;j++){
  const t=j/10-.5;
  z(j>6&&j<9?(dim?'tarnish':'silverlight'):pick(['iron','shadow','ash','ridge','tarnish','ebony']),R(.62,1.45),[[x+t*r*1.6,y+1],[x+3+t*r*1.56,y-13.5]],.92);
 }
 for(let j=6;j>=1;j--)arc(dim?'iron':'ash',1.7,cap,-PI,PI,dim?.84:.94,16,j*.16);
 arc(dim?'bronze':'silver',1.28,cap,-2.61,.9,.94,23);
 arc('deep',.96,cap,.8,3.65,.9,21);
 z('iron',.67,[[x-.7,y-12],[x+6.3,y-14.2]],.93);
 for(let j=0;j<4;j++){
  const k=j*1.97-5.21;
  curve(j===1?'brass':pick(['bronze','rust','ash','cedar','tarnish']),.78,
    [x-r*.57,y+k-.51,x-r*.31,y+k+1.52,x+r*.34,y+k+1.97,x+r*.82,y+k-.19],dim?.70:.87,7);
 }
}
for(let i=0;i<37;i++){
 const t=(i+.3)/37, g=AN(t);pins.push(g);
 pin(...g,-.21,t>.73);
}
pin(...looseAnchor,-.21,false,true);
const felt=(t,v)=>off(bridge(mix(.001,.557,t),.868+v*.064),[.12,1],1+2*sin(t*3.17));
blend(felt,13,['velvet','ox','wine','rust','sangria','ox'],[1.51,3.5],[.82,.99]);
grain(felt,99,['ruby','red','sangria','ox','brown','rust'],{w:[.47,1.62],o:[.45,.93],l:[.012,.069],shift:.064,k:4});
for(let j=0;j<100;j++){
 const t=R(.02,.99),v=R(.71,1),g=felt(t,v);
 z(pick(['ox','velvet','ruby','rust','tobacco']),R(.31,.83),[g,[g[0]-R(0,1.71),g[1]+R(1,5.01)]],R(.31,.85));
}

chapter('響板の遠い端',3072);
const footGrain=(t,v)=>foot(t,v);
for(let j=0;j<38;j++){
 const v=(j+.4)/38;
 route(pick(v<.33?['brown','oldwood','walnut','cedarshadow','tobacco']:['umber','darkwood','ebony','shadow','walnut']),R(2.49,5.75),t=>foot(t,v),R(.78,.99),33);
}
grain(footGrain,156,['walnut','ash','sienna','oldwood','cedar','oak','brown','oldleaf','shadow'],
 {l:[.064,.435],w:[.46,2.01],o:[.25,.78],shift:.066,k:8});
curve('ebony',5.39,footBot,.95,47);curve('glaze',1.66,footTop,.84,41);
route('tarnish',.92,t=>foot(t,.122),.74,44);
for(let j=0;j<15;j++){
 const t=(j+.4)/15,d=foot(t,.73);
 screw(d,6.7,3.7,.17,true);
}
const damp=(t,v)=>{
 const a=foot(mix(.065,.969,t),.179);
 return [a[0]+v*3,a[1]-v*28];
};
blend(damp,22,['ox','velvet','wine','velvet','plum','sangria','ruby'],[1.64,3.4],[.72,.99]);
grain(damp,101,['rust','ruby','wine','red','sangria','tobacco','red'],{w:[.49,1.62],l:[.015,.079],o:[.43,.83],shift:.14,k:4});

chapter('まだ鳴りうる列',4189);
const intact=[];
function wrap(a,b,w,i){
 const D=U(vv(a,b)),V=norm(D);const F=(t,s=0)=>off(M(a,b,t),V,s*w*.5);
 const dim=.34+.46*exp(-(((i-18)/13.7)**2)),c=(i%6===2||i%6===4)?'burnish':'copper';
 if(i%2===0||i>31){
  const shade=t=>off(F(t),[.91,.37],2.2+(9.5-5*i/37)*sin(PI*t)**1.24);
  route('deep',w*.77,t=>shade(.08+t*.88),.48,11);
  route('ebony',w*.83,t=>off(shade(.10+t*.80),[.43,1],1.05),.28,12);
 }
 // The stout bass wires are dark on the side away from the lid.
 route('deep',w+2.41,t=>F(t,.17),.96,4);
 route(i%5===0?'rust':'cedarshadow',w*.98,t=>F(t,.02),.98,4);
 route(c,w*.61,t=>F(t,-.248),dim*.88,4);
 route('metal',w*.34,t=>F(t,.425),dim*.68,4);
 route(i%3===0?'gold':'copper',max(.42,w*.137),t=>F(t,-.37),dim,6);
 for(let j=0;j<10;j++){
  const ll=R(.027,.202),t=R(.016,.987-ll),s=R(-.54,-.26);
  route(pick(['gold','copper','orange','bronze','glaze','lemon']),R(.35,max(.67,w*.32)),u=>F(t+ll*u,s+.071*sin(PI*u)),R(.39,.87)*dim,6);
 }
 const count=i<11?31:i<22?17:10;
 // Among the few lit wires, the copper winding has a spiral, not a dashed highlight.
 for(let j=0;j<count;j++){
  const t=.19+j/count*.79+R(-.006,.006),s=R(-.85,.01);
  const span=R(.0026,.0067);
  route(pick(['bronze','metal','gold','burnish','tarnish','rust']),R(.30,max(.63,w*.142)),u=>F(cl(t+u*span),s+u*.72+.17*sin(PI*u)),R(.36,.83)*dim,3);
 }
 const end=F(.996);
 z('deep',w*.56,[off(end,V,-w*.44),off(end,V,w*.18)],.86);
 dot(i%2?'glaze':'tarnish',w*.62,...end,.88);
}
for(let i=0;i<37;i++){
 const t=(i+.3)/37,q=pins[i];
 const a=off(q,[-.23,1],.2*i),b=EN(t);
 wrap(a,b,mix(4.55,2.24,t),i);
 intact.push([a,b]);
}
// A second group of fine wires remains only half legible in the dark behind,
// deliberately less exacting than the line that has let go.
for(let i=0;i<6;i++){
 const t=(i+.3)/6, a=bridge(.008+t*.122,.344), b=foot(.033+t*.19,.743);
 const c=pick(['iron','burnish','bronze','metal','walnut']);
 z(c,R(.72,1.34),[a,b],R(.33,.56));
}
for(let j=0;j<102;j++){
 const idx=floor(R(0,26)),[a,b]=intact[idx],t=R(.16,.957),d=R(.004,.023),q=M(a,b,t);
 route(pick(['dust','bronze','gold','copper','orange']),R(.31,1.27),u=>off(M(a,b,min(1,t+u*d)),[1,0],.19*sin(u*PI)),R(.25,.83),3);
 if(j%11===0)dot('gold',R(.50,1.21),...q,R(.67,.91));
}

chapter('何も弾かない掌',1372);
// Patches of dull shellac. They let the loose end sit on a tangible surface.
const Z=[[1080,684,197,172],[1529,779,224,147],[1606,953,131,108]];
for(const [x,y,rx,ry] of Z){
 for(let j=0;j<71;j++){
  const t=R(0,2*PI),r=sqrt(R(.004,1)),a=x+rx*r*cos(t),b=y+ry*r*sin(t),l=R(3,94);
  const v=R(-.09,.08);
  route(pick(['oldwood','darkwood','sienna','rust','walnut','brown','cedarshadow','oak']),R(.37,1.85),t=>[a+t*l,b+v*t*l+1.4*sin(t*5.3+j)*sin(PI*t)],R(.10,.44),7);
 }
}
for(let i=0;i<89;i++){
 const x=R(1010,1710),y=R(459,1131);
 if(x<1330&&hypot(...vv([x,y],[1220,813]))>210)continue;
 dot(pick(['tarnish','bronze','tobacco','ox','cedarshadow','rust','sienna','oldwood']),R(.34,2.21),x,y,R(.24,.64));
}
const nick1=[1460,880,1477,898,1496,901,1532,894,1543,892,1560,896,1585,896];
curve('shadow',1.65,nick1,.86,20);
curve('sienna',.82,nick1.map((x,i)=>x+(i%2?.97:0)),.73,25);
const nick2=[1302,991,1322,974,1371,976,1392,974,1415,972,1459,971,1493,962];
curve('shadow',1.02,nick2,.89,25);
curve('cedarshadow',.78,nick2.map((x,i)=>x+(i%2?1.1:0)),.84,25);
for(let j=0;j<13;j++){
 const a=R(.11,.86),s=R(.024,.098),m=R(.6,3.2);
 route(pick(['brown','walnut','sienna','tobacco']),R(.43,1.46),t=>off(cubic(nick2,cl(a+t*s)),[0,1],m),R(.42,.78),5);
}

chapter('外れた一本',78209);
const loose=[
 looseAnchor[0]+.2,looseAnchor[1]+1,
 looseAnchor[0]-12,looseAnchor[1]+96,1104,510,1187,618,
 1294,757,1516,610,1610,753,
 1654,820,1631,879,1539,899,
 1514,903,1488,902,1465,891
];
function F(t,v=0,scale=1){
 const g=cubic(loose,cl(t)),w=U(vv(cubic(loose,cl(t-.0006)),cubic(loose,cl(t+.0006))));
 const N=norm(w);return off(g,N,v*scale);
}
function height(t){return 6+30*sin(PI*t)**1.73+47*exp(-(((t-.39)/.24)**2))}
for(let j=0;j<14;j++){
 const d=(j-7)/7;
 route(pick(['deep','ebony','soot','back','darkwood']),R(1.4,5.94),t=>{
  const g=F(t,d*2.6);return [g[0]+height(t)*.37,g[1]+height(t)*.55];
 },R(.08,.33),47);
}
route('deep',2.7,t=>{
 const q=F(t),d=height(t);return [q[0]+d*.37,q[1]+d*.55]
},.68,74);
for(let j=0;j<27;j++){
 const a=R(.641,.988),b=R(.007,.041),s=R(1.55,2.76);
 route(pick(['sienna','walnut','oldwood','umber','tobacco']),R(.33,.68),t=>{
  const v=cl(a+b*t),q=F(v),h=height(v);
  return [q[0]+h*.8+s*.6,q[1]+h*.93+s+sin(t*4+j)*1.3];
 },R(.12,.49),6);
}
// The underside is dark copper. The light curls around the top-facing side.
route('deep',6.25,t=>F(t,.22),.92,104);
route('velvet',5.3,t=>F(t,.26),.98,104);
route('rust',4.52,t=>F(t),.99,104);
route('burnish',3.3,t=>F(t,-.28),.99,104);
route('gold',1.65,t=>F(t,-.78),.94,104);
route('brass',1.28,t=>F(t,1.04),.81,104);
for(let j=0;j<91;j++){
 const a=R(.032,.98),span=R(.007,.077),s=R(-1.72,-.62);
 const c=pick(a<.37?['oldwood','metal','gold','lemon','orange']:['copper','gold','fire','warmwhite','lemon','glow','bone']);
 route(c,R(.31,1.53),t=>F(cl(a+t*span),s+.1*sin(t*PI)),R(.34,.94),7);
}
for(let j=0;j<141;j++){
 const a=.023+j/141*.96;
 const w=(a>.41?1.09:.83)*R(.39,1.11),v=R(.7,1.66);
 route(pick(['orange','oldwood','rust','glow','brass','lemon','glaze','light']),R(.34,.91),t=>F(cl(a+t*.00313),-v+t*2.63),R(.31,.88)*w,3);
}
for(let j=0;j<49;j++){
 const a=R(.037,.971),g=F(a,R(-1.44,1.49));
 dot(pick(['warmwhite','glow','oldwood','silverlight','antique','copper','rust']),R(.39,1.17),...g,R(.42,.92))
}
const e=F(1);
curve('bronze',1.46,[...F(.993,.42),e[0]-2.2,e[1]-.18,e[0]-7,e[1]+1.2,e[0]-8.8,e[1]+.87],.92,9);
curve('pale',1.02,[...F(.993,-.41),e[0]-1.17,e[1]-1.16,e[0]-4.43,e[1]-2.53,e[0]-8.33,e[1]-5.17],.94,10);
dot('light',1.11,e[0]-8.37,e[1]-5.21,.87);

chapter('音がやむところ',327);
for(const [a,b,c,w,o] of [[.255,.281,'pale',.71,.76],[.422,.457,'warmwhite',.86,.91],[.568,.614,'lemon',1.05,.87],[.757,.789,'warmwhite',.86,.87],[.853,.891,'glow',.9,.96],[.934,.968,'pale',.87,.94]]){
 route(c,w,t=>F(mix(a,b,t),-1.39-.12*sin(t*PI)),o,19);
}
// Final dust beside, but never touching, the unbound tip.
for(let j=0;j<10;j++){
 const a=R(0,2*PI),r=R(7.1,57);
 dot(pick(['cedar','oldwood','dust','ashlight']),R(.37,.94),e[0]+r*cos(a),e[1]+r*.36*sin(a),R(.36,.68));
}
chapters.at(-1).to=p.count;
const page=p.snapshot();A.validate(page);
if(points>100000||p.count>8192)throw Error('engine limits');
fs.writeFileSync('strokes.json',A.serialize(page));
fs.writeFileSync('chapters.json',JSON.stringify(chapters,null,2)+'\n');
fs.mkdirSync('review',{recursive:true});
fs.writeFileSync('review/final.svg',A.svg(page));
console.log(JSON.stringify({title:page.title,width:W,height:H,strokes:p.count,points,colors:new Set(page.strokes.map(s=>s.color)).size,chapters:chapters.length,seconds:A.timing(page).duration/1000,buildMs:round(performance.now()-start)}));
