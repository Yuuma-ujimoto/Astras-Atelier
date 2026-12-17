'use strict';
const B=require('../../../atelier/expressiveness/brush.js');
const fs=require('node:fs'), path=require('node:path'), z=require('node:zlib');
const base=path.join(__dirname,'..');
const d=B.create('潮をほどく手',1120,840);
d.paper={color:'#142b35',tooth:.82,seed:6092};
d.layers=[
 ['draft','重心の下描き','sketch',false],['water','潮と光'],['bed','岩棚・海藻'],['rear','奥の腕'],['body','頭と外套'],['front','手前の腕'],['face','目と吸盤'],['wake','浮遊粒子・浮き色']
].map(([id,name,role='paint',visible=true])=>({id,name,role,visible,opacity:1}));
let n=0,seed=17351;
const rand=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296};
function s(l,kind,c,w,o,pts,opts={}){
 const keys=pts.map(([x,y,p=1,a=1,color])=>({at:[x,y],p,a,...(color?{color}:{})}));
 const obj={id:'mark-'+(++n),layer:l,style:{medium:kind,color:c,size:w,opacity:o,...opts},keys:B.sculpt(keys,.9)};
 d.strokes.push(obj);
 return obj;
}
const ink=(l,c,w,o,pts,opts={})=>s(l,'ink',c,w,o,pts,opts);
const wash=(l,c,w,o,pts,opts={})=>s(l,'watercolor',c,w,o,pts,{mix:0,...opts});
const dry=(l,c,w,o,pts,opts={})=>s(l,'dry',c,w,o,pts,{follow:true,...opts});
const flat=(l,c,w,o,pts,opts={})=>s(l,'flat',c,w,o,pts,{shape:'round',...opts});
const line=(l,c,w,o,pts,opts={})=>ink(l,c,w,o,pts,{taperIn:7,taperOut:12,...opts});
const dot=(l,c,x,y,w,o)=>ink(l,c,w,o,[[x-.15,y],[x+.15,y]]);
// Three compositions explored in thumbnail: starburst, horizontal crevice, diagonal drift.
// Diagonal entry gives the mantle a counterweight and lets the arms cut through open water.
s('draft','pencil','#8a9290',3,.9,[[789,247],[685,418],[610,486],[425,590],[264,507],[163,443]]);
s('draft','pencil','#8a9290',3,.9,[[640,363],[706,284],[786,252],[848,291],[824,350],[745,395]]);
s('draft','pencil','#8a9290',3,.9,[[105,614],[261,647],[369,744],[670,809]]);
// Cool water: interrupted washes, not evenly spaced rays.
wash('water','#3e706e',169,.37,[[189,5,.6],[301,125,.66],[400,205,.9],[521,259,.91],[593,306,.6],[679,398,.18]],{taperOut:126});
wash('water','#386c6a',174,.33,[[443,0,.45],[488,72,.76],[565,146,1],[670,184,.84],[776,195,.62],[913,223,.30]],{taperOut:100});
wash('water','#315955',182,.31,[[110,147,.5],[251,205,1],[349,246,.81],[507,298,.42],[667,367,.12]],{taperOut:106});
wash('water','#42655f',155,.25,[[643,2,.82],[693,53,1],[796,109,.9],[975,122,.44],[1119,160,.21]],{taperOut:106});
wash('water','#285352',116,.44,[[37,427,.5],[182,375,.77],[332,377,1],[452,386,.86],[582,410,.4],[646,465,.12]],{taperIn:37,taperOut:62});
wash('water','#091d2a',180,.5,[[0,688,1],[316,714,.74],[605,779,1],[860,799,1],[1118,793,1]]);
wash('water','#0d202c',154,.51,[[1102,339,.4],[1068,480,.9],[1097,645,1],[1090,830,.8]]);
// Narrow sideways currents in several pools, with unlike lengths and worn dry edges.
[
 [[43,223,.12],[136,230,.58],[216,248,.7],[291,250,.24]],
 [[125,270,.13],[215,265,.67],[299,278,.78],[384,294,.12]],
 [[264,311,.2],[383,313,1],[468,329,.18]],
 [[5,344,.47],[108,331,1],[191,337,.28]],
 [[787,155,.18],[861,151,1],[985,158,.34]],
 [[849,365,.14],[956,371,.88],[1036,385,.42],[1120,391,.14]],
 [[66,548,.15],[142,546,.81],[227,556,.31]],
 [[897,583,.1],[1007,573,1],[1102,585,.43]],
 [[576,722,.22],[701,718,.91],[827,730,.51]],
 [[278,803,.3],[409,802,.88],[494,813,.31]]
].forEach((q,i)=>dry('water',i%3?'#64857a':'#487871',[14,6,10,8,12,13,8,11,6,11][i],.33,q,{aspect:.31,taperIn:16,taperOut:26}));
for(let i=0;i<120;i++){
 const x=22+rand()*1076,y=20+rand()*720;
 if(rand() < .65 && (y>225&&x>445&&x<890&&y<630)) continue;
 const k=rand();
 const size=.65+k*k*4.1;
 if(k>.93) dry('water','#8c9c78',size*1.3,.37,[[x-3,y+1,.24],[x,y,.86],[x+5,y-.5,.23]]);
 else dot('water',i%3?'#829b87':'#678b81',x,y,size,.11+rand()*.27);
}
// A broken slate ledge in the lower left; no continuous horizon.
[
 [148,'#11232a',[[0,724,1],[81,705,.95],[136,725,.92],[198,729,.86],[253,777,.83],[313,797,.76],[360,836,.5]]],
 [116,'#102229',[[0,809,1],[116,820,.89],[244,832,.78],[372,838,.43]]],
 [68,'#243b3b',[[0,681,.9],[58,662,.86],[117,677,1],[169,698,.66],[207,728,.42]]],
 [52,'#2b4141',[[21,691,.7],[81,674,.75],[123,687,.86],[168,704,.59],[208,732,.31]]],
 [64,'#1c3234',[[85,733,.8],[141,713,.76],[203,722,.87],[258,752,.83],[287,792,.5],[337,811,.14]]],
 [50,'#314846',[[0,680,.52],[72,662,.71],[118,672,.49],[162,687,.21]]],
 [63,'#1a3031',[[273,812,.54],[320,795,.81],[378,804,.57],[422,838,.23]]]
].forEach(([w,c,q])=>flat('bed',c,w,1,q,{taperOut:29,grain:.20}));
[
 [[0,674,.79],[51,669,.98],[72,655,.42],[108,668,.3],[155,680,.17]],
 [[30,687,.17],[65,674,.8],[107,684,.58],[136,698,.25]],
 [[75,709,.29],[139,711,.8],[178,727,.62],[212,733,.17]],
 [[143,736,.18],[184,735,.63],[224,752,.97],[260,773,.22]],
 [[0,756,.27],[45,744,.57],[100,757,.94],[159,772,.17]],
 [[159,768,.17],[200,761,.63],[227,775,.97],[263,823,.14]],
 [[286,811,.17],[335,792,.76],[375,800,.42],[420,828,.17]],
 [[25,812,.17],[105,799,.68],[169,807,.72],[215,819,.17]]
].forEach((q,i)=>dry('bed',i%2?'#829374':'#618177',13-(i%3)*2,.53,q,{aspect:.44,taperOut:17}));

function strand(q,w,c,op) {return ink('bed',c,w,op,q,{taperOut:22});}
strand([[73,666,.91],[89,632,.9],[81,607,.71],[61,588,.49],[57,566,.18]],6,'#476957',.93);
strand([[82,646,.89],[99,628,.86],[107,602,.5],[97,580,.23]],4,'#6a8060',.9);
strand([[89,626,.7],[73,617,.6],[65,607,.24]],4,'#668460',.76);
strand([[98,630,.61],[122,614,.49],[130,602,.29]],5,'#61755c',.79);
strand([[38,672,.92],[34,648,.8],[18,634,.53],[10,621,.16]],5,'#4c6b55',.88);
strand([[164,711,.81],[170,680,.71],[185,659,.31]],4,'#385b4d',.89);
strand([[159,709,.7],[151,687,.65],[138,673,.31]],3,'#3e5e51',.78);
strand([[223,752,.89],[230,727,.72],[245,713,.37],[261,712,.14]],4,'#5a7560',.7);
strand([[242,764,.89],[252,745,.67],[270,737,.24]],4,'#4b6c59',.74);
[
 [[0,686,.31],[41,674,.74],[59,674,.59],[69,664,.23]],
 [[55,694,.23],[91,686,.87],[115,693,.74],[123,703,.55],[147,707,.36]],
 [[111,720,.17],[132,720,.71],[160,728,.83],[179,736,.33]],
 [[12,738,.53],[52,728,.33],[78,732,.62],[108,743,.59],[145,743,.27]],
 [[173,760,.25],[211,761,.88],[238,776,.48],[250,786,.20]],
 [[279,817,.17],[308,806,.48],[344,802,.87],[367,808,.48],[389,821,.37]],
 [[24,823,.19],[72,805,.56],[105,808,.68],[139,814,.42]],
 [[29,766,.19],[61,759,.56],[97,768,.68],[115,777,.42]]
].forEach((q,i)=>dry('bed',i%3?'#70857b':'#a6997a',i%3?8:5,.48,q,{aspect:.78,grain:.82,taperOut:15}));
[
 [[23,700,.75],[64,696,.90],[85,701,.64],[100,711,.22]],
 [[119,716,.21],[149,725,.92],[171,741,.89],[186,745,.42]],
 [[151,754,.29],[168,752,.64],[182,758,.88],[192,774,.54],[213,779,.25]],
 [[48,758,.25],[60,754,.73],[80,756,.98],[108,768,.89],[128,769,.30]],
 [[221,792,.24],[236,801,.84],[260,809,.89],[269,827,.31]],
 [[283,822,.26],[310,815,.84],[324,809,.89],[337,813,.31]]
].forEach(q=>line('bed','#10272c',4.5,.78,q,{grain:.46}));
for(let i=0;i<165;i++){
 const x=rand()*389,y=657+rand()*176;
 const slant=663+Math.max(0,x-65)*.48;
 if(y<slant||y>slant+72+rand()*38)continue;
 const k=rand(),c=k<.38?'#8b927b':k<.69?'#586f68':'#132a30';
 dot('bed',c,x,y,1.45+k*k*4.1,.22+rand()*.38);
}
// Eight individually curved arms, core pigment and side lighting following their own paths.
const arms=[
 ['rear',62,'#463f4f','#99735f',[[709,412,.92],[766,418,.82],[813,405,.69],[884,385,.58],[949,403,.43],[985,449,.35],[984,483,.28],[968,506,.19],[946,510,.12],[931,504,.015]],-1,.46],
 ['rear',60,'#433e50','#b07d64',[[708,438,.96],[767,455,.85],[819,492,.72],[842,531,.61],[831,576,.51],[786,609,.38],[764,635,.25],[782,653,.17],[805,646,.1],[811,633,.04]],-1,.46],
 ['rear',57,'#443d4a','#aa745e',[[677,446,.99],[641,459,.94],[608,504,.72],[574,576,.57],[543,607,.47],[501,609,.35],[470,585,.24],[467,558,.16],[482,547,.11],[493,551,.05]],-1,.49],
 ['rear',64,'#513f48','#bb805f',[[680,443,.99],[624,445,.94],[583,460,.72],[531,483,.64],[468,468,.53],[420,431,.38],[378,399,.32],[335,394,.23],[304,406,.16],[276,420,.09],[270,427,.025]],1,.53],
 ['front',76,'#663f40','#e59d72',[[691,442,1],[668,473,.97],[640,542,.79],[611,600,.64],[578,635,.5],[527,650,.41],[477,655,.33],[456,675,.25],[464,708,.2],[499,727,.17],[522,716,.1],[524,698,.035]],-1,.83],
 ['front',67,'#704547','#ed9c70',[[644,433,1],[599,456,.91],[541,516,.76],[465,536,.63],[377,516,.55],[334,467,.43],[298,446,.33],[267,447,.25],[252,466,.15],[268,489,.12],[287,484,.06]],1,.85],
 ['front',77,'#623d43','#dc936f',[[719,443,1],[758,474,.91],[767,530,.75],[721,579,.63],[696,625,.5],[706,667,.4],[757,680,.32],[808,681,.24],[841,706,.17],[831,736,.13],[802,744,.09],[785,732,.025]],-1,.76],
 ['front',68,'#69454b','#cf8c6c',[[734,404,1],[775,417,.94],[831,450,.77],[873,478,.64],[931,530,.48],[951,559,.4],[937,595,.3],[903,609,.22],[880,594,.17],[886,575,.11],[899,574,.035]],1,.71]
];
const detail=[];
function arm([l,w,core,hot,q,side,bl],i){
 const under=flat(l,core,w,1,q.map(([x,y,p])=>[x,y+2,p]),{taperOut:8,grain:.16});
 const curve=B.trajectory(under);
 const light=[],glaze=[],rim=[];
 for(let j=0;j<26;j++){
   const t=j/25,k=curve.at(curve.length*t),a=k.dir*Math.PI/180,normal=[-Math.sin(a),Math.cos(a)];
   const u=k.p*w*side;
   const pos=(delta)=>[k.at[0]+normal[0]*u*delta,k.at[1]+normal[1]*u*delta];
   light.push([...pos(.15),k.p*.87,1-.20*t]);
   glaze.push([...pos(-.13),k.p*.77,.94-.12*t]);
   rim.push([...pos(.41),Math.max(.12,k.p),.75]);
 }
 if(l==='rear'){
   dry(l,hot,w*.64,bl,light,{aspect:.66,shape:'oval',taperOut:18});
   line(l,'#ae8570',4,.36,rim,{taperIn:29,taperOut:26});
 } else {
   wash(l,'#eab18c',w*.85,.56,glaze,{taperIn:15,taperOut:19});
   wash(l,hot,w*.89,bl,light,{taperIn:12,taperOut:12});
   dry(l,hot,w*.59,.71,light,{aspect:.73,shape:'oval',taperIn:18,taperOut:22});
   line(l,'#df9b77',3,.52,rim,{taperIn:24,taperOut:22});
 }
 if(i===0||i===2||i===3||i>=4) detail.push([i,w,curve,side,l]);
}
arms.slice(0,4).forEach(arm);
// Mantle and face: broad overlapping gestures model an animal rather than an outlined emblem.
flat('body','#67474b',188,1,[[683,395,.54],[710,365,.79],[759,321,1],[803,286,.79],[822,271,.47]],{grain:.13});
flat('body','#7c514d',167,1,[[671,379,.42],[711,337,.76],[760,303,1],[797,277,.64],[827,262,.3]],{grain:.17});
wash('body','#d88662',160,.91,[[663,374,.3],[708,332,.72],[760,294,1],[792,268,.75],[825,251,.44]],{taperOut:24});
wash('body','#b47660',149,.9,[[693,360,.48],[725,344,.76],[775,304,1],[822,280,.60]],{taperOut:38});
dry('body','#cca17d',115,.81,[[677,352,.24],[724,317,.62],[758,282,.94],[803,253,.68],[836,253,.38]],{aspect:.68,taperIn:35,taperOut:32});
wash('body','#643f48',112,.88,[[662,396,.55],[709,393,.9],[775,371,.9],[824,328,.58],[851,294,.19]],{taperIn:23,taperOut:45});
dry('body','#c58c71',49,.67,[[697,382,.19],[749,372,.47],[787,351,.76],[820,315,.71],[826,282,.48],[821,266,.18]],{aspect:.53,taperIn:30,taperOut:24});
flat('body','#815c55',107,1,[[664,404,.67],[681,421,.84],[711,425,.98],[747,412,.64],[763,384,.32]],{grain:.25});
wash('body','#d99971',92,.86,[[650,399,.50],[679,400,.81],[709,409,1],[744,403,.64]],{taperIn:14,taperOut:22});
ink('body','#7b514d',43,.87,[[655,407,1],[671,418,.95],[696,431,.67],[727,433,.26]]);
dry('body','#c99572',38,.76,[[635,394,.7],[661,383,1],[686,389,.81],[707,398,.39]],{aspect:.66,taperIn:11,taperOut:22});
line('body','#e6b588',8,.77,[[637,390,.38],[655,382,.72],[675,385,1],[687,391,.51]],{taperIn:5,taperOut:8});
// Broken skin freckles and dry scumble live inside the brushed construction.
for(let i=0;i<180;i++){
 const x=675+rand()*168,y=245+rand()*151,xx=x-766,yy=y-315;
 const off=(xx*.80-yy*.60)/93, up=(xx*.60+yy*.80)/52;
 if(off*off+up*up>.87)continue;
 const k=rand();
 dot('body',k<.57?'#6a4751':k<.85?'#e2aa7c':'#edd0a0',x,y,1.6+k*4.3,.18+rand()*.30);
}
arms.slice(4).forEach((a,i)=>arm(a,i+4));
// The web between arm roots is continuous, the visible folds begin beyond its edge.
wash('front','#ba7b63',103,.90,[[652,417,.53],[680,429,.81],[706,438,1],[733,441,.78],[758,444,.34]],{taperIn:12,taperOut:19});
wash('front','#ce8b69',75,.72,[[674,420,.54],[699,432,.79],[725,427,.88],[754,422,.54],[785,430,.21]],{taperIn:20,taperOut:18});
wash('front','#ae6e60',74,.85,[[702,429,.75],[710,452,.79],[736,467,.61],[751,488,.23]],{taperIn:16,taperOut:25});
wash('front','#bf8069',74,.67,[[693,441,.75],[676,467,.74],[668,496,.38]],{taperIn:12,taperOut:24});
dry('front','#e6ab83',54,.59,[[652,414,.38],[677,426,.66],[700,437,.93],[730,436,.75],[761,435,.32]],{aspect:.61,taperIn:14,taperOut:23});
line('front','#94594f',3.5,.68,[[716,445,.17],[718,455,.43],[728,463,.86],[735,471,.40]],{taperIn:7,taperOut:9});
line('front','#8f544b',3.7,.63,[[672,427,.17],[667,438,.43],[657,448,.83],[649,453,.53]],{taperIn:7,taperOut:9});
wash('front','#705045',24,.63,[[699,476,.28],[709,484,.90],[721,480,.74],[735,467,.24]],{taperIn:13,taperOut:13});
for(let i=0;i<68;i++){
 const x=656+rand()*105,y=415+rand()*60;
 if(((x-705)/59)**2+((y-435)/27)**2>.85)continue;
 dot('front',i%4===0?'#e9b589':'#744d4d',x,y,1.1+rand()*3,.19+rand()*.28);
}
// Eye on the camera-facing side; the dark pupil is a horizontal slit.
ink('face','#593c42',32,.94,[[652,398,.62],[666,400,.95],[678,399,.68]]);
ink('face','#ce966d',22,1,[[652,397,.56],[665,397,.91],[677,396,.51]]);
ink('face','#edbf87',14,1,[[654,396,.43],[664,395,.86],[674,394,.50]]);
ink('face','#302531',7.6,1,[[656,398,.67],[665,397,.95],[675,395,.32]]);
dot('face','#f5d69d',663,394,3.9,.94);
line('face','#9d664f',3.3,.82,[[641,402,.65],[653,408,.99],[669,406,.70],[682,404,.35]],{taperIn:4,taperOut:5});
line('face','#efc498',4.6,.76,[[647,387,.4],[657,386,.84],[672,388,.77],[682,391,.4]],{taperIn:5,taperOut:8});
// Suckers turn into view on only one side. Paint each lip as an open rounded brush turn.
for(const [i,w,T,side,l] of detail){
 const rear=l==='rear';
 const start = [204,0,115,159,99,124,111,119][i];
 for(let at=start,j=0;at < T.length-22;j++){
  const k=T.at(at),wr=w*k.p, angle=k.dir*Math.PI/180,
   ux=Math.cos(angle),uy=Math.sin(angle),vx=-uy,vy=ux;
  const dir=-side,off=dir*wr*(rear?.44:.43);
  const x=k.at[0]+off*vx, y=k.at[1]+off*vy;
  const size=wr*(rear?.111:.145);
  const show = i===7?(at>171&&at<275):i===0?(at<314):i===3?(at>267):i===4?(at<301||at>351):i===6?(at<174||at>252):true;
  if(show&&size>1.35){
   const ring=(rx,ry)=>[x+rx*size*ux+ry*size*vx,y+rx*size*uy+ry*size*vy];
   const o=rear?.48:.84;
   const [x1,y1]=ring(-.5,0),[x2,y2]=ring(.5,0);
   ink('face',rear?'#433d4c':'#543944',size*1.63,o,[[x1,y1,.74],[x2,y2,.87]]);
   const coords=[[-.79,-.32*dir,.28],[-.62,.47*dir,.64],[.06,.75*dir,.87],[.76,.47*dir,.70],[.87,-.32*dir,.22]];
   ink('face',rear?'#c18a71':'#efb38b',Math.max(1.2,size*.49),o,coords.map(([rx,ry,p])=>[...ring(rx,ry),p]));
  }
  at+=Math.max(7,wr*.45+rand()*4);
 }
}
// Scales of marks change in the foreground: brief current scratches, and a tiny trapped air bead.
for(let i=0;i<52;i++){
 const x=152+rand()*395,y=98+rand()*508;
 if((x-350)**2/235**2+(y-323)**2/236**2>1)continue;
 const size=.85+Math.pow(rand(),2)*3.5;
 dot('wake',i%3===0?'#beae83':'#9bb098',x,y,size,.19+rand()*.32);
}
[
 [[321,372,.1],[330,370,.7],[343,371,.93],[361,374,.17]],
 [[237,428,.1],[248,426,.8],[266,429,.34]],
 [[259,453,.2],[269,452,.83],[282,453,.12]],
 [[121,515,.1],[143,514,.81],[160,516,.27]],
 [[445,601,.12],[455,600,.72],[467,603,.63]],
 [[877,132,.21],[902,132,.68],[923,136,.18]]
].forEach(q=>dry('wake','#c1b592',2.8,.55,q,{aspect:.7,taperIn:3,taperOut:5}));
B.validate(d);

// Lossless PNG packaging only. Every color and pixel comes from B.raster.
function png(file,r){
 const sig=Buffer.from([137,80,78,71,13,10,26,10]);
 const t=Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=(i&1)?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
 function chunk(name,buf){
  const p=Buffer.from(name), len=Buffer.alloc(4), c=Buffer.alloc(4);
  len.writeUInt32BE(buf.length);let crc=0xffffffff;
  for(const a of [p,buf])for(const b of a)crc=t[(crc^b)&255]^(crc>>>8);
  c.writeUInt32BE((crc^0xffffffff)>>>0);return Buffer.concat([len,p,buf,c]);
 }
 const h=Buffer.alloc(13);h.writeUInt32BE(r.width,0);h.writeUInt32BE(r.height,4);h[8]=8;h[9]=6;
 const pitch=1+r.width*4, raw=Buffer.alloc(pitch*r.height), data=Buffer.from(r.data.buffer);
 for(let y=0;y<r.height;y++)data.copy(raw,y*pitch+1,y*r.width*4,(y+1)*r.width*4);
 fs.writeFileSync(file,Buffer.concat([sig,chunk('IHDR',h),chunk('IDAT',z.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));
}
const draft=process.argv.includes('--preview');
const f=(s)=>path.join(base,s);
if(draft){
 png(f('review/preview.png'),B.raster(d,{scale:.58,clean:true}));
 png(f('review/gray-mirror.png'),B.raster(d,{scale:.49,clean:true,gray:true,flip:true}));
} else {
 const text=JSON.stringify(d,null,1)+'\n';
 const reloaded=B.validate(JSON.parse(text));
 const p=B.project(reloaded);
 const edit=reloaded.strokes.find(x=>x.layer==='face');
 const changed=B.replaceKey(reloaded,edit.id,0,{p:.51});
 if(changed.strokes.find(x=>x.id===edit.id).keys[0].p!==.51 ||
  p.snapshot().strokes.find(x=>x.id===edit.id).keys[0].p!==edit.keys[0].p)throw Error('Brush edit roundtrip');
 fs.writeFileSync(f('strokes.json'),text);
 png(f('media/潮をほどく手.png'),B.raster(reloaded,{clean:true}));
}
console.log(d.title,d.layers.length,d.strokes.length);
