#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const A=require('../../atelier/engine.js');
const W=1000,H=1200, {cos,sin,PI,abs,max,min,ceil,hypot,round}=Math;
const pal={
 bog:'0b2627',deep:'122d2c',ink:'1b2226',wet:'182022',black:'101e22',bark:'442e2c',wine:'642c27',ox:'8c3324',brick:'b54328',rust:'d65428',fox:'ec6927',copper:'f47f32',sun:'f7a542',sand:'f6c16d',ivory:'ffedbf',milk:'fff8dc',ochre:'d4984e',gold:'e9b455',stone:'c9ac80',rose:'ed7461',red:'cf4633',
 pine:'133f3e',fir:'1b5450',pool:'266a61',jade:'378173',sage:'73a482',pea:'abb879',lime:'e4d891',blue:'163d43',moss:'667b4e',sea:'428684',mint:'abd0a3',shadow:'233334',slate:'425153',violet:'835040'
};
const col=c=>'#'+pal[c];
const p=A.pen({version:2,width:W,height:H,paper:col('bog'),ink:col('ink'),title:'眠りの織り手'});
const ch=[];let seed=983416,points=0;const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),R=(a,b)=>a+(b-a)*r(),pick=l=>l[Math.floor(r()*l.length)];
function chapter(title){if(ch.length)ch.at(-1).to=p.count;console.log(title,p.count,points);ch.push({title,from:p.count+1})}
const mix=(a,b,t)=>a+(b-a)*t,lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)],D=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
let tr=([x,y])=>[x,y], scale=1;
function place(x,y,a,s,f,flip=1){const B=tr,S=scale;scale*=s;tr=([u,v])=>B([x+s*(u*cos(a)*flip-v*sin(a)),y+s*(u*sin(a)*flip+v*cos(a))]);f();tr=B;scale=S}
const fix=n=>round(n*100)/100;
function line(c,w,pts,o=1){
  if(!pal[c])throw Error('unknown ink '+c);
  let run=[];
  function end(){if(run.length>1){p.line(run,max(.15,fix(w*scale)),fix(o),col(c));points+=run.length;}run=[]}
  for(let i=0;i<pts.length;i++){let [x,y]=tr(pts[i]);if(x<0||x>W||y<0||y>H){if(run.length)run.push([fix(max(0,min(W,x))),fix(max(0,min(H,y)))]);end();continue}run.push([fix(x),fix(y)])}end()
}
function dot(c,x,y,w,o=1){line(c,w,[[x,y],[x+.03,y]],o)}
const sample=(f,n)=>Array.from({length:n+1},(_,i)=>f(i/n));
function bez(pts,t){let i=min(pts.length-8,Math.floor(t*(pts.length-2)/6)*6);const a=t*(pts.length-2)/6-i/6,b=1-a;return [0,1].map(k=>b**3*pts[i+k]+3*b*b*a*pts[i+2+k]+3*b*a*a*pts[i+4+k]+a**3*pts[i+6+k]);}
function path(P,n=12){return sample(t=>bez(P,t),round((P.length-2)*n/6))}
const stroke=(c,w,P,o=1,n=12)=>line(c,w,path(P,n),o);
function arc(c,w,x,y,rx,ry,a,b,o=1,n=24){line(c,w,sample(t=>[x+rx*cos(mix(a,b,t)),y+ry*sin(mix(a,b,t))],n),o)}
// Broad nib oscillates inside the contour; every turn is still an editable pen path.
function tone(c,P,nib=7,edge=null,ew=2){
 const q=path(P,11);q.push(q[0]);let lo=min(...q.map(p=>p[1])),hi=max(...q.map(p=>p[1]));
 const spacing=nib*.77;let flip=0;let run=[];
 const flush=()=>{if(run.length)line(c,nib,run);run=[]};
 for(let y=lo+spacing*.35;y<hi;y+=spacing){
    let spans=[];
    for(let i=1;i<q.length;i++){
      let [x0,y0]=q[i-1],[x1,y1]=q[i];
      if((y0<=y&&y1>y)||(y1<=y&&y0>y))spans.push(x0+(y-y0)*(x1-x0)/(y1-y0))
    }
    spans.sort((a,b)=>a-b);if(spans.length!==2)flush();
    for(let i=1;i<spans.length;i+=2){
      let pair=[[spans[i-1],y],[spans[i],y]];if(flip++%2)pair.reverse();
      if(run.length&&D(run.at(-1),pair[0])>nib*1.9)flush();
      run.push(...pair);if(spans.length!==2||run.length>44)flush()
    }
 }flush();line(c,nib,q);if(edge)line(edge,ew,q)
}
// A lock of fur is a ribbon: each stroke follows direction of growth, not a raster contour.
function comb(P,Q,num,colors,range=[.6,1.8],op=[.55,.98],len=[.25,.9],j=2,n=9){
 for(let i=0;i<num;i++){
   const t=(i+r())/num,l=R(...len),a=R(0,1-l),b=a+l,phase=R(-PI,PI);
   const q=sample(f=>{const v=mix(a,b,f), [x,y]=lerp(bez(P,v),bez(Q,v),t);return [x+j*sin(f*4+phase),y+j*sin(f*4+phase+1.4)]},n);
   line(pick(colors),R(...range),q,R(...op));
 }
}
function plume(c,B,E,w,bend=0,n=9){
 const [x,y]=B,dx=E[0]-x,dy=E[1]-y,l=hypot(dx,dy),nx=-dy/l,ny=dx/l;
 const F=(t,u)=>[x+dx*t+nx*(4*bend*t*(1-t)+w*u*sin(t*PI)**.8),y+dy*t+ny*(4*bend*t*(1-t)+w*u*sin(t*PI)**.8)];
 const m=ceil(w/2.7);
 for(let k=-m;k<=m;k++)line(c,min(3.7,max(1.2,w*1.2)),sample(t=>F(t,k/m),n));
 return F;
}
chapter('森の底に光を落とす');
for(let i=0;i<350;i++){const x=R(0,1000),y=R(0,1200);dot(pick(['pine','pool','sage','moss','ochre']),x,y,R(1,3.3),R(.2,.75))}
for(let i=0;i<5;i++)arc(i===0?'gold':'moss',i===0?2:.73,502,586,418+i*6,475+i*6,-3,3.3,.66,112);
function leaf(x,y,X,Y,w,bend,c,v,veins=4){
 const F=plume(c,[x,y],[X,Y],w,bend,9);
 line(v,1.25,sample(t=>F(t*.95,0),10),.9);
 for(let i=0;i<veins;i++){
   let a=.17+i*.62/veins;
   for(const k of [-1,1])line(v,.86,sample(t=>F(a+.16*t,.9*t*k),4),.72)
 }
}
function vine(P,n,size,colors,veins=1){
 const [c,v]=colors;stroke(v,2.8,P,.86,22);
 for(let j=0;j<n;j++){let t=.075+.91*j/n,[x,y]=bez(P,t),[u,z]=bez(P,t+.01),a=Math.atan2(z-y,u-x),sg=j%2===0?1:-1;
 const ang=a+sg*R(.5,1.15),l=size*(1-.5*t)*R(.75,1.14);
 leaf(x,y,x+l*cos(ang),y+l*sin(ang),l*R(.092,.195),l*.12*sg,c,v,veins)}
}
for(const [P,n,size,c] of [
 [[30,814,240,330,-64,320,98,18],16,135,['pine','pool']],
 [[33,973,21,293,663,187,364,-20],17,157,['blue','pool']],
 [[948,1016,1146,442,717,475,773,-48],18,144,['pine','pool']],
 [[337,555,380,189,714,175,677,-64],13,178,['pine','fir']],
 [[577,629,980,286,825,256,1062,145],14,140,['blue','fir']],
 [[175,1273,342,852,899,1106,885,763],15,170,['pine','pool']],
 [[810,1214,615,1049,183,1223,-34,802],17,133,['blue','fir']]
 ])vine(P,n,size,c);
function burst(x,y,k,l,ang,range,colors){
 for(let i=0;i<k;i++){
 const t=i/(k-1),a=ang+range*t,d=l*R(.68,1.14),[c,v]=pick(colors);
 leaf(x+R(-5,5),y+R(-5,5),x+d*cos(a),y+d*sin(a),d*R(.05,.115),d*R(-.19,.18),c,v,3);
 }}
burst(239,468,9,304,-2.94,1.82,[['fir','jade'],['pool','sage']]);
burst(656,586,7,363,-1.81,1.62,[['fir','jade'],['pool','sage']]);
burst(846,740,7,253,-1.7,1.55,[['jade','sage'],['pool','pea']]);
burst(207,836,7,263,-3,1.5,[['jade','mint'],['pool','sage']]);
chapter('うずくまる朱');
const back=[139,625,151,395,353,244,565,268,804,289,943,481,875,737,844,867,672,892,429,871,193,854,122,760,139,625];
tone('rust',back,12);
stroke('ochre',3,[144,550,194,376,355,251,566,273,785,293,913,473,893,623],1,32);
const saddle=[220,526,305,251,602,204,776,373,842,430,870,534,862,611,788,508,733,474,710,500,620,420,376,434,220,526];
tone('fox',saddle,9);
const rump=[643,825,766,688,835,483,722,344,858,457,968,685,774,817,700,876,668,856,643,825];
tone('brick',rump,11);
comb([214,455,373,174,775,211,872,478],[240,614,460,253,753,447,854,661],160,['ox','rust','fox','copper','sun','sand'],[.6,2.2],[.45,.94],[.05,.32],2,10);
comb([521,275,894,309,913,715,677,850],[564,323,732,432,860,645,488,767],126,['brick','fox','ox','copper','sun'],[.7,2.4],[.67,1],[.06,.32],2,9);
comb([612,272,877,293,1008,728,758,819],[578,279,868,341,947,653,745,806],31,['rust','copper','sun','sand'],[.6,1.9],[.6,.95],[.06,.26],1,13);
const chest=[462,768,652,691,621,573,599,547,699,509,799,691,665,777,593,790,372,827,462,768];
tone('ox',chest,9);
comb([573,632,803,472,822,840,546,821],[523,727,638,697,701,782,472,774],92,['wine','brick','fox','ox','rust'],[1,3],[.66,1],[.08,.31],2,7);
chapter('火をたたむ');
const tail=[831,428,959,558,963,870,740,973,556,1064,172,1029,125,871,112,833,140,747,247,732,190,863,531,779,681,714,804,665,863,603,831,428];
tone('brick',tail,11);
const sw1=[844,453,1015,847,658,1049,303,962],sw2=[875,550,874,861,530,877,235,851],sw3=[813,497,913,787,474,761,201,795];
comb(sw1,sw2,81,['brick','rust','fox','fox','copper'],[3.9,8.9],[.7,1],[.18,.65],3,15);
comb(sw2,sw3,68,['rust','fox','copper','sun','sand'],[3.1,8.6],[.75,1],[.19,.57],3,13);
comb(sw3,sw1,216,['ox','brick','rust','sun','sand','copper'],[.67,2.2],[.59,.92],[.045,.31],2,9);
const tip=[495,1014,201,1038,50,888,140,751,165,711,205,698,245,700,181,776,304,794,428,771,370,791,376,815,356,839,394,836,419,835,463,824,425,848,423,877,387,890,437,903,460,901,531,891,475,925,469,942,433,949,456,968,486,981,566,982,537,993,530,1002,495,1014];
tone('ivory',tip,6);
comb([259,698,131,773,278,872,435,760],[235,689,109,712,186,897,457,841],55,['milk','stone','ochre','sand'],[.6,2],[.52,1],[.1,.43],2,8);
comb([222,701,38,799,125,1048,528,1003],[218,697,64,850,248,922,492,885],90,['stone','sand','ochre','ivory','milk'],[1,3],[.42,.96],[.05,.33],2,9);
comb([221,711,109,814,219,967,441,827],[235,696,11,825,219,1037,537,973],87,['stone','ochre','ivory','milk','milk'],[.62,1.8],[.57,.9],[.05,.27],2,8);
comb([895,529,974,843,800,1066,364,1012],[896,514,962,821,766,997,462,964],97,['ox','wine','brick','rust','copper','fox'],[.82,2.2],[.63,.9],[.05,.22],1.4,10);
for(let i=0;i<24;i++){const t=i/24, x=R(365,405)+t*119,y=790+212*t; stroke(pick(['milk','ivory','sand','ochre']),R(.75,2.4),[x-70,y-13,x-11,y+16,x+32,y+4,x+R(60,103),y-R(5,36)],R(.54,1),9)}
chapter('尾に隠した前足');
function paw(x,y,a,s){place(x,y,a,s,()=>{
 tone('ink',[-70,0,-81,-40,-21,-66,42,-57,77,-47,104,-15,102,29,32,21,-66,65,-70,0],6);
 for(const [u,v,d] of [[-44,-18,22],[-51,3,20],[-40,20,17]]){
  arc('slate',2.1,u,v,d+8,d,2.68,4.53,1,10);arc('black',4,u+6,v+5,d,d*.61,.7,2.9,1,10)
 }
 comb([-27,-46,9,-73,97,-58,102,11],[-29,29,11,13,33,7,85,27],40,['slate','shadow','bark','wine','brick'],[.7,2.4],[.48,.94],[.16,.42],1,6)
})}
paw(659,709,-.4,.88);paw(577,747,-.23,.94);
comb([684,535,791,664,719,682,609,701],[719,525,803,658,728,750,613,743],62,['bark','wine','ox','brick','rust'],[.66,3],[.56,1],[.11,.47],2,7)
tone('ivory',[194,654,298,572,579,689,547,709,473,767,451,797,324,771,238,760,181,710,194,654],7);
comb([192,658,209,733,315,752,404,772],[201,697,265,780,312,780,405,785],32,['stone','sand','ochre','ivory'],[.62,1.9],[.65,.99],[.11,.55],1,7);
comb([141,462,117,651,171,697,227,724],[196,422,148,662,201,690,236,699],53,['ox','copper','sun','fox','rust'],[.6,2.2],[.71,1],[.15,.51],1.4,9);
comb([581,494,769,391,846,576,661,727],[559,583,711,489,742,585,664,683],64,['wine','brick','ox','fox','rust'],[.66,2.5],[.54,.98],[.06,.4],1.6,8);
comb([564,567,719,423,836,630,649,756],[602,586,719,527,721,650,653,686],97,['wine','brick','ox','fox','rust','copper'],[.75,2.4],[.68,.95],[.065,.27],1.5,8);
comb([432,294,577,217,777,349,851,477],[373,297,508,242,730,306,850,498],37,['ox','copper','fox','sun','sand'],[.63,1.44],[.68,.89],[.09,.4],1.4,10);
chapter('耳は起きている');
place(394,579,-.117,1,()=>{
 function side(s,f){place(0,0,0,1,f,s)}
 for(let s of [-1,1])side(s,()=>{
   place(0,0,s===1?.073:-.053,1,()=>{
   const ear=[75,-103,96,-178,166,-261,231,-306,256,-281,265,-102,193,-27,147,-53,103,-69,75,-103];
   tone('ink',ear,8);stroke('ochre',1.5,[81,-120,128,-223,217,-308,232,-309,252,-283,267,-166,225,-87],.95,20);
   tone('rust',[93,-105,134,-205,175,-227,216,-257,243,-202,214,-84,190,-51,171,-55,122,-71,93,-105],4);
   tone('bark',[100,-114,132,-179,169,-223,213,-244,234,-182,216,-131,186,-76,175,-70,135,-99,100,-114],5);
   tone('wine',[119,-115,149,-162,196,-197,202,-199,209,-133,178,-130,183,-81,175,-70,135,-99,119,-115],4);
   comb([86,-116,117,-184,156,-233,219,-281],[100,-100,171,-210,191,-197,221,-250],37,['milk','sand','ivory','fox','rust'],[.6,2.1],[.63,1],[.13,.56],2,8);
   comb([157,-75,206,-118,213,-168,219,-232],[198,-57,238,-93,256,-192,234,-286],40,['rust','sand','ivory','fox','ink'],[.6,1.9],[.66,1],[.12,.56],2,8);
   comb([129,-120,123,-132,164,-198,220,-226],[190,-73,193,-103,160,-147,196,-162],50,['stone','ivory','milk','copper','bark'],[.6,2.3],[.55,.96],[.12,.6],2,7)
   for(let i=0;i<13;i++){const x=R(106,175),y=R(-131,-71);stroke(i%3?'ivory':'stone',R(.64,1.8),[x,y,x+6,y-44,x+35,y-59,x+57,y-61],.9,8)}
   });
 });
 chapter('頬にほどける冬毛');
 // Single continuous crown and pointed ruff.
 comb([-124,-140,-40,-186,64,-187,146,-122],[-148,-114,-35,-180,90,-205,153,-117],35,['sun','sand','fox','copper'],[.7,1.7],[.63,1],[.1,.48],2.5,9);
const crown=[-252,45,-184,7,-199,-159,-43,-165,40,-187,158,-152,187,-62,198,-16,218,15,247,34,198,109,118,154,35,178,12,210,-12,210,-35,178,-132,148,-220,112,-252,45];
 tone('fox',crown,8);
 for(const s of [-1,1])side(s,()=>{
 const cheek=[18,168,41,83,87,82,114,58,162,23,186,-6,191,-22,204,8,222,20,256,32,237,37,222,40,220,41,234,59,249,62,267,66,252,73,238,72,214,73,224,85,232,88,243,93,209,105,198,102,177,104,189,116,197,120,210,126,149,136,116,137,72,168,53,184,32,197,14,203,24,191,20,182,18,168];
 tone('stone',cheek,4.5);
 tone('ivory',[22,161,60,79,134,60,177,3,199,37,226,61,245,65,209,71,166,95,125,100,139,111,165,113,180,118,127,128,93,138,29,184,20,189,17,176,22,161],4.5);
 comb([31,146,110,67,185,94,252,61],[25,198,122,136,144,154,230,92],66,['milk','ochre','stone','ivory','ivory'],[.6,1.85],[.66,1],[.09,.56],2,9);
 comb([206,7,163,-13,126,97,58,112],[258,66,179,102,92,69,43,147],56,['ivory','milk','stone','sun'],[.8,2.6],[.64,.97],[.1,.5],1.4,7);
 comb([28,160,102,125,149,206,241,100],[18,175,73,133,181,172,228,119],28,['ochre','ivory','stone','milk'],[.6,1.6],[.64,.97],[.15,.47],1.4,7);
 for(let j=0;j<17;j++){
 const x=R(150,186),y=R(-36,22);
 stroke(pick(['ivory','sun','copper','rust']),R(.7,1.8),[x,y,x+23,y+37,x+46,y+46,x+R(62,86),y+R(25,52)],R(.72,1),8)
}
const temple=[23,-127,121,-167,179,-81,201,13,162,-5,160,-21,138,-38,117,-48,62,-57,23,-127];
 tone('rust',temple,5);
 comb([7,-166,164,-181,168,-38,248,19],[11,-134,129,-64,109,-7,197,25],71,['brick','copper','fox','sun','ox','rust'],[.7,2.3],[.64,.99],[.06,.45],1.8,9);
 comb([1,-175,74,-110,161,-110,188,4],[0,-146,3,-90,33,-17,132,0],78,['brick','copper','fox','sun','rust'],[.61,2],[.6,1],[.08,.31],1.4,8);
 comb([5,-150,75,-121,56,-44,162,-15],[4,-138,0,-36,22,13,48,44],52,['rust','copper','sun','fox'],[.64,2.1],[.6,1],[.12,.36],1.1,7);
 // Black spectacles resolve into a taper on the inner corner of each eye.
 tone('brick',[27,85,57,49,61,8,147,-12,115,26,120,56,44,93,36,99,30,92,27,85],3);
 comb([29,78,57,46,52,20,146,-9],[42,101,98,53,112,73,161,5],42,['fox','rust','sun','copper','ox'],[.7,2.3],[.6,1],[.13,.53],1,7);
 for(let k=0;k<12;k++){
 const x=R(94,161),y=R(75,92);stroke(pick(['ivory','milk','sand']),R(.7,1.5),[x,y,x+14,y-1,x+34,y-18,x+51,y-37],.92,7)
}
const eyelid=[43,49,79,69,113,42,153,16,130,44,105,63,81,62,61,62,52,60,43,49];
 tone('ink',eyelid,2.6);
 stroke('brick',1.5,[44,36,89,54,124,33,150,15]);
 stroke('ivory',3.6,[60,65,83,66,101,76,134,46]);
 stroke('milk',1.8,[72,70,84,72,99,71,109,68]);
 for(let j=0;j<5;j++)stroke('ink',1.3,[115+5*j,50-j*5,126+4*j,47-j*5,128+6*j,44-j*5,142+6*j,31-j*6],.92,6);
 plume('sand',[54,9],[117,-23],5,-3);
 comb([52,8,62,-19,84,-15,126,-28],[54,20,66,6,80,5,126,-20],17,['copper','milk','ivory','sun'],[.7,2.4],[.7,1],[.17,.58],1,6)
 stroke('ox',1.4,[57,31,87,30,117,8,138,-6],.54);
 stroke('ochre',2.5,[33,58,47,66,39,84,26,104]);
 });
 chapter('最後のひと息');
 tone('ivory',[-68,123,-25,86,26,87,69,123,66,153,57,186,9,210,-8,222,-57,192,-68,123],5);
 for(const s of [-1,1])side(s,()=>{
 tone('copper',[0,-44,17,-2,33,98,60,129,44,144,21,159,0,176,-9,147,-9,98,0,-44],3);
 comb([14,-49,7,45,28,90,68,139],[1,-83,7,83,-5,137,3,176],38,['ivory','copper','sun','fox','sand'],[.62,1.9],[.62,.96],[.07,.32],1.3,7);
 comb([61,107,85,148,174,105,212,76],[2,197,59,200,111,169,120,152],62,['ivory','milk','ochre','stone'],[.8,2.6],[.58,1],[.04,.39],1,7);
 stroke('bark',2,[1,185,3,197,16,202,31,197]);
 for(let k=0;k<7;k++)dot('bark',R(34,61),R(143,178),R(1.4,3.5),R(.63,.92));
 for(let k=0;k<6;k++){
   const x=R(38,65),y=144+8*k;
   const v=[x,y,128+7*k,y-56,202,114+13*k,233+R(0,52),86+24*k];
   stroke('bark',1.15,v,.58,17);stroke('milk',.92,v.map((x,i)=>i%2?x-1.3:x),.98,17)
 }
 });
 tone('ink',[-36,163,-32,150,32,150,36,163,34,175,15,191,0,192,-16,191,-34,175,-36,163],3.2);
 stroke('slate',5,[-26,162,-20,155,18,156,23,160]);
 stroke('black',4,[-25,171,-10,163,-10,176,-7,182]);
 stroke('black',4,[25,171,10,163,10,176,7,182]);
 stroke('milk',1.7,[-23,161,-20,158,-13,158,-8,158]);
 dot('milk',-1,158,2.3);
});
chapter('葉脈と星の実');
// Fold both edges of a leaf into one continuous calligraphic movement.
function feather(c,u,v,w,bend,n=9){
 const dx=v[0]-u[0],dy=v[1]-u[1],l=hypot(dx,dy),nx=-dy/l,ny=dx/l;
 const F=(t,a)=>{const h=4*t*(1-t)*bend+w*a*sin(PI*t)**.84;return [u[0]+dx*t+h*nx,u[1]+dy*t+h*ny]};
 let pts=[];const m=ceil(w/4);for(let i=-m;i<=m;i++)pts.push(...sample(t=>F((i+m)%2?t:1-t,i/m),n));
 line(c,min(w*1.1,5.2),pts);return F
}
function frond(P,n,sz,c,v){
 stroke(v,2.2,P,1,32);
 for(let i=0;i<n;i++){let t=.1+.88*i/n,B=bez(P,t),U=bez(P,t+.005),angle=Math.atan2(U[1]-B[1],U[0]-B[0]);
 for(const side of [-1,1]){
 let a=angle+side*(.56+.55*(1-t)+R(-.12,.12)),s=sz*(1-.79*t)*R(.8,1.1);
 let F=feather(c,B,[B[0]+s*cos(a),B[1]+s*sin(a)],s*.112,s*.16*side,6);
 line(v,1.2,sample(q=>F(q*.88,.15),6),.87)
 }}
}
frond([273,1045,79,1021,87,861,-10,776],13,107,'pool','sage');
frond([1040,828,788,911,927,1124,613,1129],15,132,'fir','pea');
frond([758,326,701,225,655,67,496,48],12,107,'pool','pea');
frond([19,595,141,455,-22,309,130,183],13,99,'fir','sage');
function berries(P,n){
 stroke('ochre',2.5,P,.98,25);
 for(let i=0;i<n;i++){
 let t=.12+i*.84/n, [x,y]=bez(P,t),[u,v]=bez(P,t+.01);
 let a=Math.atan2(v-y,u-x)+(i%2?-1:1)*R(.59,1.16),l=R(20,54)*(1.3-t*.8),X=x+cos(a)*l,Y=y+sin(a)*l,d=R(8,16);
 stroke('gold',1.5,[x,y,x+cos(a)*l*.7,y+sin(a)*l*.51,X-1,Y-3,X,Y],.92,6);
 dot('wine',X,Y,d*2);dot(i%3?'red':'rust',X+2,Y-1,d*1.8);
 arc('rose',2.1,X,Y,d*.69,d*.69,3.6,5.65,1,7);
 dot('ivory',X+d*.23,Y-d*.52,d*.38);
 } }
berries([716,323,916,341,818,157,974,70],12);
berries([43,766,163,498,19,632,31,428],9);
berries([472,1214,327,989,117,1172,74,1011],13);
function lily(x,y,a,s,petal='ivory',light='milk',v='ochre'){
 place(x,y,a,s,()=>{
 const B=[0,0];
 for(let i=0;i<6;i++)place(0,0,i*PI/3,1,()=>{
   let n=R(75,112),k=R(-17,17),w=R(13,21);
   const F=feather(petal,B,[0,-n],w,k,10);
   line(light,3,sample(t=>F(.06+t*.92,.7),10));
   for(const side of [-1,0,1])line(v,side===0?1.8:.86,sample(t=>F(.025+t*.81,.44*side),10),.94)
   for(let j=0;j<4;j++){const q=F(R(.22,.46),R(-.71,.71));dot('rust',...q,R(1.2,2.8))}
 });
 dot('gold',0,0,30);dot('brick',0,0,17);
 for(let i=0;i<7;i++){
  let t=i*PI*2/7+.48;
  let [x,y]=[cos(t)*R(24,38),sin(t)*R(24,38)];
  line('ox',1.7,[[0,0],[x*.6,y*.45],[x,y]]);
  line('bark',5,[[x,y],[x+sin(t)*6,y-cos(t)*6]]);
 }
 dot('ivory',-1,-2,6);
 })
}
lily(834,307,.41,.92);lily(952,388,.05,.51);
lily(157,999,-.33,1.08);lily(259,1074,.42,.49);
lily(80,188,.32,.7);
function bud(x,y,a,s){
 place(x,y,a,s,()=>{feather('pea',[0,0],[0,-74],13,-4);feather('ivory',[0,-14],[4,-82],9,4);stroke('ochre',1.2,[0,-5,-14,-43,8,-68,4,-79]);stroke('gold',1.8,[0,0,-1,20,-19,57,-20,90]);})
}
bud(913,265,.32,.84);bud(198,962,.6,.7);bud(101,928,-.6,.93);
chapter('夢の中の金糸');
for(let i=0;i<41;i++){
 const t=r(),x=312+172*t,y=360-100*sin(t*PI);
 stroke(pick(['sun','sand','fox']),R(.75,1.5),[x-21,y+31,x+2,y+17,x+39,y+15,x+71,y+13],R(.42,.84),7)
}
for (const [x,y] of [[521,747],[530,765],[543,780],[602,743]])
 stroke('slate',1.8,[x-2,y+1,x+1,y+8,x+17,y+6,x+24,y],.95,9);
const thread=[540,771,562,789,492,798,481,831,457,900,383,835,447,827,505,820,583,886,702,823,874,741,970,618,936,475,889,274,648,144,438,177,369,188,450,232,414,260,395,276,383,260,380,239];
stroke('bark',3.8,thread,.59,30);stroke('gold',2.7,thread,.93,30);stroke('milk',1.27,thread,1,30);
for(const t of [.073,.21,.46,.614,.715,.784,.922]){
 const [x,y]=bez(thread,t);dot('ox',x,y,9);dot('gold',x,y,7);dot('milk',x-1,y-1,3.3)
}
function glint(x,y,q) {
 dot('gold',x,y,q*.97,.29);
 line('gold',1.1,[[x-q,y],[x+q,y]]);
 line('gold',1.1,[[x,y-q*1.6],[x,y+q*1.6]]);
 dot('milk',x,y,q*.53)
}
for(let i=0;i<180;i++){
 let x=R(11,989),y=R(19,1180);
 let d=hypot((x-500)/412,(y-611)/410);
 if(d<1)continue;
 if(i%7===0)glint(x,y,R(3,9));else dot(pick(['gold','ivory','ochre','lime']),x,y,R(1,4),R(.56,1))
}
for(const [x,y,s] of [[208,224,9],[223,159,14],[521,108,10],[299,313,8],[749,448,6],[468,853,8],[833,813,7],[520,1101,15],[637,1066,7],[43,979,7],[861,510,9],[969,759,7],[810,1006,11],[949,562,6]])glint(x,y,s);
chapter('織り手の薄羽');
place(379,212,-.112,1,()=>{
 // Two long streamers, each with a hand-combed silk seam.
 for(const side of [-1,1])place(0,0,0,1,()=>{
    const streamer=[24,16,32,96,142,84,92,175,115,150,130,120,90,79,69,50,65,34,64,22,60,13,44,13,24,16];
    tone('bog',streamer,5);tone('mint',streamer,1.8);
    stroke('jade',3,[49,25,53,94,137,82,95,171],.95,18);
    stroke('ivory',1.6,[45,25,53,90,140,89,98,169],.98,18);
    const lower=[4,1,41,14,93,-9,100,11,117,58,75,98,56,74,41,88,23,66,23,54,11,48,3,19,4,1];
    tone('ink',lower,6);
    tone('gold',lower,3.4);
    tone('mint',[7,4,25,9,88,-3,94,10,105,54,71,87,56,66,39,77,18,58,23,44,15,39,5,23,7,4],2.4);
    for(const u of [[30,55],[49,66],[66,68],[88,60],[100,40]]){
      let [x,y]=u;
      stroke('pool',1.3,[8,6,x*.49+6,y*.27,x*.81,y*.78,x,y],.87,8);
    }
    const upper=[6,-4,38,-27,83,-87,153,-76,152,-48,140,-30,138,-17,129,-19,134,-5,125,-2,118,-8,120,13,113,10,89,16,72,29,63,22,51,21,41,33,33,21,15,28,11,17,6,-4];
    tone('black',upper,6.5);tone('sand',upper,3);
    const span=[8,-1,51,-31,72,-77,147,-74,139,-49,136,-38,131,-23,122,-14,121,-2,104,2,77,7,54,25,33,17,17,20,11,12,8,-1];
    tone('ivory',span,2);
    comb([8,5,32,-15,79,-77,149,-75],[5,5,27,43,86,-5,112,3],31,['sand','ochre','milk','lime','ivory'],[.72,1.61],[.43,.83],[.1,.73],.34,9);
    stroke('jade',4,[147,-73,118,-46,130,-5,90,4,61,11,47,19,35,17]);
    stroke('pool',1.9,[143,-72,112,-51,122,-10,86,1,60,7,46,16,28,15]);
    for(const u of [[135,-71],[133,-51],[130,-26],[119,-8],[97,4],[68,15],[48,17]]){
        const [x,y]=u;
        stroke('ochre',1.3,[6,2,x*.42,-15,x*.73,y-4,x,y],.94,11)
    }
    for(const [X,Y,Z] of [[76,-28,1],[57,41,.75]]){
      place(X,Y,-.51,Z,()=>{
        dot('ivory',0,0,34);dot('pool',0,0,30);dot('bog',2,0,24);dot('gold',3,0,17);dot('ink',3,-1,11);dot('milk',.5,-2,5.8);
        for(let j=0;j<7;j++)dot('ochre',-14+5*j,-17+abs(j-3)*1.6,1.9)
      })
    }
    for(let j=0;j<5;j++){let [x,y]=bez([143,-72,112,-51,122,-10,86,1],.2+.16*j);dot('pool',x+7,y+2,4.4);dot('milk',x+7,y+1,2.7)}
    stroke('ivory',2.4,[4,-12,10,-34,17,-63,35,-59]);
    for(let j=0;j<9;j++){const [x,y]=bez([4,-12,10,-34,17,-63,35,-59],.19+j*.084);line('gold',1.4,[[x,y],[x-6,y-7]])}
 },side);
 feather('bark',[0,-12],[0,38],9,0);
 feather('gold',[0,-13],[0,35],6.2,0);
 for(let y=2;y<=30;y+=5)arc('ochre',1.7,0,y,6.5,1.95,0,PI,1,7);
 dot('ink',0,-11,22);dot('sand',0,-12,17);dot('milk',-1,-14,11);
});
ch.at(-1).to=p.count;
const page=p.snapshot();
console.log('TOTAL',p.count,points,new Set(page.strokes.map(s=>s.color)).size,'seconds',A.timing(page).duration/1000);
fs.writeFileSync('strokes.json',A.serialize(page));
fs.writeFileSync('chapters.json',JSON.stringify(ch,null,2)+'\n');
fs.writeFileSync('review/final.svg',A.svg(page));
