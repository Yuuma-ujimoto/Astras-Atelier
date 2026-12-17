#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const B=require('./brush.js'),P=require('../engine.js');
const folder=path.join(__dirname,'examples');
const PAL={
  dark:'#293b3b', ash:'#52676b', pale:'#adbcaf', ochre:'#b47c50', ochreLight:'#d1a46c', warm:'#955641'
};
const styles={
 pencil:(color,size,opacity=.75)=>({medium:'pencil',color,size,opacity}),
 ink:(color,size,opacity=.94)=>({medium:'ink',color,size,opacity}),
 dry:(color,size,opacity=.86)=>({medium:'dry',color,size,opacity}),
 water:(color,size,opacity=.82)=>({medium:'watercolor',color,size,opacity}),
 flat:(color,size,opacity=1)=>({medium:'flat',color,size,opacity})
};
const screens=[];
let doc,num;
function page(id,title,comment,w=920,h=540,paper='#f3ead4',tooth=.52){
 doc=B.create(title,w,h);doc.paper={color:paper,tooth,seed:24861};num=0;
 screens.push({id,title,comment,doc});
}
function layers(...spec){
 doc.layers=spec.map(([id,name,opacity=1,role='paint'])=>({id,name,visible:true,opacity,role}));
}
function pen(style,start,commands,layer=doc.layers[0].id){
 const control=B.controls('pen-'+(++num),layer,style,start);
 for(const cmd of commands)if(cmd.length===2)control.line(...cmd);else control.curve(...cmd);
 doc.strokes.push(control.result());
}
function curve(style,keys,layer=doc.layers[0].id){
 doc.strokes.push({id:'pen-'+(++num),layer,style,keys:B.sculpt(keys)});
}
const k=(x,y,p=1,a=1,c)=>({at:[x,y],p,a,...(c?{color:c}:{})});
const by=(x,y,p,a,c)=>[[x,y],{p,a,...(c?{color:c}:{})}];
// ① One intentional gesture. Width follows pressure, ends follow distance, no object primitive.
page('01-pressure','一息','入りは細く、中央を押さえ、長い抜きへ。v3は同じ線、径は一定で濃さのみ筆圧を反映。',900,376);
pen({...styles.ink('#26474a',52,.94),taperIn:83,taperOut:141},k(82,249,.08,.50),
 [
 [[175,273],[233,100],[320,146],{p:.52,a:.94}],
 [[388,178],[451,147],[559,113],{p:1,a:.96}],
 [[622,94],[766,141],[825,92],{p:.21,a:.63}]
 ]);
// ② Tufts of maple on a warm page. Every branch has its own receiving bud.
page('02-branch','枝の重さ','枝は太さの移り変わりで重さが変わる。葉は一枚ずつ根元から裂片へ向かう。',930,586,'#f2e5c9',.73);
const trunk={...styles.ink('#554840',46,.94),shape:'oval',aspect:.76,follow:true,taperOut:30};
pen(trunk,k(38,541,.96),[
 [[181,511],[217,406],[372,359],{p:.72,color:'#654838'}],
 [[493,299],[505,262],[591,175],{p:.42,color:'#6b4935'}],
 [[628,137],[677,134],[748,81],{p:.08,color:'#80573e'}]
]);
const branches=[
 [29,[[280,405,.93],[329,368,.78],[344,309,.61],[378,278,.48],[386,205,.31],[434,158,.07]]],
 [24,[[414,340,.94],[497,364,.61],[542,335,.59],[588,345,.43],[651,304,.31],[754,289,.08]]],
 [18,[[550,226,.93],[519,198,.73],[514,151,.51],[485,121,.34],[462,89,.07]]],
 [17,[[625,142,.88],[664,148,.65],[726,104,.47],[803,127,.21],[838,107,.05]]],
 [16,[[590,339,.93],[615,369,.61],[670,399,.34],[704,383,.1]]],
 [14,[[351,295,.91],[317,275,.49],[305,236,.37],[261,207,.08]]],
 [14,[[484,353,.89],[470,397,.62],[469,424,.38],[501,469,.07]]],
 [11,[[656,305,.8],[668,265,.66],[628,241,.35],[652,223,.1]]],
 [9,[[707,111,.97],[695,79,.35],[721,51,.1]]],
 [11,[[340,327,.91],[385,323,.51],[421,315,.17],[442,286,.06]]]
];
for(const [size,points] of branches)curve({...styles.ink('#65463a',size,.94),follow:true,shape:'oval',taperOut:18},points.map(([x,y,p])=>k(x,y,p)));
const leaves=[
 [261,210,1.1,2.65,'#a84e3c'],[301,246,.80,2.1,'#bc6b46'],[334,278,.75,.9,'#c58554'],
 [429,163,1.04,.75,'#c37c46'],[378,228,.87,2.25,'#a75b42'],[475,118,.92,2.6,'#b88049'],
 [488,159,.79,1.36,'#a35b49'],[529,182,.9,.24,'#cd864d'],[633,149,1.1,.72,'#ad553b'],
 [711,112,1.02,1.07,'#c98853'],[729,58,.93,.46,'#c77b47'],[782,121,1.05,1.18,'#a84f3d'],
 [827,113,.84,1.31,'#bf6b49'],[693,141,.74,2.1,'#bb814b'],[668,221,1.0,1.1,'#b96048'],
 [742,293,1.05,1.75,'#ad624d'],[789,273,.67,.41,'#b8744e'],[707,386,1.08,1.44,'#aa543e'],
 [646,375,.82,2.1,'#b66846'],[473,433,.98,2.85,'#cd8354'],[501,465,.72,2.32,'#b57b51'],
 [548,339,.84,.92,'#ab6049'],[419,293,.67,1.25,'#ad6348'],[778,383,.67,2.01,'#bd6f49']
];
for(const [x,y,d,a,c] of leaves){
 const F=([i,j])=>[x+d*(Math.cos(a)*i-Math.sin(a)*j),y+d*(Math.sin(a)*i+Math.cos(a)*j)];
 const K=(p,n=1,v=1)=>({at:F(p),p:n,a:v});
 const pal=styles.ink(c,17*d,.88);
 pen({...pal,taperIn:5,taperOut:13},K([-26,5],.32),[
 [F([-12,1]),F([-2,3]),F([16,-4]),{p:1}],
 [F([28,-8]),F([31,-9]),F([46,-16]),{p:.12}]
 ]);
 pen({...pal,size:13*d,taperOut:10},K([.4,2],.68),[
 [F([8,-10]),F([15,-16]),F([17,-33]),{p:.12}]
 ]);
 pen({...pal,size:14*d,taperOut:10},K([1,3],.55),[
 [F([9,12]),F([21,18]),F([30,24]),{p:.11}]
 ]);
 pen({...styles.pencil('#6a523c',1.25,.76),taperOut:8},K([-34,8],.45),[
 [F([-15,3]),F([16,2]),F([38,-12]),{p:.54}]
 ]);
}
// ③ Value by batches of widely spaced directional glazing. Not a pixel/texture source.
page('03-sphere','石の球','画面外の左上の光。明部・半調・芯の影・右下の反射光を別の筆で置いた。',870,590,'#efe6d3',.41);
layers(['place','接地と影'],['form','球の明暗'],['edge','反射光']);
for(const [y,size,a] of [[447,65,.28],[451,55,.42],[462,42,.44],[469,28,.46],[472,14,.61]]){
 pen({...styles.water('#6f6b65',size,a),taperIn:71,taperOut:122},k(240,y,.28),
  [[[365,y+12],[554,y-8],[711,y+24],{p:.2}]],'place');
}
const orb=[
 [143,425,451,'#bac5b1'],[153,388,485,'#bdc7b3'],[166,372,503,'#c4cdba'],[180,351,523,'#c3cbb7'],[195,335,541,'#bfc8b2'],
 [211,321,555,'#b5c2ab'],[227,310,567,'#aebbab'],[243,300,575,'#a6b5a5'],[259,294,582,'#9cab9d'],[275,290,586,'#94a699'],
 [291,288,588,'#8b9d94'],[307,288,589,'#849992'],[323,289,589,'#7f938f'],[339,294,585,'#778e8a'],[355,298,580,'#708684'],
 [371,305,571,'#698080'],[387,314,561,'#607676'],[403,324,549,'#5a7271'],[419,339,536,'#586f72'],[435,356,519,'#5c7271'],
 [449,376,499,'#677879'],[462,407,466,'#70817e']
];
for(const [y,x,t,c] of orb)
 pen({...styles.ink(c,y<160||y>445?23:35,1),shape:'oval',aspect:.76},k(x,y,.94),
 [[[x+(t-x)*.26,y-1],[t-(t-x)*.31,y+1],[t,y],{p:.95}]],'form');
const glazing=[
 {rgb:'#e0ddbb', w:86,a:.85, z:[[329,232,.49],[369,200,.93],[413,193,.98],[464,202,.68],[492,210,.28]]},
 {rgb:'#d8d8b7', w:62,a:.74, z:[[323,269,.26],[351,237,.77],[391,220,1],[452,221,.55],[488,233,.2]]},
 {rgb:'#9baf93', w:51,a:.68, z:[[305,304,.23],[338,272,.91],[389,264,.97],[439,272,.53],[485,285,.16]]},
 {rgb:'#708582', w:87,a:.85, z:[[514,198,.25],[542,235,.51],[560,288,.86],[549,335,.89],[513,386,.84],[462,411,.57],[402,415,.12]]},
 {rgb:'#334d57', w:61,a:.84, z:[[550,262,.17],[551,321,.7],[521,371,.94],[481,408,.85],[427,424,.52],[390,427,.25]]},
 {rgb:'#49666b', w:43,a:.9, z:[[536,349,.23],[513,380,.62],[474,421,1],[429,432,.69],[381,417,.21]]},
 {rgb:'#b3b197', w:22,a:.75, z:[[538,393,.15],[531,412,.46],[508,437,.81],[474,451,.62],[427,458,.3]]}
];
for(const {rgb,w,a,z} of glazing)curve({...styles.water(rgb,w,a),taperIn:29,taperOut:32},z.map(([x,y,p])=>k(x,y,p)),'edge');
for(const [w,c,keys] of [
 [10,'#e7e6cb',[[334,238,.06],[363,222,.64],[398,210,.63],[443,212,.13]]],
 [6,'#b3c2ab',[[503,179,.07],[538,206,.61],[561,253,.32],[571,279,.02]]],
 [9,'#d2c1a2',[[405,457,.13],[444,461,.71],[484,454,.46],[505,443,.05]]]
])curve({...styles.dry(c,w,.62),follow:true,taperIn:11,taperOut:23},keys.map(([x,y,p])=>k(x,y,p)),'edge');
// ④ Three textures. Broad structural planes first, dry marks and paper traps on top.
page('04-materials','石・木・水','石の欠けた面、木目、水の水平な反射。反復は素材の方向を変える。',1000,582,'#eddfc6',.78);
layers(['tones','大きな色'],['grain','質感']);
const rock=[
 [118,246,226,36,'#a9a18b'],[99,262,257,48,'#a4a08a'],[87,283,266,43,'#8d8c7d'],
 [81,299,274,41,'#7b8379'],[76,317,280,49,'#6b7772'],[79,336,286,50,'#576761'],
 [87,354,289,51,'#4f605e'],[99,373,278,42,'#485955'],[118,389,255,37,'#445655'],
];
for(const [x,y,x2,w,c] of rock)
 pen({...styles.flat(c,w),aspect:.74,angle:-9,taperIn:18,taperOut:15},k(x,y,.43),
   [[[x+33,y-7],[x2-24,y-15],[x2,y+6],{p:.76}]],'tones');
for(const [x,y,x2,y2,p] of [[100,274,169,246,1],[162,247,219,261,.84],[81,303,146,292,.9],[133,330,237,294,.75],[138,353,261,338,.58],
   [93,347,173,364,.62],[169,364,270,350,.61],[204,387,247,373,.8],[143,296,158,344,.52],[207,277,189,322,1],[110,322,220,293,.62]])
 curve({...styles.dry(p>.77?'#c6b795':'#283f43',p>.74?12:9,.86),angle:-29,taperIn:13,taperOut:16},
   [k(x,y,.34),k((x+x2)*.5,(y+y2)*.5-6,p),k(x2,y2,.39)],'grain');
const oak=[[369,424,.76],[428,389,.96],[469,318,.82],[490,296,.85],[523,242,.81],[584,201,.69],[637,154,.21]];
curve({...styles.ink('#77503b',75,.94),shape:'oval',aspect:.79,follow:true,taperIn:12,taperOut:35},oak.map(([x,y,p])=>k(x,y,p)),'tones');
const grain=[[-22,-5,15,'#4b3b31'],[-13,-1,10,'#916446'],[-9,0,4,'#ecc38c'],[-5,11,15,'#b38958'],[0,12,6,'#edbe81'],[6,6,15,'#52382c'],[10,16,6,'#d4a370'],[14,21,10,'#624939']];
for(let j=0;j<grain.length;j++){
 const [dx,dy,w,c]=grain[j], strip=oak.slice(j%3===0?1:0,j%2?oak.length:oak.length-1);
 curve({...styles.dry(c,w,.96),grain:.67,follow:true,taperIn:11,taperOut:25},strip.map(([x,y,p],i)=>k(x+dx+Math.sin(i*1.44+j)*2,y+dy,p,.76)),'grain');
}
for(const [x,y,to,wide,c,a] of [
 [698,235,950,35,'#607f86',.78],[729,262,982,56,'#53747e',.69],[681,291,925,45,'#779795',.86],[760,327,966,54,'#58828a',.88],
 [695,357,958,57,'#446874',.86],[718,385,973,47,'#527d87',.75],[766,411,929,43,'#66888d',.61]]){
 pen({...styles.water(c,wide,a),taperIn:35,taperOut:41},k(x,y,.52),
 [[[x+42,y-9],[to-84,y+9],[to,y-8],{p:.7}]],'tones');
}
for(const [x,y,to,c,w] of [[757,257,886,'#e6dec7',3],[783,282,949,'#a3b5a9',7],[720,318,853,'#b1b6a8',4],[792,327,960,'#e3debf',2.3],
 [738,340,844,'#405e68',4],[741,368,900,'#bac9bd',5],[802,386,948,'#9eada2',4],[755,407,855,'#f4e9cb',2.2],[790,420,925,'#557179',5]]){
 pen({...styles.ink(c,w,.68),taperIn:22,taperOut:26},k(x,y,.43),[[[x+37,y+2],[to-33,y-4],[to,y-1],{p:.64}]],'grain');
}
for(const [a,b,c,d,color] of [
 [[386,417],[427,393],[450,350],[474,307],'#be9662'],[[445,377],[481,350],[488,302],[524,268],'#d2a471'],
 [[493,314],[532,261],[532,245],[570,222],'#523d2e'],[[570,217],[606,196],[618,173],[635,156],'#d4a678'],
 [[382,421],[424,404],[438,377],[456,357],'#492f26']
]){
 pen({...styles.ink(color,3.7,.76),taperIn:10,taperOut:17},k(...a,.71),[[b,c,d,{p:.63}]],'grain');
}
// ⑤ Washes crossed while leaving parts of the earlier coat exposed at the edge.
page('05-mixing','藍をまたぐ朱','低めの濃さで別の色を重ねる。中間色は指定せず、先に載せた色を下地として受け取る。',920,568,'#f3e6cd',.68);
layers(['first','藍の下地'],['second','朱の手前'],['third','最後の黄土']);
for(const [x,y,A,Bb,U,V,W,End,C] of [
 [128,371,279,181,533,209,694,333,'#65869c'],[139,344,294,185,531,218,736,363,'#416f99'],[187,373,312,211,543,226,684,382,'#557a95']
]){
 pen({...styles.water(C,115,.97),shape:'oval',aspect:.79,follow:true,mix:.47,taperIn:42,taperOut:77},k(x,y,.39,.79),
   [[[x+46,y-119],[A-43,Bb+34],[A,Bb],{p:1,color:C}],
    [[A+68,Bb-25],[U-71,V-30],[U,V],{p:.95,color:'#526f8a'}],
    [[U+83,V+27],[W-43,315],[W,End],{p:.25,color:'#365981'}]],'first');
}
for(const [shift,c] of [[-47,'#bd5962'],[-14,'#c84e53'],[27,'#b95854']])
 pen({...styles.water(c,101,.91),shape:'oval',aspect:.72,follow:true,mix:.62,taperIn:69,taperOut:84},
   k(335+shift,108,.28,.76),[
    [[371+shift,184],[388+shift,277],[456+shift,296],{p:1,color:c}],
    [[523+shift,314],[549+shift,399],[589+shift,438],{p:.72,color:'#b84845'}],
    [[635+shift,466],[684+shift,445],[729+shift,476],{p:.13,color:'#ae5a42'}]],'second');
pen({...styles.water('#dcad64',88,.94),shape:'oval',aspect:.8,follow:true,mix:.54,taperIn:58,taperOut:75},k(193,466,.18,.56),
 [[[263,421],[375,481],[495,403],{p:1,color:'#d5a45b'}],
  [[565,354],[655,351],[718,305],{p:.76,color:'#dbba75'}],
  [[771,254],[798,271],[835,197],{p:.15,color:'#d3a451'}]],'third');
// ⑥ Japanese landscape. Hand-picked silhouette paths, a few glazes and a close bare bough.
page('06-landscape','冬浦','雪の稜線がほぐれる港の朝。冷たい面に、ひと枝だけ温度を残した。',1100,670,'#e9e5d3',.49);
layers(['sky','紙と朝の色'],['ridge','遠い稜線'],['water','波のない浦'],['near','岸と枝']);
for(const [y,w,a,c] of [[53,141,.64,'#a0aeb1'],[95,104,.56,'#b2babe'],[142,98,.62,'#c8c8b0'],[170,126,.46,'#d7bf9f'],[214,109,.53,'#e2c7a2']])
 pen({...styles.water(c,w,a),taperIn:20,taperOut:21},k(0,y,.83),
  [[[320,y+31],[794,y-14],[1100,y+5],{p:.9}]],'sky');
const far=[
 [124,'#87999a',[[0,388,.58],[132,309,.71],[203,254,.67],[264,269,.53],[332,313,.88],[414,320,.85],[505,380,.78],[574,415,.5],[670,405,.61],[772,369,.64],[849,291,.77],[953,257,.82],[1100,329,.7]]],
 [87,'#a0ada4',[[0,397,.85],[155,356,.77],[223,298,.55],[298,328,.64],[345,348,.71],[432,370,.74],[547,426,.62],[675,436,.54],[806,405,.52],[922,360,.6],[1044,341,.84],[1100,351,.74]]],
 [51,'#667e7e',[[0,399,.85],[104,375,.64],[175,361,.75],[252,381,.65],[335,409,.6],[424,426,.58],[559,444,.23]]],
 [64,'#536f72',[[1100,370,.94],[973,383,.86],[927,382,.64],[870,420,.43],[822,428,.64],[755,439,.57],[675,442,.12]]],
 [46,'#bdc0ab',[[138,335,.11],[198,282,.6],[261,293,.7],[308,332,.13]]],
 [38,'#ddd5ba',[[852,337,.17],[918,290,.52],[964,288,.55],[1015,321,.17]]],
];
for(const [width,c,points] of far)curve({...styles.water(c,width,.99),taperIn:2,taperOut:31},points.map(([x,y,p])=>k(x,y,p)),'ridge');
for(const [y,x,s,w,c,a] of [
 [458,12,419,34,'#708b8a',.66],[477,20,451,25,'#94a59f',.67],
 [459,774,1090,40,'#6d8786',.73],[495,799,1082,40,'#7d9691',.64],
 [534,54,354,63,'#9aa8a0',.56],[548,446,718,22,'#b7c3b6',.5],[578,621,1100,55,'#778e8b',.71],
 [611,22,667,53,'#a6b6ac',.71],[642,0,1100,43,'#8ba29d',.52]
]){
 pen({...styles.water(c,w,a),taperIn:69,taperOut:87},k(x,y,.58),
  [[[x+(s-x)*.36,y-9],[s-(s-x)*.41,y+7],[s,y+3],{p:.68}]],'water');
}
for(const [x,y,t,c] of [[77,481,388,'#c4c9a9'],[59,514,277,'#718985'],[617,467,916,'#b8bcaa'],[400,518,519,'#d8d4ba'],[351,570,566,'#cdd0b7'],[781,554,938,'#a5b49f'],[623,597,896,'#9ba9a2'],[85,570,289,'#bfc6b2'],[673,501,1066,'#e7e0c7']])
 pen({...styles.ink(c,3.2,.49),taperIn:32,taperOut:35},k(x,y,.88),[[[x+46,y+1],[t-47,y-3],[t,y+1],{p:.36}]],'water');
const lee=[
 [[0,615],[109,602],[181,614],[261,602],43,'#78887f'],
 [[0,642],[111,624],[176,637],[277,619],62,'#707f74'],
 [[0,670],[124,654],[229,654],[279,645],47,'#566b65'],
 [[16,604],[109,587],[181,594],[254,594],32,'#bbbba8']
];
for(const [a,b,c,d,w,col] of lee){
 pen({...styles.dry(col,w,.9),shape:'oval',follow:true,taperIn:7,taperOut:59},k(...a,.82),[[b,c,d,{p:.42}]],'near')
}
for(const [x,y,dx,dy,a] of [[180,620,8,37,.73],[221,642,12,41,.89],[234,639,2,25,.82],[268,638,15,38,.84],[39,590,-6,20,.66],[72,602,4,25,.84],[276,662,27,32,.85],[310,654,9,18,.64]]){
 pen({...styles.dry('#7b7662',4.7,.81),taperIn:0,taperOut:12},k(x,y,.78),
  [[[x+dx*.22,y-dy*.3],[x+dx*.66,y-dy*.8],[x+dx,y-dy],{p:.19,a}]],'near')
}
const stems=[
 [70,[[0,664,1],[111,602,1],[157,521,.84],[203,482,.72],[202,399,.64],[246,359,.44],[289,338,.46],[316,297,.22],[343,249,.12]]],
 [39,[[171,509,.91],[239,500,.66],[300,490,.71],[361,446,.5],[411,445,.31],[472,407,.06]]],
 [28,[[204,418,.94],[187,371,.58],[144,343,.55],[120,264,.54],[49,232,.11]]],
 [17,[[239,365,.82],[298,365,.7],[355,312,.61],[386,298,.27],[402,270,.1]]],
 [12,[[345,321,.86],[349,286,.44],[367,258,.15]]],
 [12,[[414,441,.84],[449,460,.6],[505,459,.13]]],
 [12,[[355,453,.9],[350,414,.61],[373,378,.42],[363,355,.09]]],
 [9,[[143,334,.92],[109,322,.65],[74,288,.19]]],
 [10,[[303,295,.94],[288,267,.42],[292,239,.09]]],
 [9,[[490,452,.7],[532,425,.53],[575,420,.12]]],
 [8,[[403,268,.83],[424,257,.57],[450,245,.12]]]
];
for(const [w,keys] of stems)curve({...styles.ink('#3e4946',w,.96),shape:'oval',aspect:.8,follow:true,taperIn:4,taperOut:24},keys.map(([x,y,p],i)=>k(x,y,p,.96,i===0?'#394543':undefined)),'near');
for(const [w,c,keys] of [
 [19,'#a99a7e',[[26,651,.58],[103,602,.83],[155,522,.71],[210,481,.54],[205,422,.33],[229,373,.08]]],
 [10,'#b8ae8e',[[114,594,.4],[158,531,.73],[203,491,.82],[267,502,.34],[343,448,.12]]],
 [8,'#a69b7f',[[144,341,.2],[121,289,.59],[106,258,.44],[51,232,.08]]],
 [8,'#d3c6a6',[[259,356,.27],[299,323,.77],[339,263,.15]]]
])curve({...styles.dry(c,w,.9),follow:true,taperIn:8,taperOut:24},keys.map(([x,y,p])=>k(x,y,p)),'near');
for(const [x,y,d,c] of [
 [449,247,12,'#a95743'],[437,258,10,'#8f493b'],[461,255,10,'#bb7352'],[427,265,7,'#a65a48'],[470,249,9,'#b7664b'],[417,235,7,'#bc7955'],
 [566,419,11,'#99543f'],[576,415,8,'#ad5d45'],[560,431,7,'#aa5d43'],[594,425,8,'#be7654'],
 [339,254,9,'#965844'],[349,239,6,'#b07153'],[376,263,7,'#aa6248'],[289,250,8,'#ad6658'],
 [364,359,9,'#ac6047'],[352,362,7,'#985241']
]){
 pen({...styles.ink(c,d,.95),taperOut:2.5},k(x-d*.48,y+d*.15,.72),
 [[[x-4,y-2],[x+2,y-2],[x+d*.38,y+d*.13],{p:.75}]],'near');
}

function reference(d){
 const p=P.pen({version:3,title:d.title,width:d.width,height:d.height,paper:d.paper.color,ink:'#333333'});
 for(const l of d.layers) {
  for(const s of d.strokes.filter(x=>x.layer===l.id)){
   const route=B.trajectory(s), take=Math.max(2,Math.min(38,Math.round(route.length/17)+1));
   const samples=Array.from({length:take},(_,i)=>route.at(route.length*i/(take-1)));
   const points=samples.map(q=>q.at.map((n,i)=>+Math.max(0,Math.min(i?d.height:d.width,n)).toFixed(2)));
   if(points.length<2)continue;
   const width=Math.min(64,s.style.size*(samples.reduce((a,b)=>a+b.p,0)/samples.length));
   const standard=Math.max(.1,width);
   const alpha=Math.max(.01,s.style.opacity*l.opacity*(s.style.medium==='watercolor'?.48:.95));
   // Respect v3's soft-pen work budget; broad or prolonged washes use its regular translucent pen.
   const pressureOnly=d.title==='一息';
   const soft=pressureOnly||s.style.medium==='watercolor'&&samples.length<=24&&standard<=39&&route.length<285;
   p.line(points,standard,alpha,s.style.color,soft?{brush:'soft',feather:.66,pressure:samples.map(x=>pressureOnly?x.p*x.a:x.a)}:undefined);
  }
 }
 return p.snapshot();
}
const files=screens.map(({id,title,doc,comment})=>{
 B.validate(doc);
 const before=P.validate(reference(doc));
 for(const [v,data] of [[3,before],[4,doc]])fs.writeFileSync(path.join(folder,id+'-v'+v+'.json'),JSON.stringify(data,null,2)+'\n');
 console.log(id+': '+doc.strokes.length+' intentional marks in matching compositions');
 return {id,title,comment,before,after:doc};
});
const payload=JSON.stringify(files).replace(/[<\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
fs.writeFileSync(path.join(__dirname,'examples.generated.js'),'// Generated from draw-examples.cjs. Not a shelf registration.\nwindow.ATELIER_EXAMPLES='+payload+';\n');

