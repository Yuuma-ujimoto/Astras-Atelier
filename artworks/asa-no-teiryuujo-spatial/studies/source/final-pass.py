from pathlib import Path
p=Path('refine.cjs'); s=Path('balance.cjs').read_text()
i=s.index("layer('return-light'")
j=s.index("layer('focal-accents'",i)
s=s[:i]+s[j:]
s=s.replace("dry('a2a592',28","wet('a8aa95',23").replace("dry('c6c4a7',14","wet('c1bda2',17")
s=s.replace("dry('a1a185',25","wet('a4a58d',25").replace("dry('d0caab',20","wet('cdc7ab',20")
s=s.replace("h('9c9e87',4.1,","h('a0a48b',3.8,")
i=s.index("phase('balance'")
s=s[:i]+"""phase('finish','03　朝霧と反射光・完成');
const doc=structuredClone(d);
const archive=JSON.parse(fs.readFileSync('../asa-no-teiryuujo-refined/strokes.json','utf8'));
const air=JSON.parse(fs.readFileSync('review/air-checkpoint.json','utf8'));
const focus=JSON.parse(fs.readFileSync('review/focus-checkpoint.json','utf8'));
const write=(f,x)=>fs.writeFileSync(f,JSON.stringify(x)+'\\n');
const all={format:'atelier-project',version:1,document:doc,checkpoints:[
{label:'00　前版・線画なしの精修',document:archive},
{label:'01　空と遠景',document:air},
{label:'02　反射光と軌道の距離感',document:focus},
{label:'03　朝霧と反射光・完成',document:doc}]};
assert(doc.layers.every(l=>l.role==='paint'));
assert.deepEqual([doc.width,doc.height],[1440,940]);
B.project(doc).load(all);
const fimg=B.raster(doc);
savePNG('media/asa-no-teiryuujo-spatial.png',fimg);
write('strokes.json',doc);write('media/asa-no-teiryuujo-spatial-project.json',all);
// Comparison plate: same complete viewport and scale on both sides, no paint edits.
const pre=B.raster(archive,{scale:.5}),now=B.raster(doc,{scale:.5});
const w=pre.width*2+16,imgH=pre.height,arr=new Uint8ClampedArray(w*imgH*4);
for(let j=0;j<imgH;j++){
 const a=j*pre.width*4,b=j*w*4;
 arr.fill(244,b,b+w*4);
 for(let t=b+3;t<b+w*4;t+=4)arr[t]=255;
 arr.set(pre.data.subarray(a,a+pre.width*4),b);
 arr.set(now.data.subarray(a,a+pre.width*4),b+(pre.width+16)*4);
}
savePNG('media/asa-no-teiryuujo-spatial-compare.png',{width:w,height:imgH,data:arr});
savePNG('review/thumbnail.png',B.raster(doc,{scale:.35}));
savePNG('review/gray-flipped.png',B.raster(doc,{scale:.50,flip:true,gray:true}));
function crop(x,y,w,h,name){
 const data=new Uint8ClampedArray(w*h*4);for(let j=0;j<h;j++){
  const i=((j+y)*doc.width+x)*4;
  data.set(fimg.data.subarray(i,i+w*4),j*w*4);
 }
 savePNG('review/'+name+'.png',{width:w,height:h,data});
}
crop(427,277,459,244,'focal-crop');
crop(1070,219,316,353,'station-crop');
console.log(JSON.stringify({strokes:doc.strokes.length,layers:doc.layers.length,dabs:dabs(doc),checkpoints:all.checkpoints.map(x=>x.label)}));
"""
p.write_text(s)
