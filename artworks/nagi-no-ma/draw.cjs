#!/usr/bin/env node
/* 凪の間 — pen scores for Pen Atelier v2. No image input, shape fills or pixels.
 * Every value below controls a pen route: air currents, contour lines, barbs and scales. */
'use strict';
const fs=require('node:fs'),A=require('../../atelier/engine.js');
const W=1500,H=1100,{sin,cos,hypot,PI,max,min,ceil,floor,round,sqrt,atan2,abs,exp}=Math;
const inks={
 paper:'f5efd9',air:'a1c3c9',silver:'bed5cf',fog:'d3ded2',dawn:'f6cb9b',ivory:'fff5da',snow:'fffdf1',pearl:'fffae6',milk:'fff6df',
 far:'8aa5a7',blue:'6c9399',bay:'447782',teal:'37626a',reef:'285060',pine:'233f47',petrol:'142f3c',black:'102230',jet:'081b28',night:'111d29',indigo:'22374d',slate:'475f70',iron:'66747b',
 chalk:'dedcca',reed:'a3a085',sand:'dcc393',camel:'bf9863',bronze:'976344',bark:'663e35',fire:'ef7644',coral:'ed6237',rose:'d94027',rust:'ab3523',ginger:'f1a15d',gold:'f8ca77',frost:'d0dfda',jade:'7ca798',pond:'60949b',sea:'528589',willow:'a2b6a7'
};
const color=c=>{if(!inks[c]) throw Error(c);return '#'+inks[c]};
const p=A.pen({version:2,title:'凪の間',width:W,height:H,paper:color('paper'),ink:color('black')});
let seed=121426,points=0;
const dice=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),R=(a,b)=>a+(b-a)*dice(),any=a=>a[floor(dice()*a.length)],mix=(a,b,t)=>a+(b-a)*t,M=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)],sample=(n,F)=>Array.from({length:n+1},(_,i)=>F(i/n)),r2=v=>round(v*100)/100;
const chapters=[];
function chapter(title,key){
 if(chapters.length)chapters.at(-1).to=p.count;
 console.log(title,p.count,points);chapters.push({title,from:p.count+1});seed=key;
}
let map=v=>v,zoom=1;
function place(x,y,a,s,f,side=1){
 const orig=map,S=zoom;zoom*=s;
 map=([u,v])=>orig([x+s*(u*cos(a)*side-v*sin(a)),y+s*(u*sin(a)*side+v*cos(a))]);
 f();map=orig;zoom=S;
}
function mark(c,w,pts,o=1){
 const q=pts.map(map).map(([x,y])=>[r2(max(0,min(W,x))),r2(max(0,min(H,y)))]);
 if(q.length>1){p.line(q,r2(max(w*zoom,.16)),r2(min(1,max(.01,o))),color(c));points+=q.length;}
}
function dot(c,x,y,w,o=1){mark(c,w,[[x,y],[x+.012,y]],o)}
function bez(q,t){
 const m=(q.length-2)/6;if(!Number.isInteger(m))throw Error('cubic '+q);
 const j=min(m-1,floor(t*m)),i=6*j,b=t*m-j,a=1-b;
 return [0,1].map(k=>q[i+k]*a**3+3*q[i+k+2]*a*a*b+3*q[i+k+4]*a*b*b+q[i+k+6]*b**3);
}
const path=(q,n=12)=>sample(n,t=>bez(q,t));
function stroke(c,w,q,o=1,n=14){mark(c,w,path(q,n),o)}
function arc(c,w,x,y,rx,ry,a,b,o=1,n=26){mark(c,w,sample(n,t=>[x+rx*cos(mix(a,b,t)),y+ry*sin(mix(a,b,t))]),o)}
// A broad stroke can be made of overlapping return journeys with a fine nib.
function weave(c,w,steps,F,n=10,o=1){
 const colors=Array.isArray(c)?c:[c];
 let route=[];
 for(let j=0;j<=steps;j++){
   const path=sample(n,t=>F(j%2?1-t:t,j/steps));
   if(route.length&&hypot(...route.at(-1).map((x,k)=>x-path[0][k]))>w*2){mark(any(colors),w,route,o);route=[]}
   route.push(...path);
   if(route.length>=68||j===steps){mark(any(colors),w,route,o);route=[]}
 }
}
function ribbon(c,w,A,B,m,n=15){weave(c,w,m,(t,s)=>M(bez(A,t),bez(B,t),s),n)}
function comb(P,Q,howMany,colors,width=[.5,1.6],opacity=[.3,.9],len=[.12,.63],shake=.54,N=8){
 for(let j=0;j<howMany;j++){
   const s=(j+dice())/howMany,l=R(...len),from=R(0,1-l),phase=R(0,6.28);
   mark(any(colors),R(...width),sample(N,t=>{
     let a=from+l*t,[x,y]=M(bez(P,a),bez(Q,a),s);
     return [x+shake*sin(t*4+phase),y+shake*cos(t*5+phase)];
   }),R(...opacity))
 }
}
function reed(c,w,P,n=10,o=1){
 const F=t=>bez(P,t),G=F(0),K=F(1),l=hypot(K[0]-G[0],K[1]-G[1])||1;
 const a=-(K[1]-G[1])/l,b=(K[0]-G[0])/l;
 const sides=sample(n,t=>{const [x,y]=F(t),s=w*.37*sin(PI*t);return [x+s*a,y+s*b]});
 const path=sides.concat(sample(n,t=>{const [x,y]=F(1-t),s=w*.37*sin(PI*t);return [x-s*a,y-s*b]}));
 mark(c,w*.45,path.concat(sample(n,t=>F(t))),o)
}
chapter('明け方の薄紙',221);
// Very fine, horizontal changes of pressure; the lightest areas are bare paper.
for(let i=0;i<153;i++){
 const y=i*2.23;const s=y/345;
 const t=sample(10,u=>[u*W,y+1.1*sin(u*7+y/32)+.28*sin(u*23)]);
 mark(s<.47?'air':'silver',R(3.9,6.8),t,(1-s)**1.3*.44)
}
for(let i=0;i<86;i++){
 const x=R(-73,W),y=R(0,319);mark(any(['ivory','air','snow']),R(.6,2.6),[[x,y],[min(W,x+R(23,405)),y+R(-.65,.65)]],R(.15,.39))
}
// The water is drawn upwards, from long indigo lines into the untouched mist.
for(let i=0;i<185;i++){
 let y=H-i*2.62,t=i/185;
 mark('air',R(4,7),sample(7,q=>[W*q,y+sin(q*11+y/16)]),(.63-.15*t)*(1-t)**1.65);
 if(i<96)mark('pond',4.72,sample(6,q=>[W*q,y+sin(q*11+y/16)]),.39*(1-i/96)**1.6)
}
for(let i=0;i<241;i++){
 const x=R(0,W),y=R(597,1100),z=(y-597)/503;
 const w=R(12,218)*(.16+.8*z);
 const c=any(['ivory','snow','air','blue','sea','silver','frost']);
 stroke(c,R(.5,2.5),[x,y,x+w*.32,y-.7,x+w*.82,y+.7,x+w,y],R(.12,.61),4)
}
chapter('水の上の朱',312);
const sx=1158,sy=279,sr=131;
for(let i=0;i<79;i++){
 const t=i/78,dx=sr*(1-t);
 arc(t<.05?'fire':'coral',2.48,sx,sy,dx,dx,0,2*PI,1,ceil(16+dx*.37))
}
for(let i=0;i<165;i++){
 let y=R(-sr*.95,sr*.98),w=sqrt(sr*sr-y*y),x=R(-w,.55*w);
 const c=any(['rose','gold','dawn','fire','rust']);
 mark(c,R(.4,2.4),[[sx+x,sy+y],[sx+R(x,w),sy+y+.14]],R(.11,.35));
}
for(let i=0;i<79;i++){
 let y=R(329,423),x=R(870,1240);
 let l=R(15,310);
 mark(any(['paper','dawn','pearl']),R(1.2,4.8),[[x,y],[x+l*.24,y-.5],[x+l,y+.4]],.2+.63*(y-329)/94)
}
for(let i=0;i<182;i++){
 const t=dice(),y=mix(557,908,t),x=sx+R(-1,1)*(74-46*t),w=R(5,122)*(1.2-t);
 mark(any(['fire','sand','gold','dawn','ivory']),R(.72,2.75),[[x-w*.5,y],[x+w*.5,y+R(-.56,.56)]],R(.17,.65)*(1-t*.59))
}
chapter('遠嶺のうしろ',408);
function mountains(c,d,q,bottom,amp,t){
 const F=(u,w)=>{const [x,y]=bez(q,u);return [x,mix(y+(sin(x*.028)+.61*sin(.084*x)+.21*cos(.21*x))*amp,bottom,w)]};
 const m=ceil((bottom-min(...q.filter((_,i)=>i%2)))/4.1)+3;
 weave(c,7.3,ceil(m*.75),F,50,t);
 mark(d,1.5,sample(190,v=>F(v,0)),t*.75);
 for(let i=0;i<61;i++){
  let u=R(.01,.99),a=R(.01,.48),l=R(.021,.12);
  mark(any([c,d,'paper']),R(.42,1.81),sample(6,s=>F(min(.999,u+l*s),a+.028*s)),R(.12,.34)*t)
 }
}
mountains('fog','far',[0,331,208,325,353,534,555,454,789,359,943,378,1063,429,1204,488,1270,374,1500,303],549,3.2,.81);
mountains('silver','blue',[0,437,111,417,394,427,619,467,846,521,951,502,1135,446,1347,394,1401,422,1500,350],547,2.8,.91);
mountains('far','teal',[0,424,199,479,612,520,800,532,1186,557,1230,408,1500,442],549,2.1,.68);
for(let i=0;i<41;i++){const x=R(0,1380),y=R(491,555);mark(any(['paper','ivory','milk']),R(1,6.2),[[x,y],[x+R(11,442),y-.43]],R(.15,.38))}
// A pine-covered spit of land and its broken reflected line.
function pine(x,y,h){
 stroke('pine',h*.049,[x,y,x-h*.035,y-.54*h,x+.074*h,y-h*.81,x+h*.04,y-h],.9,7);
 for(let k=0;k<7;k++){
 const t=(k+.5)/7,w=h*(.27-.21*t),v=y-h*(.27+.68*t),u=x+t*h*.055;
 const a=R(.45,1.21),b=R(.54,1.24);
 mark(any(['pine','teal','reef']),.07*h,[[u-w*a,v+.12*w],[u-.4*w,v],[u,v-.43*w],[u+.76*w*b,v],[u+w*b,v+.23*w],[u-w*.64*a,v+.2*w]],.95)
 }
}
const shore=[1109,548,1167,514,1199,543,1253,512,1325,475,1393,501,1500,484];
ribbon('teal',4.1,shore,[1109,548,1239,548,1433,548,1500,548],23,20);
for(let i=0;i<61;i++){const t=dice(),[x,y]=bez(shore,t);pine(x,y+5,R(6,47)*(.28+.73*t))}
for(let i=0;i<149;i++){
 const x=R(1107,1500),w=R(4,113);
 const v=551+R(-2,4);mark(any(['reef','far','blue','silver']),R(.55,2.6),[[x,v],[x+w,v]],.29);
 const y=R(553,633),xx=R(1160,1500);
 mark(any(['reef','far','blue','silver','fog']),R(.45,1.9),[[xx,y],[xx+w*.69,y+.4]],.43*(633-y)/80)
}
chapter('二本の筆と映りこみ',1122);
function ripple(x,y,rx,ry,c,n=16){
 for(let j=0;j<n;j++){
  const a=R(-PI,PI),b=a+R(.2,1.74),r=R(.44,1.12);
  arc(any(c),R(.6,2),x,y,rx*r,ry*r,a,b,R(.32,.85),14)
 }
}
function leg(P,Q,k,T,ink,front){
 stroke(ink,19,P,1,14);stroke(ink,13,Q,1,16);
 stroke('slate',2.3,Q.map((v,i)=>v+(i%2?0:-3)));
 stroke('teal',2,P.map((v,i)=>v+(i%2?0:3)));
 stroke('camel',1.6,Q.map((v,i)=>v+(i%2?0:5.4)));
 for(let i=0;i<52;i++){
  const [x,y]=bez(Q,(i+.36)/53);mark(any(['slate','iron','black','jet']),R(.6,2),[[x-5.5,y+.5],[x-2.1,y+.1],[x+2.5,y-.8],[x+4.3,y]],R(.46,.96));
 }
 let [x,y]=k;
 dot(ink,x,y,23);arc('slate',2,x,y,9,9,2,4.15,.9,10);
 stroke('petrol',1.6,[x-7,y+6,x-2,y+4,x+4,y+3,x+12,y-2]);
 dot('camel',x+8,y-2,2.9);
 let [a,b]=T;
 ripple(a,b,front?118:96,front?7.4:6.6,['blue','teal','ivory','sand','silver'],16);
 mark('teal',2,[[a-18,b],[a+14,b]],.86);
 for(let j=0;j<52;j++){
   let t=j/52,w=R(.015,.032),xoff=R(-1,1)*t*7;
   const F=v=>{let [x,y]=bez(Q,max(0,1-v));return [x+xoff+2.3*sin(v*43)+2*sin(v*99),2*b-y]};
   mark(any(['pine','teal','reef','blue']),R(7.6,11.9),sample(4,f=>F(t+f*w)),R(.57,.91));
   const [u,v]=F(t);
   mark(any(['pine','teal','blue','paper']),R(.7,2.1),[[u-R(1,33)*t,v],[u+R(4,30)*t,v+.5]],R(.6,.99))
 }
}
leg([427,440,420,480,410,517,399,554],[399,554,376,643,366,726,343,789],[399,554],[343,789],'pine',false);
leg([515,446,514,489,503,548,499,587],[499,587,496,646,541,725,565,819],[499,587],[565,819],'night',true);
chapter('肩から首へ',1547);
const n1=[491,260,625,231,700,133,836,220,940,290,853,426,961,451];
const n2=[575,475,695,361,714,198,806,266,892,321,797,472,902,515];
ribbon('jet',10,n1,n2,28,40);
stroke('black',3.6,n1,1,48);stroke('jade',1.5,n2,1,45);
comb(n1,n2,121,['petrol','indigo','jet','teal','black','slate','night'],[.63,2.3],[.62,1],[.038,.29],.62,11);
const collar=[514,315,626,251,706,170,820,243,921,308,835,447,945,484];
ribbon('ivory',6,n1,collar,13,37);
comb(n1,collar,76,['iron','sand','chalk','ivory','snow','pearl'],[.57,2.2],[.5,.95],[.04,.27],.44,9);
stroke('iron',1.4,n1,1,55);stroke('night',1.5,collar,1,54);
const back=[173,345,251,210,485,131,661,253],belly=[173,345,274,409,535,696,661,253];
ribbon('pearl',10,back,belly,39,26);stroke('iron',2.3,back,.9,34);
const chestA=[561,208,650,227,689,228,753,205],chestB=[534,481,637,462,653,330,753,205];
ribbon('pearl',9,chestA,chestB,39,26);

const stomach=[165,345,279,426,489,631,638,414];
ribbon('chalk',8,[166,343,242,369,474,483,638,414],stomach,20,24);
stroke('iron',2.1,stomach,.93,27);
comb([252,402,402,530,574,556,650,388],[330,405,425,416,623,497,670,288],76,['iron','fog','pearl','silver','slate','chalk'],[.61,2.5],[.4,.93],[.05,.24],1.1);
comb([482,492,672,475,666,250,750,224],[576,365,657,269,667,227,739,212],98,['silver','fog','ivory','paper','iron','sand','snow'],[.61,2.6],[.56,.98],[.05,.28],.9);
comb([608,402,670,332,720,208,752,221],[570,466,686,390,720,234,754,226],47,['jet','black','chalk','ivory','iron'],[.72,1.86],[.61,.96],[.05,.29],1.14);
chapter('たたんだ風切羽',145);
// Wing feathers are chords bending away from a shared shoulder. The secondaries
// hang downward in flight order; the shorter coverts cross them at the wrist.
function feather(P,w,c,d,v,b=0,n=10,details=0){
 const [a,h]=bez(P,0),[x,y]=bez(P,1),L=hypot(x-a,y-h),nx=-(y-h)/L,ny=(x-a)/L;
 const F=(t,s)=>{
   const [u,z]=bez(P,t),f=(.11+.89*(sin(PI*t)**.64))*(1-.27*t);
   const m=w*f*s*(1+b*s);
   return [u+nx*m,z+ny*m];
 };
 weave(c,min(10,w*.65+.4),ceil(2.52*w/min(10,w*.65+.4)),(t,s)=>F(t,s*2-1),n);
 mark(d,max(.5,min(2.6,w*.091)),sample(n,t=>F(t,-1)),.92);
 mark(v,min(2.8,w*.1),sample(n,t=>F(t*.98,.03)),.84);
 if(details){
  mark(d,1.01,sample(n,t=>F(t,1)),.91);
  for(let i=0;i<details;i++){
    const q=R(.06,.76),z=R(.14,.26),side=i%2?1:-1;
    mark(i%3?d:v,R(.42,1.29),sample(4,t=>F(q+z*t,side*(.01+.97*t**1.35))),R(.45,.91))
  }
 }
}
const long=[
 [442,263,285,191,186,255,106,400],
 [396,267,202,302,147,380,117,489],
 [458,280,306,280,159,384,141,524],
 [426,281,302,297,178,415,177,538],
 [464,304,367,290,216,429,221,532],
 [457,320,361,311,265,441,244,515],
 [495,309,378,348,272,450,280,511],
 [453,343,386,360,305,412,292,496],
 [490,309,442,398,357,435,339,499],
 [505,327,426,327,351,398,350,469],
 [442,288,378,284,165,292,100,452],
 [450,249,325,245,207,245,115,419],
 [453,225,357,222,231,236,158,368]
];
for(const [i,P] of long.entries()){
 feather(P,i<10?30:23,i%3===0?'petrol':'night','jet',i%3?'slate':'blue',.1,17,17);
 const Q=P.map((x,j)=>x+(j%2?-16:11));
 comb(P,Q,12,['teal','slate','jet','black','indigo'],[.5,1.83],[.5,.9],[.07,.34],.5,6)
}
const primaries=[
 [653,236,637,309,548,473,369,461],[629,266,512,354,458,473,337,468],[635,284,544,312,456,441,307,464],
 [605,283,497,312,381,463,273,455],[604,271,464,343,406,422,249,439],[609,254,478,332,327,401,225,436],
 [575,263,445,296,352,402,205,399],[579,252,427,308,285,370,185,397],[570,239,462,263,273,362,169,371],
 [569,237,437,235,296,355,172,350],[568,244,455,190,275,303,185,342],[558,232,439,180,255,262,212,318]
];
for(const [i,P] of primaries.entries()){
 feather(P,i<5?23:22,i<4?'chalk':'milk',i<4?'iron':'reed',i<5?'pearl':'snow',-.12,16,9)
}
for(let k=0;k<4;k++)for(let j=0;j<10;j++){
 let v=(j+R(-.33,.33))/10,t=(k+R(-.29,.29))/4;
 const X=293+225*t+121*v,Y=371-95*v+52*t*(1-v)-24*sin(t*PI),L=168-81*t-25*v;
 const P=[X+L,Y-R(18,44),X+L*.61,Y-33,X+L*.44,Y-14,X,Y];
 feather(P,19-6*t,any(['pearl','snow','milk']),k===0?'reed':'chalk',any(['chalk','silver','sand']),.07,10,3)
}
const shoulder=[209,322,325,181,513,178,607,226],scapula=[229,326,338,311,455,328,607,227];
ribbon('milk',6,shoulder,scapula,25,23);
comb(shoulder,scapula,68,['fog','reed','ivory','snow','sand','silver'],[.3,1.66],[.42,.94],[.04,.35],1);
comb([558,326,648,259,675,233,752,211],[606,421,676,396,695,261,756,213],60,['chalk','pearl','snow','milk','silver','reed'],[.6,2.3],[.53,.96],[.04,.45],.6);
// A few individual feather shafts break the graphic stepped contour.
seed=5416;
for(const P of long){
 const Q=P.map((x,j)=>x+(j%2?-9:8));
 comb(P,Q,6,['blue','slate','iron','teal'],[.45,1.07],[.45,.71],[.07,.24],.52,8);
}
chapter('光をふくむ胸',762);
for(let k=0;k<18;k++){
 const a=R(408,544),b=R(233,282);
 stroke(any(['pearl','milk','snow']),R(1.4,5.8),[a,b,a+57,b+15,a+99,b-27,a+154,b-28],.94)
}
comb([352,490,590,581,612,378,681,339],[377,474,586,565,623,370,677,304],82,['iron','slate','chalk','blue','ivory','sand'],[.4,1.76],[.52,.99],[.034,.27],1.24,9);
comb([350,214,492,172,557,246,643,236],[336,249,422,171,598,264,674,214],54,['reed','chalk','sand','ivory','snow'],[.57,1.4],[.46,.95],[.041,.24],.93,8);
comb([563,472,701,379,695,245,745,230],[526,482,641,448,706,313,734,231],87,['snow','pearl','paper','iron','sand','slate'],[.37,1.93],[.49,.94],[.07,.3],1.7);
comb([236,283,323,214,501,172,610,230],[240,323,335,314,536,267,607,226],96,['sand','ivory','iron','snow','reed','chalk'],[.51,1.6],[.46,.94],[.037,.28],.85);
comb([161,322,216,250,365,254,476,213],[154,368,203,267,369,283,477,240],50,['reed','iron','slate','snow','ivory'],[.56,1.38],[.56,.94],[.03,.24],.73);
comb([201,414,401,382,506,316,601,273],[323,470,479,449,613,335,625,283],80,['iron','chalk','blue','pearl','snow','ivory'],[.62,1.6],[.44,.98],[.042,.26],.64);
for(let i=0;i<27;i++){
 const t=dice(),[x,y]=bez([246,315,399,262,509,235,612,252],t);
 stroke(any(['chalk','ivory','silver','iron']),R(.55,1.2),[x,y,x+36,y-26,x+54,y-15,x+68,y-26],R(.38,.66))
}
stroke('iron',1.5,[330,213,518,161,570,254,628,216],.96,25);
comb([397,223,508,164,562,243,629,211],[394,205,518,218,544,239,626,225],33,['sand','chalk','pearl','snow','reed'],[.58,2.14],[.5,.97],[.06,.33],1,8)
comb([243,411,331,478,523,555,654,350],[251,443,405,488,563,548,652,387],61,['iron','blue','slate','sand','ivory','chalk'],[.58,1.83],[.44,.92],[.05,.19],1,8);
for(const [i,P] of primaries.slice(0,8).entries()){
 const [x,y]=bez(P,1),[u,v]=bez(P,.49);
 stroke('slate',1.2,[x+3,y+7,x+31,y+15,u-42,v+24,u,v],.76,14);
 for(let j=0;j<6;j++){
  let t=R(.53,.98),[x,y]=bez(P,t);
  stroke(any(['slate','iron','sand','ivory']),R(.4,1.34),[x+1,y+R(1,12),x+12,y+11,x+19,y+3,x+39,y-9],R(.45,.9),6);
 }
}
chapter('赤と瞳',809);
const crownA=[868,411,904,462,951,419,1005,517],crownB=[883,492,910,525,896,552,972,584];
const crownC=[879,430,944,514,948,464,1003,526];
ribbon('jet',6.2,crownA,crownB,30,21);
stroke('night',2.3,crownB,1,30);
comb(crownB,crownC,86,['petrol','slate','indigo','jet','black'],[.52,1.8],[.42,.97],[.067,.35],.84);
comb([849,327,866,423,829,468,911,516],[867,323,865,439,906,483,943,486],65,['petrol','jet','indigo','slate','black'],[.47,1.47],[.69,.96],[.04,.37],.7,10)
const whiteA=[886,366,895,442,949,416,988,492];
const whiteB=[882,399,890,460,911,473,971,506];
ribbon('ivory',6.3,whiteA,whiteB,14,24);
comb(whiteA,whiteB,43,['reed','silver','pearl','chalk','fog'],[.53,1.77],[.64,.97],[.057,.35],.7);
stroke('night',1.27,whiteB,.95,22);
comb([874,383,882,461,903,478,938,485],[887,353,896,455,924,453,952,467],42,['ivory','iron','pearl','chalk'],[.3,1.2],[.58,.93],[.13,.36],.72);
const redA=[911,439,949,419,1003,457,1007,511],redB=[911,439,943,468,980,467,1007,511];
ribbon('rose',5.4,redA,redB,11,18);stroke('rust',1.56,redA,.96,20);
comb(redA,redB,68,['coral','rust','gold','rose','rust','fire'],[.7,1.58],[.66,.95],[.017,.11],1.1,5);
for(let i=0;i<74;i++){
 let t=R(.04,.94),[x,y]=M(bez(redA,t),bez(redB,t),R(.08,.93));
 dot(any(['rose','ginger','rust','coral']),x,y,R(.8,3.3),.87)
}
ribbon('night',3,[945,551,965,535,980,521,1001,517],[951,566,987,590,998,627,1014,652],31,12);
const beakA=[997,501,1039,558,1051,707,1064,794],beakB=[956,546,1005,565,1033,721,1064,794];
ribbon('black',3.8,beakA,beakB,18,19);
const billTop=[996,504,1038,563,1050,711,1064,789];
const crease=[978,523,1024,580,1046,719,1064,789];
const billBot=[962,544,1008,564,1036,721,1064,789];
ribbon('sand',3.1,billTop,crease,13,17);
ribbon('reed',2.1,crease,billBot,16,17);
comb(billTop,crease,27,['bronze','pearl','gold','paper','camel','sand'],[.51,1.21],[.65,.95],[.09,.43],.42);
comb(crease,billBot,26,['bronze','iron','night','reed','sand'],[.53,1.4],[.62,.95],[.057,.45],.37);
stroke('jet',2.11,crease,1,21);stroke('night',1.6,beakA,1,25);
stroke('ivory',2.5,[997,509,1024,547,1031,605,1049,696],.7,21);
reed('pine',3.9,[990,514,995,519,999,523,1013,550]);
reed('night',4.4,[1043,696,1051,722,1057,756,1064,794]);
stroke('jet',1.48,[965,575,1005,603,1041,724,1063,793],.92,20);
stroke('indigo',4,[939,484,946,472,981,485,991,511]);
arc('slate',3.5,959,506,20,18,.42,5.85,.77);
arc('night',4,959,506,17,15,0,PI*2,1);
dot('camel',959,506,26);
dot('gold',958.6,505.8,20);
dot('bark',958,506,14.8);dot('jet',958.2,507.4,13.4);dot('milk',962,502.3,5.2);dot('ivory',954,511,1.82);
stroke('jet',2.2,[939,490,946,484,976,486,979,514]);
stroke('sand',1.32,[941,500,948,487,968,489,975,503]);
for(let k=0;k<19;k++){
 let s=R(0,1);let x=910+51*s,y=543+35*s;
 stroke(any(['slate','black','night','indigo']),R(.6,1.48),[x-8,y-18,x-4,y-6,x+7,y+5,x+15,y+7],R(.61,1),7)
}
chapter('水鏡の底',404);
// The reflected beak is only ink from broken horizontal intervals: no duplicate picture.
for(let j=0;j<111;j++){
 const t=j/111, a=1-t,y=818+t*281,b=bez(beakA,a),d=bez(beakB,a);
 const offset=sin(27*t)*5*t+sin(106*t)*t*5+r2(R(-4,4))*t;
 const W=(b[0]-d[0])*.55+t*5;
 const x=mix(b[0],d[0],.5)+offset-t*6;
 mark(any(['pine','blue','teal','reef']),R(1.5,4.5),[[x-W,y],[x+W,y+.14]],R(.55,1));
 if(t>.12)mark(any(['sand','paper','reed']),R(.67,2.1),[[x+W*.25,y],[x+W*.84,y+.05]],R(.6,.96))
 if(j%2===0)mark(any(['blue','paper','fog','reef']),R(.61,1.46),[[x-W-t*R(5,36),y+.4],[x+W+R(7,27)*t,y+.41]],R(.51,.92))
}
for(let i=0;i<104;i++){
 const y=R(971,1099),v=(y-970)/130,x=R(275,662),l=R(7,64);
 mark(any(['pine','silver','sea','pond','paper']),R(.7,2.3),[[x,y],[x+l,y+R(-1,1)]],R(.2,.63)*v)
}
ripple(1070,804,265,16,['teal','sea','paper','air','dawn'],17);
ripple(1064,804,106,6.8,['reed','blue','paper','teal','dawn'],10);
for(let i=0;i<34;i++){
 const x=R(819,1345),y=R(708,895),w=R(3,32);
 mark(any(['iron','paper','air','dawn','milk']),R(.7,2.3),[[x,y],[x+w,y+.2]],.78)
}
chapter('水の中の火',331);
// A small, long-finned koi viewed obliquely. Its tail trails in two currents.
const tailU=[1281,932,1330,937,1352,860,1418,888],tailV=[1283,949,1361,986,1326,910,1428,887];
const tailD=[1284,946,1333,923,1387,1017,1469,957],tailE=[1285,950,1358,975,1412,1050,1469,957];
ribbon('ginger',3.3,tailU,tailV,18,16);ribbon('fire',3,tailD,tailE,17,18);
for(const [P,Q] of [[tailU,tailV],[tailD,tailE]]){
 stroke('rust',1.3,P,.87,27);stroke('ivory',2,Q,.97,23);
 comb(P,Q,29,['coral','ivory','gold','rose','paper','rust'],[.55,1.8],[.56,.97],[.21,.97],1.2,13)
}
function fin(P,Q){
 ribbon('ginger',2.1,P,Q,15,16);stroke('rust',1.4,P,.96,22);stroke('ivory',1.5,Q,.98,20);
 comb(P,Q,22,['coral','pearl','paper','rose','gold'],[.6,1.43],[.63,.97],[.31,.93],.63,9)
}
fin([1140,881,1188,850,1217,868,1235,893],[1142,885,1172,885,1198,903,1235,893]);
fin([1132,921,1127,948,1159,985,1191,983],[1143,913,1148,955,1182,945,1191,983]);
fin([1241,929,1270,890,1298,942,1326,926],[1241,941,1255,891,1295,973,1326,926]);
fin([1228,947,1251,951,1262,997,1304,995],[1241,944,1251,945,1287,978,1304,995]);
const fishA=[1086,858,1136,836,1197,930,1303,930],fishB=[1086,858,1085,933,1242,983,1303,954];
ribbon('rust',5.8,fishA,fishB,26,23);
ribbon('coral',4,fishA,fishB,33,23);
const fishC=[1091,859,1099,909,1213,970,1300,947];
ribbon('gold',3.8,fishC,fishB,14,20);
comb(fishC,fishB,33,['paper','milk','ginger','ivory','sand'],[.63,2.3],[.62,.95],[.13,.45],.62);
stroke('rust',1.2,fishA,.96,24);stroke('pearl',1.5,fishB,.98,24);
function body(t,u){return M(bez(fishA,t),bez(fishB,t),u)}
for(let i=0;i<9;i++){
 for(let j=0;j<14;j++){
  const t=.315+j*.044+(i%2)*.021,u=.1+.09*i;
  let q=sample(6,f=>body(t+.024*sin(f*PI),u+.113*(f-.5)));
  mark(any(['gold','ginger','rust','fire','dawn']),R(.71,1.65),q,R(.46,.94))
 }
}
stroke('rust',2.1,[1147,869,1169,891,1142,922,1118,916],.92,16);
stroke('gold',1.7,[1149,869,1175,891,1142,924,1118,918],.89);
for(let i=0;i<18;i++){
 let x=R(1106,1150),y=R(873,897);
 dot(any(['gold','rose','fire']),x,y,R(.71,2.7),.73)
}
dot('rust',1113,885,16);dot('gold',1113,885,13);dot('night',1112,884,9);dot('ivory',1110.2,881.6,3.47);
stroke('gold',2.2,[1087,855,1081,851,1079,861,1089,866]);
stroke('rust',1.1,[1089,856,1083,854,1082,860,1089,863]);
stroke('rust',2.4,[1089,869,1091,867,1096,870,1102,866]);stroke('gold',1.4,[1089,870,1092,869,1096,872,1102,867]);
stroke('gold',2.2,[1093,857,1110,848,1130,858,1142,866],.86);
stroke('fire',3.4,[1300,931,1291,950,1311,944,1330,926],.85);
comb([1284,925,1312,949,1311,931,1344,913],[1284,957,1312,954,1324,954,1349,975],23,['fire','gold','coral','ginger'],[.7,2.4],[.71,1],[.2,.61],1.1,8)
for(let i=0;i<65;i++){
 const x=R(1069,1441),y=R(850,1001);
 mark(any(['snow','frost','pond','paper']),R(.57,1.43),[[x,y],[x+R(5,51),y-.13]],R(.22,.65))
}
chapter('葦の穂先',345);
// A single tuft at the near edge sets the distance. No implied wind.
function blade(P,Q,c,v,d){
 const a=path(P,13),b=path(Q,13);
 ribbon(c,3.6,P,Q,10,13);
 mark(d,1.3,b);mark(v,1.1,a);
 comb(P,Q,5,[v,d,c],[.52,1.37],[.6,1],[.23,.78],.76)
}
function shoot(P,Q,col,light,fringe,k){
 stroke(col,3.7,P,1,31);stroke(light,1.07,P.map((a,i)=>a+(i%2===0?1.6:0)),.96,33);
 stroke('bronze',2,Q,.98,24);
 for(let j=0;j<k;j++){
  const t=R(.017,.96),v=R(.061,.22),u=R(-1,1),[x,y]=bez(Q,t),[b,z]=bez(Q,min(1,t+v));
  const l=(1-t*.65)*u,d=24*l;
  const h=R(-13,15);
  stroke(any(fringe),R(.52,2.04),[x,y,(x+b)*.5+d*.56,y-13,b+d,z+h,b+d*1.38,z+h-9],R(.63,1),7)
 }
}
shoot([91,945,102,804,115,698,35,564],[35,564,16,528,29,475,34,413],'teal','gold',['bronze','reed','camel','gold','sand','ivory'],89);
shoot([144,941,122,774,167,716,186,679],[186,679,205,621,252,623,281,553],'pine','sand',['bronze','reed','camel','gold','sand','paper'],81);
shoot([100,962,150,875,227,832,277,766],[277,766,304,745,305,685,326,667],'reef','reed',['bronze','sand','camel','reed','ivory'],59);
for(const [P,Q,c,v,d] of [
 [[72,904,29,852,51,603,4,582],[72,904,39,772,103,673,4,582],'willow','chalk','reed'],
 [[62,935,118,735,88,683,148,584],[62,935,73,778,81,661,148,584],'blue','paper','pine'],
 [[104,938,164,764,96,666,118,527],[104,938,147,757,73,668,118,527],'teal','reed','reef'],
 [[72,935,119,814,178,731,245,694],[72,935,92,807,156,714,245,694],'jade','ivory','reef'],
 [[88,936,80,801,56,743,4,707],[88,936,72,812,27,808,4,707],'reef','blue','black'],
 [[101,953,127,869,177,838,214,746],[101,953,99,861,160,816,214,746],'teal','sand','pine'],
 [[113,922,143,858,232,791,310,819],[113,922,152,880,257,813,310,819],'pine','sand','jet'],
 [[65,961,90,824,86,717,25,673],[65,961,47,875,67,739,25,673],'pine','teal','reed'],
 [[140,913,174,884,218,888,285,899],[140,913,157,871,210,863,285,899],'reef','sand','pine'],
 [[55,934,46,911,34,856,1,856],[55,934,52,863,32,850,1,856],'jet','blue','pine']
])blade(P,Q,c,v,d);
for(let i=0;i<48;i++){
 const x=R(0,207),y=R(920,973);
 mark(any(['pine','pond','teal','reef','silver']),R(.76,3),[[x,y],[x+R(7,122),y+.42]],R(.6,.93))
}
for(let i=0;i<65;i++){
 const x=R(0,141),y=R(965,1081),v=(y-965)/115;
 const w=R(7,57)*(1-v*.32);
 mark(any(['reef','teal','pine','petrol','pond']),R(1.4,6.5),[[x,y],[x+w,y+.38]],R(.39,.89)*(1-v*.7))
}
for(let i=0;i<23;i++) {
 let x=R(0,140),y=R(920,959),u=x+R(-70,104),v=R(785,899);
 stroke(any(['reed','teal','jet','pine','reef']),R(1.1,2.64),[x,y,x+R(-30,21),y-62,u-21,v,u,v-23],R(.74,1),12)
}
ripple(128,952,206,9,['paper','silver','teal','ivory'],16);
chapter('宙に残した一息',729);
// One down feather and its wavering image, on the quiet side of the ring.
function down(x,y,a,z){
 place(x,y,a,z,()=>{
 const shaft=[-86,-2,-32,16,14,6,75,-12];
 const upper=[-79,0,-26,-6,14,-32,75,-12];
 const under=[-79,-1,-45,25,27,20,75,-12];
 ribbon('ivory',2.4,upper,under,25,15);
 stroke('reed',1.56,shaft,.97,17);stroke('snow',1.12,shaft.map((u,i)=>u+(i%2?-1.4:0)),.99,21);
 for(let k=0;k<54;k++){
   const t=R(.025,.86),q=dice()<.5?upper:under,l=R(.092,.17),[u,v]=bez(shaft,t),[j,w]=bez(q,t+l);
   stroke(any(['reed','chalk','snow','ivory','fog']),R(.6,1.4),[u,v,mix(u,j,.23),v-1,mix(u,j,.75),w,j,w+R(-2,2)],R(.66,.93),7)
 }
 stroke('reed',1,[42,-15,56,-16,61,-18,75,-12],.8,9)
 },1)
}
for(let i=0;i<39;i++){
 const x=R(617,745),y=R(934,964);
 mark(any(['pond','blue','paper','ivory','silver']),R(.72,2.87),[[x,y],[x+R(5,53),y-.22]],R(.57,.93))
}
ripple(705,935,126,8,['teal','ivory','sea','snow'],8);
down(705,926,-.06,.82);
for(let j=0;j<14;j++){
 const x=R(860,1260),y=R(745,891);
 mark('snow',R(.66,1.25),[[x,y],[x+R(4,32),y]],R(.65,1))
}
dot('teal',1064,803,6.6);dot('gold',1064,802.5,4.81);dot('snow',1065,801.8,2.66);
chapters.at(-1).to=p.count;
const page=p.snapshot();const data=A.serialize(page);
console.log(page.title,'strokes',p.count,'points',points,'colors',new Set(page.strokes.map(s=>s.color)).size,'replay seconds',r2(A.timing(page).duration/1000));
fs.writeFileSync('strokes.json',data);
fs.writeFileSync('chapters.json',JSON.stringify(chapters,null,2)+'\n');
fs.writeFileSync('review/final.svg',A.svg(page));
