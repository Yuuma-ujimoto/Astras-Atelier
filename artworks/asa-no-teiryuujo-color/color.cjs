'use strict';
const fs=require('node:fs'),z=require('node:zlib'),assert=require('node:assert/strict');
const B=require('../../atelier/expressiveness/brush.js');
process.chdir(__dirname);
const original=JSON.parse(fs.readFileSync('../asa-no-teiryuujo/strokes.json','utf8')),d=structuredClone(original),C0=original.strokes.length;
let idx=0,L;
const stages=[];
const off=d.strokes.findIndex(s=>s.layer==='ink');
const set=(id,name)=>{L=id;d.layers.splice(d.layers.findIndex(x=>x.id==='ink'),0,{id,name,role:'paint',visible:true,opacity:1})};
function pen(c,w,paths,o={}){
 for (const p of paths.trim().split(/\s*[;\n]\s*/)){
  if(!p)continue;
  let keys=p.trim().split(/\s+/).map(t=>{
   let [x,y,u,col,a]=t.split(',');return {at:[+x,+y],p:+(u??1),...(col?{color:'#'+col}:{}),...(a?{a:+a}:{})}
  });
  let type=o.medium||'flat', W=Math.max(29.35,w),shape=o.shape||'round',opts={...o};delete opts.smooth;
  for(const p of keys)p.p*=w/W;
  let k=o.smooth===0?keys:B.sculpt(keys,o.smooth??.48);
  d.strokes.push({id:'c-'+(++idx),layer:L,style:{medium:type,color:'#'+c,size:W,shape,opacity:1,taperIn:0,taperOut:0,mix:0,...opts},keys:k});
 }
}
const flat=(c,w,p,a=1)=>pen(c,w,p,{opacity:a});
const wash=(c,w,p,a=.8)=>pen(c,w,p,{medium:'watercolor',opacity:a,mix:.11,taperIn:3,taperOut:18});
const dry=(c,w,p,a=.74)=>pen(c,w,p,{medium:'dry',opacity:a,shape:'oval',follow:true,aspect:.52,taperIn:3,taperOut:10});
const cold='96b4bd', jade='719b99', tan='c8a57f', orange='c08063', yellow='e7c18b', dawn='f6ddae', copper='ab705a', slate='6a8287', roof='887d75', ink='5e8188';
const P0=([x,y,z])=>[800+754*x/z,358+754*(1.64-y)/z];
const project=(p)=>p.map(v=>[+v[0].toFixed(2),+v[1].toFixed(2),...(v.length>2?[v[2]]:[])].join(',')).join(' ');
function segment(c,w,world,a=.9){
 let p=world.map(q=>[...P0(q),q[3]??1]); if(p.some(q=>q[0]<0||q[0]>1440||q[1]<0||q[1]>940))return;
 flat(c,w,project(p),a)
}
function png(file,{width:w,height:h,data}){
 const long=n=>{let a=Buffer.alloc(4);a.writeUInt32BE(n);return a};const chunk=(k,b)=>{const x=Buffer.concat([Buffer.from(k),b]);return Buffer.concat([long(b.length),x,long(z.crc32(x))])};
 const raw=Buffer.alloc((w*4+1)*h);for(let y=0;y<h;y++)raw.set(data.subarray(4*w*y,4*w*(y+1)),(4*w+1)*y+1);
 fs.writeFileSync(file,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([long(w),long(h),Buffer.from([8,6,0,0,0])])),chunk('IDAT',z.deflateSync(raw,{level:7})),chunk('IEND',Buffer.alloc(0))]));
}
function phase(name,label,end=false){
 const doc=structuredClone(d);stages.push({label,document:doc});
 if(process.env.METRICS){
  let total=0;
  for(const s of d.strokes){const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);let L=0;for(let i=1;i<s.keys.length;i++){const a=s.keys[i-1],b=s.keys[i],u=a.out??a.at,v=b.in??b.at;L+=dist(a.at,u)+dist(u,v)+dist(v,b.at)}total+=Math.ceil(L/Math.max(.27,Math.min(2.7,s.style.size*.092)))+1}
  console.log(name,'estimated dabs',total,'strokes',d.strokes.length);
 }
 B.validate(doc);
 if(process.argv[2]===name){fs.writeFileSync('studies/'+name+'.json',JSON.stringify(doc));png('studies/'+name+'.png',B.raster(doc));process.exit(0)}
 if(end)return;
 console.log(name,idx);
}
function verifyInk(doc){
 const subset=doc.strokes.filter(s=>s.layer==='ink'||s.layer==='guides');
 assert.deepEqual(subset,original.strokes);assert.equal(doc.layers[0].visible,false);
}
phase('01-line','01　承認済みの線画');
d.paper.color='#f4eee1';
set('air','朝の光と空');
// Areas of pale warmth are reserved around the sun; broad glazing thins toward the tracks.
wash('bdcfd0',159,`
558,21,.03 703,48,.56 875,63,.91 1081,49,.82 1254,35,.43 1425,29,.05
608,112,.07 746,100,.30 860,104,.63 1061,105,.64 1246,72,.26 1411,66,.07
`,.57);
wash('f5cc9e',87,'722,261,.06 804,240,.77 884,241,.90 946,264,.37 1025,266,.02',.42);
set('grounds','石畳と軌道の地色');
flat('ddd3be',139,`
19,899,.52 196,865,.86 360,797,.88 522,756,.94 687,706,.89 827,712,.76 1002,765,.9 1229,870,.87 1420,901,.48
20,760,.34 161,715,.85 312,685,.88 477,626,.86 587,553,.65 700,494,.36 784,425,.11
896,492,.10 1019,587,.73 1217,656,.99 1421,746,.58
`,.58);
flat('c9cac2',150,`
576,927,.83 613,856,.87 665,735,.82 710,625,.61 756,503,.42 786,421,.04
1008,925,.80 984,848,.88 933,743,.72 887,636,.59 847,539,.31 818,455,.05
694,929,.90 704,841,.93 740,733,.82 756,650,.54 781,530,.30 797,423,.05
809,930,.86 823,847,.86 821,736,.88 816,639,.53 810,507,.3 805,425,.05
924,929,.88 907,850,.94 877,735,.78 852,639,.51 827,520,.25 808,426,.04
`,.36);
const tracks0=[[-.77,2.2], [.77,2.2]];

// Perspective-aware cast areas; angle follows the floor rather than the page.
flat('aebfbb',116,`
11,668,.71 205,638,.67 398,575,.71 566,509,.48 741,426,.06
19,727,.77 171,723,.76 359,662,.72 543,564,.60 713,453,.06
17,871,.05 152,824,.49 333,754,.62 492,692,.54 575,639,.08
`,.53);
set('roof-cover','木庇の陰');
flat('b7c8c4',150,`
14,113,.66 131,123,.98 288,136,.95 387,150,.75 472,171,.54 579,200,.37 745,286,.08
`,.51);
flat('9ba6a2',77,`
16,146,.46 104,156,.69 202,158,.77 326,169,.69 448,181,.65 574,219,.52 745,287,.08
`,.66);
for(const z of [3.66,7.53,11.4,15.27,19.14,23.01,26.88,30.75]){
 const x=-2.34,k=(754*.19/z);
 const p=P0([x,3.08,z-.113]),q=P0([x,.52,z-.113]);
 flat('adc3bc',k,project([[p[0],Math.max(2,p[1]),1],[q[0],q[1],1]]),.87);
 if(z<13)segment('8eaaa7',k*.56,[[x+.147,2.91,z+.024],[x+.158,1.92,z+.025],[x+.158,.454,z+.031]],.79);
 segment('8d9e96',k*.81,[[x-.012,.38,z-.155],[x-.012,.292,z-.155]],.62);
 segment('929d8e',k*.74,[[x-.013,3.42,z-.152],[x-.009,3.15,z-.152]],.66);
}
set('station-block','駅舎の煉瓦と窓');
flat('dec29e',153,`
1406,190,.34 1324,223,.75 1204,259,.76 1094,289,.65 988,321,.52 909,355,.18
1413,264,.48 1317,277,.83 1198,311,.90 1091,337,.85 977,355,.59 898,374,.14
1412,348,.51 1317,350,1 1198,359,.99 1094,377,.89 979,387,.54 895,387,.12
1410,503,.43 1330,490,.63 1206,454,.87 1089,421,.63 974,403,.43 897,390,.08
`,.83);
flat('dec1a0',43,'1414,118,.31 1416,142,.81 1415,254,.93 1414,398,.98 1415,510,.94 1415,552,.74',.9);
flat('b9a58d',92,'1398,139,.52 1304,163,.52 1177,215,.46 1067,253,.33 992,280,.26 890,311,.08',.68);
const SX=3.831,w=(z,y)=>P0([SX,y,z]);
const openings=[[6.67,0],[9.83,1],[13.21,0],[16.45,0],[19.68,1],[23.14,0],[26.44,0]];
for(const [z,type] of openings){
 const y=type?1.47:1.75, [x,cy]=w(z,y), edge=[w(z+.51,y)[0],w(z-.51,y)[0]], W=(edge[1]-edge[0])*.71;
 const bot=type?.44:1.1,top=(type?2.60:2.46);
 const path=[w(z,bot),w(z,top)];
 flat(type?'bb7e61':'a5b6b9',W,project(path),.80);
 if(!type)flat('85a1a9',W*.43,project([w(z+.25,1.23),w(z+.29,1.94),w(z+.28,2.35)]),.76);
}
set('subject-color','電車と待つ人');
flat('8da991',23,'775,362,.72 800,362,.92 825,362,.73;775,378,.72 801,378,.91 827,378,.67;774,393,.51 801,394,.93 826,394,.53;773,401,.43 799,401,.78 827,401,.45');
flat('8fa4aa',35,'779,337,.76 801,337,.95 820,337,.80',.72);
flat('8e9c87',11,'769,320,.75 798,320,.94 829,320,.75;771,366,.69 800,366,.83 830,366,.62',.88);
flat('b88f78',19,'487,365,.32 492,378,.81 497,393,.91 497,403,.73;483,380,.36 485,397,.88 488,407,.39;486,350,.37 487,357,.91 489,360,.29;520,452,.43 528,453,.73 532,453,.56',.94);
flat('869d9f',11,'489,413,.38 487,435,.76 486,450,.37;499,414,.36 498,434,.73 500,451,.29');
phase('02-block','02　朝の色面');
set('station-finish','朝日を受ける煉瓦・瑠璃の窓');
const rich='ab7358', clay='c48c68', glazed='778f96', pane='8ca9ae', bright='eed5ad';
for(const [z,type] of openings){
 const t=w(z,type?2.60:2.45),b=w(z,type?.40:1.065),left=w(z+.07,type?.40:1.05),px=754*1.08/z/z;
 flat(type?'ad745b':'668990',px*.72,project([[left[0],b[1],.89],[left[0],t[1]+4,.82]]),.89);
 if(!type){
   const aa=w(z-.245,1.17),bb=w(z-.236,2.21),cc=w(z+.37,2.16),dd=w(z-.27,2.31);
   flat('d4d7c0',px*.36,project([aa,bb]),.94);
   flat('dbe0cd',px*.16,project([cc,dd]),.89);
   flat('7d9599',px*.20,project([w(z-.39,1.17),w(z-.4,1.91)]),.81);
 }else {
   flat('e0a175',px*.20,project([w(z-.22,.46),w(z-.22,2.42)]),.91);
   flat('f1ce98',3.9,project([w(z-.23,1.23),w(z-.23,1.25)]),.98);
 }
}
flat('bfac93',31,'1392,521,.61 1350,506,.89 1286,492,.87 1188,471,.77 1092,446,.65 983,422,.48 900,397,.14',.69);
flat('8d8580',31,'1427,57,.52 1334,92,.76 1213,151,.59 1063,229,.47 952,286,.25 894,313,.08',.82);
flat('decaa6',12,'1434,73,.60 1334,111,.93 1208,171,.89 1060,242,.58 956,288,.27 894,315,.07',.89);
dry('b47e5f',15,`
1276,221,.14 1232,230,.92 1186,241,.29
1211,248,.09 1162,265,.80 1135,272,.31
1045,320,.25 1023,325,.81 997,336,.21
1118,411,.42 1151,420,.86 1183,425,.18
1281,477,.31 1333,493,.92 1362,501,.29
1339,482,.16 1373,495,.9 1388,497,.22
1254,470,.36 1275,476,.62 1303,485,.32
975,416,.09 998,419,.79 1034,428,.48
`,.81);
dry('fff0c7',13,`
1311,466,.38 1357,479,.89 1387,486,.21
1307,438,.28 1343,449,.92 1379,454,.34
1306,389,.28 1344,393,.92 1368,397,.25
1287,334,.18 1321,332,.71 1342,330,.54
1169,307,.13 1190,301,.85 1211,294,.22
1128,352,.23 1174,343,.72 1188,337,.18
1036,364,.21 1059,361,.82 1079,358,.18
916,377,.14 933,375,.74 947,371,.23
`,.93);
set('timber','木と鋳物の縁');
const benchZ=[4.67,6.16], benchX=-4.35;
for(const [y,c,w] of [[.989,'c69c75',8.7],[1.131,'b58e69',8.8],[1.271,'b4916e',8.4]]){
 segment(c,w,[[benchX,y,benchZ[0],.87],[benchX,y,5.5,.93],[benchX,y,benchZ[1],.30]],.97);
}
for(const x of [-4.298,-3.96])segment('bd986e',10.1,[[x,.785,4.67,.81],[x,.785,5.45,.9],[x,.785,x>-4.1?5.63:6.03,.49]],.94);
walk: for (const h of [.782,1.017,1.139,1.271]){const X=h<1?-4.05:-4.32;const j=754*(-X)/(800-365);if(j<7.35)segment('ba936b',7.5,[[X,h,j,.19],[X,h,j+.19,.67],[X,h,7.39,.36]],.81);}

dry('d7ac7e',15,'99,488,.62 142,479,.9 215,469,.49 269,463,.14;88,422,.18 155,412,.84 226,404,.7 272,399,.25',.97);


flat('bfba9c',28,'282,634,.44 298,634,.81 316,634,.78',.49);
dry('e5d5a9',12,'307,79,.2 305,190,.68 305,313,.57 306,387,.24;341,491,.09 339,544,.84 339,588,.51;548,224,.16 550,279,.67 551,337,.26',.89);


flat('c9c5a3',8,'479,251,.32 512,252,.89 547,251,.45;582,342,.28 606,342,.82 611,345,.28',.87);
set('rail-finish','線路と敷石の残光');
for(const [x,start] of [[-.76,2.44],[.76,2.16]]) segment('ece3c4',3.8,[[x,.115,start,.87],[x,.115,3.8,.68],[x,.115,5.3,.53],[x,.115,9.4,.32],[x,.115,25,.19]],.96);
for(const [j,z] of [2.02,2.73,3.39,4.69,6.59,9.11,14.76].entries()){
 const y=.025,L=j%2?-1:.92;
 const w=29/(z*.54);
 segment(j%3===2?'b8ae9b':'a6afa9',w,[[-1.045,y,z,.29],[-.64,y,z,.68],[.24,y,z,.67],[.98,y,z,.22]],.84);
}
dry('b0a18d',18,`
38,844,.13 84,820,.71 144,786,.32
84,868,.17 144,846,.74 206,818,.33
1138,668,.12 1223,703,.70 1347,752,.30
1224,632,.22 1311,672,.93 1380,699,.39
1307,808,.13 1378,833,.71 1428,860,.33
`,.82);
set('last-touch','鞄、乗客、車体の朝色');
flat('6c897e',12,'771,355,.67 800,354,.75 829,354,.69;774,385,.83 800,385,.93 828,386,.83;774,399,.73 805,397,.57 827,397,.63',.98);
flat('dcd1a7',6,'778,369,.53 801,368,.83 825,369,.43;775,317,.63 801,315,.78 831,316,.56');
flat('66818a',12,'779,343,.46 792,343,.84 816,344,.84 826,345,.39',.85);
flat('c4cfb7',8,'778,329,.46 796,327,.76 822,328,.47',.88);
flat('d3aa6e',5,'774,391,.80 777,391,.83;799,381,.87 802,381,.71;824,391,.83 828,391,.82');
flat('b77d56',20,'520,447,.5 527,451,.77 532,458,.78;521,456,.56 532,458,.83',.91);
flat('e5b783',13,'483,367,.22 487,372,.69 492,386,.58 492,400,.38;485,350,.45 489,350,.82 493,352,.14',.86);
flat('c1755a',7,'485,366,.42 490,368,.96 499,371,.58',.94);
flat('b2b7a6',17,'479,459,.32 493,462,.81 524,463,.44',.81);
phase('03-final','03　色と光の仕上げ',true);
for(const {document:doc} of stages)verifyInk(doc);
const write=(f,doc)=>fs.writeFileSync(f,JSON.stringify(doc)+'\n');
write('strokes.json',d);
const final=B.raster(d);png('media/asa-no-teiryuujo-color.png',final);
png('review/thumbnail.png',B.raster(d,{scale:.43}));
const proj={format:'atelier-project',version:1,document:d,checkpoints:stages};B.project(d).load(proj);write('media/asa-no-teiryuujo-project.json',proj);
console.log('Preserved',C0,'ink and guide strokes; added',idx,'brush marks beneath them');
