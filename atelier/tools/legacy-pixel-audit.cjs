#!/usr/bin/env node
'use strict';
// Optional migration audit: compare the active legacy viewer to the preserved previous engine.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),S=require('node:assert/strict');
const {withChrome}=require('./chrome.cjs');
const root=path.resolve(__dirname,'../..'),alt=process.argv[2];
if(!alt)throw Error('Usage: node atelier/tools/legacy-pixel-audit.cjs /path/to/previous/engine.js');
const oldSource=fs.readFileSync(alt,'utf8');
const oldFolder=path.dirname(path.resolve(alt));
const oldPages={window:{}};
for(const n of ['artwork.js','gallery.js']) require('node:vm').runInNewContext(fs.readFileSync(path.join(oldFolder,n),'utf8'),oldPages);
const original=oldPages.window;
const oldMap=new Map([['ameagari-atelier',original.PEN_ARTWORK],...original.PEN_GALLERY_IDS.map((id,i)=>[id,original.PEN_GALLERY[i]])]);
const {readCatalog,loadWork,offline}=require('./catalog.cjs');
const available=readCatalog().works.filter(e=>fs.existsSync(path.join(offline,e.id+'.js')));
for(const e of available){
 const prior=oldMap.get(e.id)??JSON.parse(fs.readFileSync(path.join(oldFolder,'../..',e.id,'strokes.json'),'utf8'));
 S.equal(JSON.stringify(prior),JSON.stringify(loadWork(e).page),'Migrated ink data changed: '+e.id);
}
withChrome(async ({go,js,errors})=>{
 await go(pathToFileURL(path.join(root,'atelier','index.html')).href,'Number(document.getElementById("seek").max)>0');
 await js(`window.auditCurrent=window.PenAtelier;\n${oldSource}\nwindow.auditOld=window.PenAtelier;window.PenAtelier=window.auditCurrent;true`);
 const t=await js('PenAtelierWorkLoader.library().then(x=>x.entries.filter(e=>e.available).map(e=>e.id))');
 const results=[];
 for(const id of t){
  const r=await js(`(async()=>{
    const id=${JSON.stringify(id)},entry=(await PenAtelierWorkLoader.library()).entries.find(x=>x.id===id);
    const {page:art}=await PenAtelierWorkLoader.open(entry,new AbortController().signal);
    const exactScale=Math.min(1,1240/Math.max(art.width,art.height));
    const draw=(P,scale,first)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(art.width*scale));c.height=Math.max(1,Math.round(art.height*scale));
      const g=c.getContext('2d',{willReadFrequently:true});g.scale(c.width/art.width,c.height/art.height);P.render(g,art,first);return g.getImageData(0,0,c.width,c.height).data;};
    const eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
    return {id,complete:eq(draw(auditOld,exactScale,art.strokes.length),draw(auditCurrent,exactScale,art.strokes.length)),
      middle:eq(draw(auditOld,.44,Math.round(art.strokes.length/2)),draw(auditCurrent,.44,Math.round(art.strokes.length/2)))};
  })()`);
  results.push(r);console.log(r.id+' final='+r.complete+' mid='+r.middle);
 }
 S.equal(results.length,available.length);S(results.every(x=>x.complete&&x.middle));
 S.deepEqual(errors,[]);
 console.log(results.length+' legacy drawings: previous engine matches every RGBA pixel at the chosen full/half-stage scales.');
}).catch(e=>{console.error(e.stack);process.exitCode=1});

