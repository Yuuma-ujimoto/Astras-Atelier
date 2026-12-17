'use strict';
const t=require('node:test'),S=require('node:assert/strict'),B=require('../expressiveness/brush.js');
const get=(im,x,y)=>Array.from(im.data.slice((x+y*im.width)*4,(x+y*im.width)*4+3));
const mark=(id='pen',layer='paint',style={},keys=[{at:[11,36],p:.32},{at:[65,36],p:1},{at:[119,36],p:.35}])=>({
  id,layer,style:{medium:'ink',color:'#161522',size:19,opacity:.81,...style},keys
});
const blank=()=>{const d=B.create('試験',132,78);d.paper.tooth=0;return d};
function extent(img,x){let h=0;for(let y=0;y<img.height;y++)if(get(img,x,y)[0]<145)h++;return h}
t('point pressure changes diameter without changing the center pigment; opacity keys change pigment without width',()=>{
  const d=blank();d.strokes=[mark()];
  const a=B.raster(d);
  S(extent(a,65)>extent(a,15)*2);
  S.deepEqual(get(a,17,36),get(a,65,36));
  const p=[{at:[11,36],p:1,a:.24},{at:[119,36],p:1,a:1}];
  const q=mark('pen','paint',{},p);
  S.equal(B.penWidth(q,.15),B.penWidth(q,.88));
  d.strokes=[q];const b=B.raster(d);
  S(get(b,20,36)[0]-get(b,110,36)[0]>95);
});
t('Bezier controls and deposited width are continuous, with distance taper and replay ending at the full rendering',()=>{
  const d=blank(), s=B.controls('c','paint',{medium:'ink',color:'#222057',size:16,opacity:.84,taperIn:14,taperOut:16},{at:[6,61],p:.35})
    .curve([31,47],[37,11],[64,28],{p:1})
    .curve([84,44],[111,32],[126,15],{p:.4}).result();
  d.strokes=[s];
  S(B.trajectory(s).length>132); S(B.penWidth(s,.5)>12);
  S.equal(B.penWidth(s,0),0);S.equal(B.penWidth(s,1),0);
  const r=B.raster(d,{count:0,fraction:.57});
  S.deepEqual(r.data,B.raster(d,{count:0,fraction:.57}).data);
  S.deepEqual(B.raster(d,{count:0,fraction:1}).data,B.raster(d).data);
  const tl=B.timing(d);S.deepEqual(tl.cursor(tl.duration),{count:1,fraction:0});
  S.notDeepEqual(r.data,B.raster(d).data);
});
t('load, restore and serialize a project without sharing storage references',()=>{
  const d=blank();d.strokes=[mark()];const p=B.project(d);
  p.checkpoint('下描き');
  p.replace(B.replaceKey(d,'pen',1,{at:[65,52],p:.91}));p.checkpoint('着彩');
  const save=JSON.parse(JSON.stringify(p.save()));const saved=B.project(blank());saved.load(save);
  S.deepEqual(saved.restore('下描き'),d);
  S.deepEqual(saved.restore('着彩').strokes[0].keys[1].at,[65,52]);
  save.checkpoints[0].document.strokes[0].keys[1].at[0]=13;
  S.deepEqual(saved.restore('下描き').strokes[0].keys[1].at,[65,36]);
  S.throws(()=>saved.checkpoint('着彩'));
});
t('five materials, a transported gradient, grain, and optical pigment remain deterministic',()=>{
  const d=blank(), imgs={};d.paper.tooth=.92;
  for(const m of B.MEDIUMS){
    d.strokes=[mark('pen','paint',{medium:m,size:23})];
    imgs[m]=B.raster(d).data;S.deepEqual(imgs[m],B.raster(JSON.parse(JSON.stringify(d))).data);
  }
  S.equal(new Set(Object.values(imgs).map(x=>Buffer.from(x).toString('base64'))).size,5);
  const a=mark('one','paint',{medium:'watercolor',opacity:.9,color:'#9b3147'});
  const b=mark('two','paint',{medium:'watercolor',opacity:1,mix:.68,color:'#225ad7'},[
    {at:[9,33],p:.96,color:'#304bc8'},{at:[65,33],p:.96,color:'#42a193'},{at:[124,33],p:.96,color:'#c7a431'}
  ]);
  d.strokes=[b];const un=B.raster(d);d.strokes=[a,b];const mixed=B.raster(d);
  S(get(un,17,33)[2]>get(un,17,33)[0]); S(get(un,112,33)[0]>get(un,112,33)[2]);
  S.notDeepEqual(get(un,63,33),get(mixed,63,33));
});
t('layer isolation, guide hiding, grayscale/flip and partial cuts do not mutate the source',()=>{
  const d=blank();d.layers.unshift({id:'guide',name:'補助線',role:'guide',visible:true,opacity:.5});
  d.strokes=[mark('guide','guide',{size:2},[{at:[12,19]},{at:[122,19]}]),mark('p','paint',{},[{at:[8,37]},{at:[41,37]},{at:[94,37]},{at:[125,37]}])];
  const full=B.raster(d),clean=B.raster(d,{clean:true});
  S.notDeepEqual(get(full,66,19),get(clean,66,19));
  const cut=B.cut(d,'p',1,1),c=B.raster(cut,{clean:true});
  S.deepEqual(get(c,65,37),get(clean,65,19));
  S.deepEqual(get(c,19,37),get(clean,19,37));
  S(!('omit' in d.strokes[1]));S.deepEqual(B.raster(B.cut(cut,'p',1,1,true)).data,full.data);
  const gray=B.raster(d,{gray:true,flip:true});
  const source=get(full,10,37);
  const expected=Math.round(source[0]*.2126+source[1]*.7152+source[2]*.0722);
  S.deepEqual(get(gray,d.width-1-10,37),[expected,expected,expected]);
});
t('format bounds reject invalid or unsafe document structures without mutation',()=>{
  const d=blank();d.strokes=[mark()];
  for(const alter of [
    x=>x.strokes[0].keys[0].color='',
    x=>x.strokes[0].keys[0].out='',
    x=>x.strokes[0].keys[0].p=1.4,
    x=>x.strokes[0].style.size=211,
    x=>x.strokes[0].layer='notfound',
    x=>x.layers.push({...x.layers[0]}),
  ]){const c=structuredClone(d);alter(c);S.throws(()=>B.raster(c))}
});


t('v4 can restore, render and seek 10,000 strokes but rejects 10,001',()=>{
  const d=blank();
  const keys=[{at:[10,10]},{at:[11,10]}];
  d.strokes=Array.from({length:10000},(_,i)=>mark('pen-'+i,'paint',{size:1},keys));
  const restored=B.project(JSON.parse(JSON.stringify(d))).snapshot();
  S.equal(restored.strokes.length,10000);
  const tl=B.timing(restored);
  S.deepEqual(tl.cursor(tl.duration),{count:10000,fraction:0});
  S.deepEqual(B.raster(restored,{count:10000}).data,B.raster(restored).data);
  d.strokes.push(mark('overflow','paint',{size:1},keys));
  S.throws(()=>B.validate(d),/筆数は10000以下です/);
});
