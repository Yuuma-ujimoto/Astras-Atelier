#!/usr/bin/env node
'use strict';
// 銅版画のように、空、水、街、天球儀の順にペン先を運ぶ。入力画像・外部素材なし。
const {pen, validate, svg, timing} = require('../../atelier/engine.js');
const fs = require('node:fs');
const W=1600,H=980, PI=Math.PI, TAU=2*PI, {sin,cos,hypot,sqrt,pow,atan2}=Math;
const C={
  paper:'#101724', slate:'#344054', dusk:'#444562', plum:'#635068', mauve:'#795767', ash:'#938088',
  navy:'#193047', petrol:'#254b60', marine:'#36738a', aqua:'#52a2a4', jade:'#76c5b7', foam:'#b7ded0',
  coal:'#141e2b', shale:'#293540', rock:'#4a4f57', copper:'#ab6760', rust:'#734e53', sienna:'#b78164',
  brass:'#cb9e68', wheat:'#e4bc81', saffron:'#f4d5a1', chalk:'#ffe8bf', dawn:'#f6a881',
  ink:'#788aa3', blue:'#5b7393', violet:'#8c779f', bloom:'#c08b8c'
};
const p=pen({title:'潮の天球儀',version:2,width:W,height:H,paper:C.paper,ink:C.brass});
let seed=0x4a6f4123;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const between=(a,b)=>a+(b-a)*rnd(), choose=a=>a[Math.floor(rnd()*a.length)], round=x=>+x.toFixed(1);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), lerp=(a,b,t)=>a+(b-a)*t;
const chapters=[];
function chapter(title){chapters.push({title,from:p.count+1})}
function line(color,w,o,pts){
  const v=[];
  for(const [x,y] of pts){
    const np=[round(clamp(x,1,W-1)),round(clamp(y,1,H-1))];
    if(!v.length||v.at(-1)[0]!==np[0]||v.at(-1)[1]!==np[1])v.push(np);
  }
  if(v.length<2)return;
  p.down(...v[0],+w.toFixed(2),+o.toFixed(3),C[color]);
  for(let i=1;i<v.length;i++)p.move(...v[i]);
  p.up();
}
function curve(color,w,o,n,fn){line(color,w,o,Array.from({length:n+1},(_,i)=>fn(i/n)))}
function arc(color,w,o,cx,cy,rx,ry,skew,a,b,n=70){
  const ca=cos(skew),sa=sin(skew);
  curve(color,w,o,n,t=>{const q=lerp(a,b,t),x=rx*cos(q),y=ry*sin(q);return[cx+ca*x-sa*y,cy+sa*x+ca*y]});
}
const d=(x,y)=>hypot(x-834,(y-386)*1.025);
function segments(samples,valid,col,w,o){
  let r=[];for(const v of samples){if(valid(...v))r.push(v);else{if(r.length>1)line(col,w,o,r);r=[]}}
  if(r.length>1)line(col,w,o,r);
}
chapter('日暮れの紙');
for(let i=0;i<355;i++){
  const x=between(10,1580), y=between(16,680), l=between(16,290);
  const col=y<200?choose(['slate','dusk','navy']):y<430?choose(['slate','dusk','plum','navy']):choose(['plum','mauve','dusk','rust']);
  const pts=Array.from({length:12},(_,j)=>{const t=j/11;return[x+t*l,y+7*sin(t*1.8+x*.01)+11*sin((x+t*l)*.003)]});
  segments(pts,(xx,yy)=>d(xx,yy)>188&&xx<W-10,col,between(.5,2.3),between(.13,.36));
}
const clouds=[[330,269,440,38],[82,478,463,72],[1070,164,420,32],[1118,363,458,59],[500,575,710,51],[1120,539,440,57],[110,108,278,33]];
for(const [x,y,len,th] of clouds){
  for(let k=0;k<46;k++){
    const u=rnd(), xx=x+u*len, yy=y+between(-1,1)*th*(.26+.74*sin(PI*u)),
      span=between(10,146)*(.4+.6*sin(PI*u));
    const col=choose(['plum','dusk','mauve','ash','slate','rust']);
    segments(Array.from({length:10},(_,i)=>{let t=i/9;return[xx+span*t,yy-9*t+4*sin(t*3+u*11)]}),
      (a,b)=>d(a,b)>189&&a<W-15,col,between(.5,2.05),between(.12,.52));
  }
}
for(let i=0;i<185;i++){
  const x=between(24,1574),y=between(22,528);
  if(d(x,y)<214||rnd()<y/910)continue;
  const l=between(.45,2.6), c=choose(['ash','blue','wheat','saffron','foam']);
  line(c,between(.65,1.6),between(.25,.85),[[x-l,y+.4],[x+l,y-.4]]);
  if(l>2.24)line(c,.65,.52,[[x,y-l*1.9],[x,y+l*1.9]]);
}
// 手前の地形とは違うごく細い鉛筆の稜線。いちばん奥に一本の地平線が残る。
chapter('遠い山と入江');
function ridge(xs,rough=.6){
  return x=>{
    let i=0;while(i+1<xs.length-1&&x>xs[i+1][0])i++;
    const [a,b]=xs[i],[c,e]=xs[i+1],f=clamp((x-a)/(c-a),0,1);
    return lerp(b,e,f)+sin(PI*f)*rough*(6*sin(x*.15)+3*sin(x*.039)+2*sin(x*.51));
  }
}
const west=ridge([[0,381],[70,404],[126,480],[157,465],[202,508],[246,447],[281,483],[333,433],[370,482],[405,495],[435,536],[465,516],[510,568],[556,574],[619,626],[674,638],[738,657],[796,663]]);
const east=ridge([[822,671],[941,638],[998,606],[1036,616],[1070,562],[1106,531],[1147,549],[1210,483],[1255,505],[1303,401],[1338,436],[1377,380],[1405,433],[1434,447],[1514,367],[1600,342]]);
for(const [a,b,rf] of [[2,795,west],[823,1598,east]]){
  for(let k=21;k>=0;k--){
    const gap=k*2.7;
    curve(k===0?'ash':choose(['plum','dusk','ash','slate','mauve']),k===0?1.6:between(.7,1.6),k===0?.8:between(.19,.47),190,t=>{
      let x=lerp(a,b,t);return[x,rf(x)+gap+sin(x*.021+k*.73)*k*.41];
    });
  }
  for(let i=0;i<230;i++){
    const x=between(a,b),y=rf(x)+between(3,99),q=between(5,71),dir=x<800?1:-1;
    line(choose(['slate','dusk','mauve','ash','plum','navy']),between(.65,1.95),between(.15,.54),[[x,y],[x+dir*q*.36,y+q*.24],[x+dir*q,y+q*.6]]);
  }
}
const shoreL=ridge([[0,578],[103,599],[190,646],[267,648],[330,688],[384,682],[464,715],[528,733],[574,741],[627,769],[643,795],[595,852],[566,915],[490,980]],.65);
const shoreR=ridge([[1040,720],[1112,696],[1205,682],[1266,648],[1323,663],[1411,610],[1505,593],[1600,556]],.75);
const occupied=[];
function coast(x,y){
  if(y<720)return (x<642&&x<580&&y>shoreL(x))||(x>=1040&&y>shoreR(x));
  const left=y<790? lerp(484,641,(y-720)/70):y<854?lerp(641,595,(y-790)/64):lerp(595,491,(y-854)/126);
  const right=y<766?lerp(1040,1118,(y-720)/46):y<836?lerp(1118,1060,(y-766)/70):lerp(1060,1176,(y-836)/144);
  return x<left||x>right;
}
chapter('海峡の潮目');
for(let i=0;i<520;i++){
  const y=between(646,975),scale=(y-620)/355, x=between(190,1420),l=between(5,85)*(.24+scale);
  const ref=850+17*sin(y*.053)+12*sin(y*.091);
  const pool=Math.abs(x-ref)<34+99*scale;
  const col=pool?choose(['brass','sienna','petrol','mauve','aqua','copper','wheat']):choose(['navy','petrol','marine','slate','blue','aqua','plum']);
  segments(Array.from({length:10},(_,j)=>{let t=j/9;return[x+l*t,y+sin(x*.06+t*2)*2.2*scale+t*between(-.65,.65)]}),
    (xx,yy)=>xx>0&&xx<W&&!coast(xx,yy),col,between(.55,2.7)*(.62+.52*scale),between(.21,.68));
}
for(let i=0;i<90;i++){
  let y=between(727,977), k=(y-727)/250, x=850+between(-27,27)*(.35+k*2)+11*sin(y*.092), l=between(8,74)*(.18+k);
  line(choose(['brass','sienna','wheat','saffron','copper','bloom','foam']),between(.6,2.3),between(.31,.89),[[x-l,y],[x-3,y-1.2],[x+l*.57,y+.9]]);
}
chapter('両岸の段々街');
const leftContour=[[4,578],[103,599],[190,646],[267,648],[330,688],[384,682],[464,715],[528,733],[574,741],[627,769],[643,795],[595,852],[566,915],[492,978]];
const rightContour=[[1598,556],[1505,593],[1411,610],[1323,663],[1266,648],[1205,682],[1112,696],[1041,720],[1084,738],[1118,766],[1093,801],[1060,836],[1088,873],[1154,918],[1176,978]];
for(const [side,path] of [[-1,leftContour],[1,rightContour]]){
  for(let k=0;k<35;k++){
    const gap=1+k*3.1;
    let pts=path.map(([x,y],j)=>[x+side*gap*(.82+.17*sin(j*1.3)),y+gap*(.48+.1*sin(j+k*.9))]);
    line(choose(['shale','rock','plum','blue','rust','slate','coal']),between(.8,2.35),between(.3,.69),pts);
  }
  for(let i=0;i<470;i++){
    const j=Math.floor(rnd()*(path.length-1)),[a,b]=path[j],[c,e]=path[j+1],t=rnd();
    const x=lerp(a,c,t)+side*between(7,286),y=lerp(b,e,t)+between(4,191),s=between(3,28);
    if(!coast(x,y)||x<5||x>1595||y>971)continue;
    const pts=[[x-side*s*.22,y-s*.42],[x,y],[x+side*s*.51,y+1.5],[x+side*s,y+s*.59]];
    if(pts.every(v=>coast(...v)))line(choose(['shale','rock','blue','rust','mauve','petrol','ash','coal']),between(.5,2.5),between(.22,.68),pts);
  }
}
function bld(x,y,s,lit,kind=0){
  let w=s*between(.62,1.1), h=s*between(.78,1.65), off=s*.30, t=y-h,
    c=choose(['sienna','copper','ash','brass','mauve','rock','blue','wheat']);
  const poly=[[x,y],[x,t],[x+w,t+s*.13],[x+w,y+s*.12],[x,y]];
  line(c,.8+s*.032,.84,poly);
  line(choose(['rock','rust','blue','plum']),.75+s*.03,.83,[[x+w,y+s*.12],[x+w+off,y-s*.10],[x+w+off,t-s*.13],[x+w,t+s*.13]]);
  line(c,.8+s*.037,.84,[[x-s*.08,t],[x+w*.4,t-h*(kind===1?.58:.26)],[x+w+off,t-s*.13]]);
  if(s>10)line(c,.55+s*.012,.46,[[x+s*.17,y-s*.18],[x+s*.17,t+s*.21],[x+w*.82,t+s*.27]]);
  if(lit){for(let j=0;j<(s>17?3:2);j++){
    let q=x+w*(.2+j*.24), u=t+s*.46+(j%2)*s*.17;
    line(choose(['wheat','saffron','dawn','bloom','brass']),.72+s*.049,.91,[[q,u],[q+s*.04,u+s*.16]]);
  }}
  if(kind===1)line('wheat',.64+s*.022,.87,[[x+w*.4,t-h*.58],[x+w*.4,t-h*.91]]);
}
for(const [side,path] of [[-1,leftContour],[1,rightContour]]){
  for(let r=0;r<3;r++){
    let count=r===0?63:r===1?44:30;
    for(let i=0;i<count;i++){
      const f=(i+between(.03,.82))/count, j=Math.min(path.length-2,Math.floor(f*(path.length-1))),u=f*(path.length-1)-j;
      const x=lerp(path[j][0],path[j+1][0],u)+side*(r*between(49,125)+between(10,36)),
        y=lerp(path[j][1],path[j+1][1],u)+r*between(3,49)+between(3,26),size=(4.4+pow(clamp((y-550)/430,0,1),1.4)*19)*between(.59,1.41);
      if(x<7||x+size*1.5>1593||y>965||occupied.some(([u,v,q])=>hypot(x-u,(y-v)*1.8)<Math.min(q,size)*.82))continue;
      occupied.push([x,y,size]); bld(x,y,size,rnd()>.28,i%11===0?1:0);
    }
  }
  const y=side<0?861:869,x=side<0?536:1126;
  line('wheat',1.2,.9,[[x-8,y],[x-7,y-38],[x+7,y-39],[x+8,y],[x-8,y]]);
  line('copper',1.6,.8,[[x-11,y-39],[x,y-57],[x+11,y-39],[x-11,y-39]]);
  line('chalk',3,.95,[[x-2,y-33],[x+2,y-33]]);
  for(let i=0;i<14;i++){
    const xx=x-side*between(4,98), yy=y+between(15,60),l=between(2,15);
    if(!coast(xx,yy))line(choose(['copper','wheat','sienna','aqua']),between(.8,1.9),between(.38,.78),[[xx-l,yy],[xx+l,yy]]);
  }
}
chapter('蝕と天球儀');
// 冷たい球面の縁に、光が回り込む。楕円は傾きを変え、交差する天球儀の環にする。
for(let i=0;i<189;i++){
  const a=between(0,TAU), k=between(0,1), r=184+pow(k,1.6)*42, lit=.5+.5*cos(a-3.83);
  let l=between(2.2,21)*(1.05-k*.68);
  curve(choose(lit>.58?['brass','dawn','mauve','wheat','rust','copper']:['blue','violet','mauve','plum','marine']),between(.55,1.7),between(.12,.58)*(1-k*.53),8,t=>{
    const rr=r+l*t, q=a+sin(t*2)*.025*(.22+k);return[834+rr*cos(q),386+rr*sin(q)/1.025];
  });
}
for(let i=0;i<125;i++){
  const a=between(0,TAU), r=between(96,176),g=between(2,11), x=834+cos(a)*r,y=386+sin(a)*r*.974;
  line(choose(['navy','plum','slate','dusk','petrol','violet']),between(.55,1.3),between(.2,.48),
    [[x-g,y+g*.1],[x,y],[x+g*.68,y+g*.18]]);
}
// 暗い月の内縁に細い筆を重ね、光の厚さをつくる。
{
 const saved=seed;
 for(let j=0;j<277;j++){
   const a=between(2.60,4.96), warm=pow(Math.max(0,cos(a-3.77)),1.8);
   if(rnd()>warm*.94+.11)continue;
   const sep=pow(rnd(),1.57)*19, r=183-sep, span=between(.027,.20)*(.36+warm);
   arc(choose(['sienna','copper','dawn','brass','wheat','bloom','rust']),
     between(.48,1.6),between(.21,.69)*(.94-sep*.032),834,386,r,r/1.025,0,a,a+span,9);
 }
 for(let j=0;j<141;j++){
   const a=between(2.35,5.12), warm=pow(Math.max(0,cos(a-3.71)),2.4), r=187+pow(rnd(),1.4)*32;
   if(rnd()>warm*.83+.08)continue;
   arc(choose(['copper','sienna','brass','wheat','mauve','dawn']),between(.5,2.4),
     between(.21,.77)*(.91-(r-187)*.019),834,386,r,r/1.025,0,a,a+between(.018,.12),9);
 }
 seed=saved;
}
arc('rust',2.8,.83,834,386,184,179.5,0,0,TAU,149);
arc('brass',3.4,.84,834,386,184.7,180.3,0,2.48,5.05,72);
arc('chalk',1.65,.97,834,386,186.1,181.6,0,3.0,4.49,57);
arc('dawn',1,.96,834,386,192,187,0,3.2,4.12,32);
arc('aqua',1.3,.82,834,386,185.4,180.8,0,.05,1.38,48);
const orbits=[
 {rx:363,ry:85,rot:-.32,c:['petrol','brass','saffron'], n:97},
 {rx:343,ry:102,rot:.30,c:['plum','copper','wheat'], n:83},
 {rx:254,ry:53,rot:-1.163,c:['navy','marine','foam'], n:64},
 {rx:238,ry:79,rot:.93,c:['plum','violet','bloom'], n:54},
 {rx:271,ry:259,rot:.08,c:['petrol','marine','jade'], n:71}
];
function ep(r,a,f=1){let x=f*r.rx*cos(a),y=f*r.ry*sin(a);return[834+x*cos(r.rot)-y*sin(r.rot),386+x*sin(r.rot)+y*cos(r.rot)]}
for(const [i,r] of orbits.entries()){
  // Dots along the rear half, polished inlaid stripes along the visible half.
  for(let k=0;k<r.n;k++){
    let a=k/r.n*TAU, b=a+TAU/r.n*between(.46,.94);
    if(sin(a)<-.02&&d(...ep(r,a))<184)continue;
    curve(r.c[sin(a)>.05?1:0],between(.8,2.3),between(.36,.85),5,t=>ep(r,lerp(a,b,t),1));
    if(k%2===0)line(r.c[k%10===0?2:1],k%10===0?1.15:.72,k%10===0?.9:.58,[ep(r,a,1.018),ep(r,a,k%10===0?1.069:1.033)]);
  }
  for(let j=0;j<5;j++){
    const a=between(.1,.44)+j*.24,b=a+between(.19,.55);
    curve(j%2===0?r.c[2]:r.c[1],between(.65,2),between(.53,.95),21,t=>ep(r,lerp(a,b,t),1+between(-.0011,.0011)));
  }
}
// 八つの窓を持つ小舟を輪の外に置いて、構造物の大きさを測れる目盛りにする。
function node(x,y,s,col){
  arc('rust',s*.13,.81,x,y,s,s*.85,.21,0,TAU,19);
  arc(col,s*.13,.94,x,y,s*.83,s*.7,.21,2.5,5.25,16);
  line('chalk',s*.27,.94,[[x-s*.11,y+s*.1],[x+s*.11,y-s*.1]]);
  line(col,s*.10,.75,[[x-s*1.7,y],[x-s*.9,y],[x+s*.7,y],[x+s*1.7,y]]);
}
for(const [x,y,s,col] of [[493,477,8,'wheat'],[1167,288,10,'foam'],[1039,550,7,'dawn'],[845,131,8,'jade'],[626,207,6,'blue'],[899,595,6,'bloom'],[1314,228,7,'saffron']])node(x,y,s,col);
chapter('方舟と係留塔');
function cubic(a,b,c,e,t){let u=1-t;return[0,1].map(i=>u*u*u*a[i]+3*u*u*t*b[i]+3*u*t*t*c[i]+t*t*t*e[i])}
function bez(col,w,o,pts,n=35){curve(col,w,o,n,t=>cubic(...pts,t))}
const top=[[547,557],[664,603],[960,544],[1087,472]], bottom=[[547,557],[657,738],[1018,631],[1087,472]];
for(let i=0;i<83;i++){
  const f=i/82, a=cubic(...top,f), b=cubic(...bottom,f); let k=between(.67,1);
  line(choose(['shale','coal','navy','petrol','rust','rock','blue']),between(1.05,3.9),between(.50,.92),
    [a,[lerp(a[0],b[0],.4)-3,lerp(a[1],b[1],.4)], [lerp(a[0],b[0],k),lerp(a[1],b[1],k)]]);
}
for(let i=0;i<19;i++){
  let u=i/18;
  curve(choose(['rock','copper','sienna','plum','brass','aqua']),i===0||i===18?2.1:between(.65,1.65),i===0||i===18?.93:between(.36,.78),82,t=>{
    let a=cubic(...top,t),b=cubic(...bottom,t);return [lerp(a[0],b[0],u),lerp(a[1],b[1],u)+sin(t*21+i)*sin(t*PI)*.9];
  });
}
bez('saffron',2,.97,top,85);
bez('wheat',1.7,.96,bottom,85);
bez('marine',2.4,.84,[[569,584],[667,750],[1013,649],[1068,518]],78);
for(let i=0;i<75;i++){
  const t=.08+i*.84/75, a=cubic(...top,t), b=cubic(...bottom,t), v=(i%2===0?.42:.51)+between(-.02,.02);
  let x=lerp(a[0],b[0],v), y=lerp(a[1],b[1],v);
  const l=(.4+sin(t*PI))*between(1.5,5);
  line(choose(['wheat','sienna','saffron','dawn','aqua','brass']),between(.72,1.7),between(.69,.96),[[x-l,y+.7],[x+l,y-.8]]);
}
const towers=[[611,566,18],[659,566,24],[714,562,30],[773,553,38],[833,539,36],[886,525,29],[945,505,24],[984,486,16]];
for(const [i,[x,y,s]] of towers.entries()){
  const y2=y-s*1.78, w=s*.74;
  line('wheat',1.22,.91,[[x-w/2,y],[x-w/2,y2],[x,y2-s*.48],[x+w/2,y2-2],[x+w/2,y],[x-w/2,y]]);
  line('copper',1.22,.88,[[x+w/2,y],[x+w*.82,y-8],[x+w*.82,y2-6],[x,y2-s*.48]]);
  for(let k=0;k<17;k++){
    const f=between(.05,.96),a=x-w/2+w*f,b=y2+s*between(.1,1.66);
    line(choose(['rust','mauve','sienna','wheat','dawn','saffron']),between(.7,1.25),between(.28,.86),[[a,b],[a+1.3,b+s*between(.06,.18)]]);
  }
  line('brass',1.3,.9,[[x,y2-s*.48],[x,y2-s*.8],[x+5,y2-s*.77]]);
  if(i===3||i===4){
    bez('chalk',1,.75,[[x,y2-s*.8],[x-s*.05,y2-s*2.5],[x-s*.61,y2-s*4.25],[x-s*2,y2-s*6]],42);
    bez('aqua',.86,.62,[[x+w/2,y2],[x+s*.59,y2-s*2.4],[x+s*1.18,y2-s*3.7],[x+s*2.1,y2-s*6.8]],44);
  }
}
for(const [a,b] of [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]]){
  const [x,y,s]=towers[a],[u,v,q]=towers[b], y1=y-s*2.58,y2=v-q*2.58;
  bez('wheat',.89,.69,[[x,y1],[x+15,y1+21],[u-8,y2+29],[u,y2]],23);
}
function cable(a,b,dir){
  const [x,y]=a,[u,v]=b;
  for(let i=0;i<5;i++)bez(i%2?'aqua':'brass',i===0?1.5:.73,i===0?.8:.49,
   [[x+i*3,y],[lerp(x,u,.37),lerp(y,v,.28)+46+6*i],[lerp(x,u,.78),lerp(y,v,.53)+58+4*i],[u+i*dir*2,v]],46);
}
cable([575,590],[537,823],1);cable([1048,530],[1126,811],-1);
cable([641,630],[557,841],1);cable([997,578],[1143,820],-1);
// Masts of small ferries, and the last light at the prow.
chapter('灯りを渡す');
for(const [x,y,s] of [[770,792,12],[943,856,15],[722,900,21],[875,934,28],[978,758,6],[848,747,8],[1031,934,14],[688,846,9],[801,872,8],[920,783,7]]){
 line('wheat',.93,.89,[[x-s,y],[x-s*.52,y+s*.24],[x+s*.51,y+s*.16],[x+s,y-s*.09]]);
 line('copper',.76,.8,[[x-s,y],[x+s,y-s*.09]]);
 line('foam',.75,.87,[[x,y],[x-1,y-s*.9],[x+s*.49,y-s*.15],[x,y-s*.15]]);
 line('chalk',1.57,.95,[[x-s*.37,y-.8],[x-s*.25,y-.9]]);
 for(let i=0;i<7;i++){let u=between(1,3.0),q=between(-1,1),z=between(2,13)*s/18;
 line(choose(['marine','foam','sienna','petrol']),between(.55,1.38),between(.26,.68),[[x+s*q-z,y+s*u*.59],[x+s*q+z,y+s*u*.59-1.6]]);
 }
}
for(const [x,y] of [[1087,472],[338,679],[280,639],[1267,644],[1264,673],[539,815],[1125,811],[843,132]]){
  line('saffron',1.65,.99,[[x-2.2,y],[x+2.2,y]]);
  line('chalk',.94,.98,[[x,y-3.2],[x,y+3.2]]);
}
node(1087,472,6,'dawn');
const page=validate(p.snapshot());
chapters.forEach((x,i)=>x.to=(chapters[i+1]?.from??(p.count+1))-1);
if(process.argv[2]==='--write'){
  fs.writeFileSync(__dirname+'/strokes.json',JSON.stringify(page)+'\n');
  fs.writeFileSync(__dirname+'/review/final.svg',svg(page));
  fs.writeFileSync(__dirname+'/chapters.json',JSON.stringify(chapters,null,2)+'\n');
} else process.stdout.write(JSON.stringify(page)+'\n');
console.error(JSON.stringify({strokes:p.count,points:page.strokes.reduce((n,x)=>n+x.points.length,0),colors:new Set(page.strokes.map(x=>x.color)).size,seconds:timing(page).duration/1000,chapters}));
