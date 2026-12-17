#!/usr/bin/env node
'use strict';
/* 葉の中の空 — the paper and individually drawn paths. */
const fs=require('node:fs'),A=require('../../atelier/engine.js');
const W=1140,H=1440,{sin,cos,PI,min,max,hypot,sqrt,exp,abs,round,floor}=Math;
const K={
 paper:'263332',night:'21302f',pine:'2a3936',moss:'38463c',fern:'415145',sage:'4d5647',
 fog:'4a5951',petrol:'304540',slate:'384b48',sedge:'565b47',charcoal:'2a2d29',deep:'292b25',loden:'444635',
 clay:'784c34',oxide:'824b32',rust:'995534',rustdark:'683b2e',ox:'8c442c',copper:'ac6540',
 sienna:'ad703d',umber:'715638',auburn:'9a6241',cedar:'b27a50',bronze:'9e7649',
 amber:'c7894d',oldgold:'d1a062',wheat:'d2ac70',straw:'d2b581',honey:'e1b06b',
 ecru:'dbbc85',gold:'e7bd77',peach:'e7c184',pale:'ead0a2',saffron:'e5b86b',
 cream:'f4dfaa',silk:'f4deb7',ivory:'faeac6',chalk:'e8d7b8',dust:'c5b28c',
 taupe:'95866a',stain:'a5845f',shadow:'534533',broken:'a68b64',faded:'b99a6b',shade:'554e39',
 dry:'876e50',warm:'b5865d',oldrose:'9e715e',rose:'b7795b',clove:'6b4933',redwood:'9f5235',ochre:'bb8450',toffee:'be8d51',sepia:'93623e',dried:'a06441',peel:'bc7948',inlet:'505443',olive:'6d7253'
};
const C=x=>{if(!K[x])throw Error('pigment '+x);return '#'+K[x]};
const p=A.pen({version:2,title:'葉の中の空',width:W,height:H,paper:C('paper'),ink:C('umber')});
let state=1031677,points=0;const chapters=[];
const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296),R=(a,b)=>a+(b-a)*rng(),any=a=>a[floor(rng()*a.length)];
const cl=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t,M=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)],S=(n,F)=>Array.from({length:n+1},(_,i)=>F(i/n)),n3=v=>round(v*1000)/1000;
function chapter(title,seed){
 if(chapters.length)chapters.at(-1).to=p.count;
 chapters.push({title,from:p.count+1});state=seed;
}
function val(c,w,pts,a=1){
 const v=pts.map(([x,y])=>[n3(cl(x,0,W)),n3(cl(y,0,H))]);p.line(v,n3(cl(w,.15,64)),n3(cl(a,.02,1)),C(c));points+=v.length;
}
const draw=(c,w,F,a=1,n=17)=>val(c,w,S(n,F),a);
const dot=(c,w,x,y,a=1)=>val(c,w,[[x,y],[x+.009,y]],a);
function cubic(q,t){
 const n=(q.length-2)/6;
 if(!Number.isInteger(n))throw Error('non-cubic');
 const j=min(n-1,floor(t*n)),i=j*6,b=t*n-j,a=1-b;
 return [0,1].map(k=>q[i+k]*a**3+3*q[i+2+k]*a*a*b+3*q[i+4+k]*a*b*b+q[i+6+k]*b**3);
}
const bez=(c,w,q,o=1,n=28)=>draw(c,w,t=>cubic(q,t),o,n);
const root=[553,923];
const rim=[190,818,162,795,143,744,168,690,190,631,189,539,235,484,274,427,341,353,417,342,467,331,509,337,524,361,544,382,548,426,582,400,633,361,666,314,705,316,770,319,830,359,859,418,896,471,915,504,908,557,901,612,878,646,831,683,792,716,750,739,699,757];
const rimP=s=>{
 const p=cubic(rim,s),t=sin(PI*s)**.34;
 const d=(1.58*sin(s*271)+1.12*sin(s*417)+3.4*sin(s*63)*sin(s*23))*t;
 return [p[0]+1.05*d*cos(s*7.5),p[1]+d*-.84+.88*sin(s*731)*t];
};
function leaf(t,s){
 const P=rimP(cl(s)),bend=sin(PI*t);
 const x=mix(root[0],P[0],t)+27*bend*sin(.34+s*4.91)+4.3*sin(t*9+s*5)*bend;
 const y=mix(root[1],P[1],t)+25*bend*cos(s*6.52+.4)+2.6*sin(t*17+s*13)*bend;
 return [x,y];
}
const holes=[
 // Units are s across the fan, t along its growth.
 [.143,.861,.013,.062],
 [.237,.938,.021,.095],
 [.306,.782,.010,.059],
 [.407,.911,.017,.075],
 [.451,.682,.014,.094],
 [.549,.825,.030,.119],
 [.626,.957,.040,.095],
 [.674,.706,.030,.102],
 [.742,.848,.048,.116],
 [.803,.593,.033,.113],
 [.854,.94,.046,.099],
 [.927,.802,.037,.103]
];
function aloft(t,s){
 const f=s>.54?cl((s-.54)/.44):0;
 const wave=.051*sin(28.2*s+1.38)+.044*sin(56*s+13*t)+.012*sin(176*s+27*t);
 const edge=.998-.122*f-.057*f*sin(s*28-t*9)+wave*.53;
 if(t>edge)return false;
 for(const [x,y,rx,ry] of holes){
  if(abs(s-x)>1.29*rx||abs(t-y)>1.31*ry)continue;
  const n=(s-x)/rx,d=(t-y)/ry;
  if(n*n+d*d<1+.20*sin(168*s+54*t)+.090*sin(535*s-172*t))return false;
 }
 return true;
}
// The cutwork is drawn in separate short paths. Transparent areas are
// reserved at composition time; nothing is erased or painted over.
function dry(c,w,F,o=1,n=46,criterion=aloft){
 let pts=[];
 for(let j=0;j<=n;j++){
  const [t,s]=F(j/n);
  if(criterion(t,s))pts.push(leaf(t,s));
  else{if(pts.length>1)val(c,w,pts,o);pts=[]}
 }
 if(pts.length>1)val(c,w,pts,o);
}
function glaze(t,sation){
 const s=sation;
 const patch=exp(-(((s-.245)/.298)**2+((t-.72)/.46)**2));
 const red=exp(-(((s-.187-.13*t)/.165)**2+((t-.566)/.265)**2));
 const cinnamon=exp(-(((s-.485)/.163)**2+((t-.908)/.21)**2));
 const shadow=exp(-(((s-.628)/.294)**2+((t-.39)/.29)**2));
 if(t<.18)return any(['rustdark','clay','shadow','sienna','oxide','bronze','dry']);
 if(red>.65)return any(['copper','rust','amber','sienna','oxide','oldrose','umber','copper','auburn','cedar']);
 if(cinnamon>.61)return any(['honey','gold','amber','wheat','saffron','oldgold','sienna']);
 if(shadow>.71)return any(['clay','cedar','sienna','copper','dry','bronze','umber','stain']);
 if(t>.84&&s>.51)return any(['amber','wheat','saffron','ecru','pale','oldgold','dust','copper','honey']);
 if(patch>.55)return any(['amber','honey','sienna','copper','cedar','oldgold','bronze','auburn']);
 return any(['bronze','amber','cedar','wheat','rust','stain','dry','oldgold','sienna','auburn']);
}

chapter('光のないところ',2881);
for(let j=0;j<233;j++){
 const x=R(-160,1140),y=R(-8,1447),l=R(29,453),a=R(0,6.283);
 const m=.18+.64*exp(-(((x-741)/678)**2+((y-469)/751)**2));
 const c=any(x<648?['night','pine','paper','petrol','charcoal','slate','loden']:['pine','fern','moss','petrol','sage','sedge','fog','slate','paper']);
 draw(c,R(.47,5.51),t=>[x+l*t,y-.103*l*t+1.7*sin(5.78*t+a)+.7*sin(t*16+a)],R(.12,.38)*m,10);
}
for(let j=0;j<146;j++){
 const x=R(-15,1141),y=R(1,1440),l=R(1,62),m=.68*exp(-(((x-800)/625)**2+((y-503)/565)**2));
 const c=any(['moss','fern','sage','fog','petrol','charcoal','pine','slate','sedge']);
 draw(c,R(.46,2.65),t=>[x+l*t,y-l*.08*t+.89*sin(t*7+j)],R(.12,.56)*m,5);
}
for(let j=0;j<117;j++){
 const x=R(13,1127),y=R(10,1400);
 const a=.61*exp(-(((x-730)/620)**2+((y-514)/510)**2));
 dot(any(['fern','moss','sedge','slate','sage','loden','shadow','shade']),R(.46,1.82),x,y,R(.17,.51)*a);
}

chapter('重さを覚えている茎',5609);
const stem=[326,1242,335,1179,380,1123,426,1094,472,1065,489,1011,518,972,534,950,549,938,553,923];
const stemS=(t,s)=>{
 const b=cubic(stem,t),a=cubic(stem,cl(t-.002)),c=cubic(stem,cl(t+.002)),d=hypot(c[0]-a[0],c[1]-a[1])||1;
 const w=2+5.99*t**.77+1.7*exp(-(((t-.43)/.24)**2));
 return [b[0]-(c[1]-a[1])*w*s/d,b[1]+(c[0]-a[0])*w*s/d];
};
for(let j=0;j<23;j++){
 const s=-1+(j+.3)/23*2;
 draw(any(s<-.21?['umber','shadow','rustdark','clay','dry','auburn']:['bronze','sienna','warm','oldgold','amber','faded']),R(.87,2.36),
  t=>stemS(t,s+.022*sin(t*6+j)),R(.72,.97),65);
}
for(let j=0;j<81;j++){
 const t=R(.012,.984),l=R(.018,.115),s=R(-.938,.93);
 draw(any(s<0?['clay','rustdark','shade','shadow','cedar','sienna']:['bronze','dust','warm','amber','taupe','pale','faded']),R(.39,1.51),
  a=>stemS(cl(t+l*a),cl(s+.021*sin(PI*a+j),-1,1)),R(.5,.95),8);
}
draw('umber',1.4,t=>stemS(t,-.994),.93,66);
draw('oldgold',1.68,t=>stemS(t,.673),.93,65);
draw('wheat',.85,t=>stemS(mix(.151,.833,t),.844+.031*sin(t*15)),.91,43);
draw('pale',.61,t=>stemS(mix(.586,.854,t),.751),.91,33);
dot('oxide',2.23,...stemS(.019,.2),.95);

chapter('残っている金色',34861);
function membrane(t,s){
 const u=(s-.241-.023*sin(t*8.11))/.246,v=(t-.558-.047*sin(s*10.12))/.462;
 const edge=1.0+.205*sin(s*46+t*16)+.091*sin(s*111+t*73);
 return u*u+v*v<edge&&aloft(t,s);
}
function softPigment(t,s){
 if(t>.761)return any(['peel','amber','toffee','ochre','oldgold','sienna','dried','cedar']);
 const ember=exp(-(((s-.27)/.153)**2+((t-.49)/.199)**2));
 return any(t<.3?['oxide','clove','rustdark','sepia','umber','oxide']:ember>.56?['rust','dried','redwood','sepia','rust','copper','oxide','dried']:['sepia','dried','clay','sienna','copper','cedar','clove','ochre']);
}
for(let j=0;j<125;j++){
 const s=(j+.36)/125*.515,ph=R(0,6.28);
 for(let k=0;k<3;k++){
  const a=max(.071,k/3+R(-.14,.065)),b=min(.992,(k+1)/3+R(-.061,.102));
  const dark=softPigment(.5*(a+b),s);
  dry(dark,R(2.41,5.68),t=>[mix(a,b,t),cl(s+.006*sin(t*6.2+ph)*sin(t*PI))],R(.59,.88),36,membrane);
 }
}
for(let j=0;j<112;j++){
 const b=R(.026,.472),a=R(.217,.831),c=R(.012,.069),g=R(.035,.161);
 dry(softPigment(a,b),R(.42,2.12),t=>[cl(a+g*t+.016*sin(t*4+j)),cl(b+c*t)],R(.21,.62),15,membrane);
}

for(let j=0;j<194;j++){
 const s=(j+.4)/194,b=R(.02,.128),e=R(.655,1.002),k=R(0,6.28);
 for(let q=0;q<2;q++){
  const u=mix(b,e,q*.474+R(0,.11)),v=mix(b,e,(q+1)*.5+R(-.086,.103)),a=R(.47,.88);
  const thick=mix(R(1.45,3.61),R(1.80,4.38),sin(PI*s)**.73)*(s>.61?.73:.91);
  dry(glaze((u+v)*.5,s),thick,t=>[cl(mix(u,v,t)),cl(s+.011*sin(t*7+k)*sin(t*PI))],a*(s>.63?.87:1),41);
 }
}
for(let j=0;j<349;j++){
 const s=R(.007,.997),span=R(.069,.483),low=R(.025,.994-span),a=R(0,6.28),v=R(.0015,.012);
 dry(glaze(low+span*.54,s),R(.43,2.03),t=>[low+span*t,cl(s+v*sin(5.8*t+a)*sin(t*PI))],R(.28,.81),24);
}
for(let j=0;j<222;j++){
 const t=R(.158,.981),ds=R(.032,.149),s=R(0,1-ds),warp=R(.002,.019),a=R(0,6.31);
 const b=any(s<t*.47?['amber','sienna','umber','bronze','copper','rust','dust','faded']:['bronze','oldgold','dust','honey','gold','copper','warm','saffron']);
 dry(b,R(.35,1.24),v=>[cl(t+warp*sin(4.2*v+a)+v*.007),s+ds*v],R(.22,.63),17);
}
for(let j=0;j<190;j++){
 const t=R(.267,.991),s=R(.018,.984);if(!aloft(t,s))continue;
 const [x,y]=leaf(t,s),a=.49+.49*exp(-(((s-.49)/.33)**2+((t-.90)/.49)**2));
 dot(any(['oxide','rust','warm','shadow','honey','broken','umber','oldgold','straw','cream','gold','rustdark','sienna']),R(.49,2.44),x,y,a*R(.23,.77));
}

chapter('葉脈だけになるところ',94021);
// A vein bends, divides, and tapers as it approaches the edge.
function ray(t0,s0,t1,s1,curve,w,pal,lit=.88){
 function f(g,shift=0){
  const t=mix(t0,t1,g),s=cl(mix(s0,s1,g)+curve*sin(g*PI)+shift);
  return leaf(t,s);
 }
 const cuts=3;
 for(let j=0;j<cuts;j++){
  const a=j/cuts,b=(j+1)/cuts;
  draw(j===0?'umber':any(['clay','umber','rustdark','shadow']),w*mix(1.42,.56,a),g=>f(mix(a,b,g),-.0019),lit*.66,11);
  const color=any(pal);
  draw(color,w*mix(1.16,.45,a),g=>f(mix(a,b,g)),lit,13);
  if(w>.96&&j<cuts-1)draw(any(['pale','ecru','honey','straw','warm','oldgold']),w*.276,g=>f(mix(a+.043,b-.015,g),.0016),lit*.74,11);
 }
}
const trunk=[];
for(let i=0;i<25;i++){
 const s=(.33+i)/25,dt=R(.762,.982),a=R(-.034,.034),z={s,dt,a};trunk.push(z);
 const q=R(.0,.038);
 ray(q,cl(.497+(s-.5)*.79),dt,s,a,R(.69,1.67),s>.48?['straw','honey','gold','ecru','dust','pale','oldgold']:['amber','honey','oldgold','warm','gold','cedar','straw'],R(.65,.94));
}
for(let i=0;i<trunk.length;i++){
 const {s,dt,a}=trunk[i];
 for(const sign of [-1,1]){
  const u=R(.291,.606),t=mix(.04,dt,u),r=cl(mix(cl(.497+(s-.5)*.79),s,u)+a*sin(u*PI));
  const d=R(.029,.055)*sign,top=min(.995,dt+R(.035,.137)),e=cl(s+d);
  ray(t,r,top,e,R(-.018,.018),R(.43,1.18),s>.48?['honey','ecru','pale','chalk','dust','wheat']:['warm','amber','oldgold','sienna','gold','faded'],R(.62,.92));
  if(i%2===0||s>.49){
   const start=mix(t,top,R(.50,.81)),base=mix(r,e,.58),end=cl(e+sign*R(.006,.024));
   ray(start,base,min(.999,top+R(.029,.084)),end,R(-.008,.01),R(.31,.66),['straw','ecru','gold','oldgold','dust','pale','cream'],R(.61,.90));
  }
 }
}
for(let j=0;j<124;j++){
 const t=R(.36,.978),s=R(.29,.99),d=R(.014,.056),tt=R(.022,.102);
 if(!aloft(t,s)&&j%3!==0)continue;
 const k=R(-.009,.026),color=any(s>.54?['ecru','straw','dust','oldgold','honey','pale']:['wheat','bronze','cedar','oldgold','shadow','amber']);
 draw(color,R(.36,.87),u=>leaf(cl(t+tt*u),cl(s+d*u+k*sin(PI*u))),R(.38,.78),8);
}

chapter('欠けた輪郭のむこう',2774);
for(let i=0;i<holes.length;i++){
 const [s,t,rx,ry]=holes[i];
 for(let j=0;j<(i>3?7:4);j++){
  const a=R(-PI,PI),b=a+R(.36,1.78),r=R(.92,1.09);
  const c=any(['dry','stain','dust','pale','warm','faded','broken','sienna','shadow','ecru']);
  draw(c,R(.40,1.29),u=>{
   const k=mix(a,b,u),w=1+.088*sin(u*8.31+j)+.056*sin(u*21.6+i);
   return leaf(cl(t+ry*sin(k)*r*w),cl(s+rx*cos(k)*r*w));
  },R(.42,.78),13);
 }
}
const bigSide=(t,s)=>leaf(t,s);
for(const side of [0,1]){
 for(let j=0;j<29;j++){
  const a=R(.149,.895),l=R(.029,.178),s=side===0?R(.001,.012):R(.985,.997);
  draw(any(side===0?['copper','amber','umber','sienna','oldgold','gold','bronze']:['amber','wheat','stain','ecru','broken','sienna']),R(.49,1.87),
   t=>bigSide(cl(a+l*t),s+.004*sin(t*7+j)),R(.41,.88),10);
 }
}
function wornRim(s,j=0){
 return .987-.113*cl((s-.54)/.44)-.052*cl((s-.54)/.44)*sin(s*28-9)+.023*sin(s*28.2+1.38)+.020*sin(56*s+13)+.009*sin(176*s+27)+j;
}
for(let j=0;j<144;j++){
 const s=R(.005,.98),l=R(.0037,.026),a=R(-.015,.021),o=R(.36,.89)*(s>.69?.79:1);
 const c=any(s<.37?['rust','auburn','copper','oldgold','honey','bronze']:s<.61?['oldgold','straw','pale','ecru','saffron','cream','warm']:['faded','amber','dust','honey','gold','ecru','pale','cream']);
 dry(c,R(.47,1.86),t=>{
  const q=cl(s+l*t);return [cl(wornRim(q,a)+.007*sin(t*9+j)),q];
 },o,16,(t,s)=>aloft(t-.014,s));
}
for(let j=0;j<137;j++){
 const s=R(.022,.998),t=R(.69,.995),q=R(.008,.071);
 const cu=any(['copper','sienna','oldgold','wheat','dust','pale','bronze','warm','honey','broken']);
 dry(cu,R(.37,1.17),u=>[cl(t+q*u),cl(s+.012*sin(u*3.14+j)*sin(PI*u))],R(.41,.76),15);
}

chapter('いちばん薄いところ',92463);
for(const [s,t,l,c,w] of [
 [.378,.898,.072,'cream',1.16],[.440,.932,.041,'pale',1.12],[.548,.692,.138,'ecru',.78],
 [.633,.582,.094,'cream',.82],[.710,.741,.121,'pale',.74],[.831,.856,.077,'silk',.91],
 [.917,.877,.047,'chalk',.88],[.753,.654,.058,'pale',.78],[.564,.951,.039,'cream',.99]
])draw(c,w,u=>leaf(cl(t+l*u),cl(s+.003*sin(u*PI))),.89,14);
for(let j=0;j<42;j++){
 const s=R(.314,.831),t=R(.71,.974);if(!aloft(t,s))continue;
 dot(any(['cream','ivory','pale','chalk','silk','ecru']),R(.49,1.64),...leaf(t,s),R(.46,.82));
}
chapters.at(-1).to=p.count;
const page=p.snapshot();A.validate(page);
fs.writeFileSync('strokes.json',A.serialize(page));fs.writeFileSync('chapters.json',JSON.stringify(chapters,null,2)+'\n');
fs.mkdirSync('review',{recursive:true});fs.writeFileSync('review/final.svg',A.svg(page));
console.log(JSON.stringify({title:page.title,width:W,height:H,chapters:chapters.length,strokes:p.count,points,seconds:A.timing(page).duration/1000}));
