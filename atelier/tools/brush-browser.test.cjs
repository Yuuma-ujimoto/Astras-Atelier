#!/usr/bin/env node
'use strict';
// Offline browser checks. Optional argv[2]: pre-change engine.js for pixel parity.
// Optional argv[3]: destination PNG for the A/B comparison page.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),S=require('node:assert/strict');
const {spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const chrome=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'pen-brush-test-'));
const child=spawn(chrome,['--headless','--disable-gpu','--disable-background-networking','--disable-sync','--no-first-run','--no-default-browser-check','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
let pendingText='',sessionId,id=0;const pending=new Map(),errors=[];
child.on('exit',()=>{for(const r of pending.values())r[1](Error('browser closed'));pending.clear();try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:8,retryDelay:120})}catch(e){console.error('Temporary Chrome profile cleanup: '+e.code)}});
child.stdio[4].setEncoding('utf8');
child.stdio[4].on('data',s=>{
 pendingText+=s;let n;
 while((n=pendingText.indexOf('\0'))>=0){
  const v=JSON.parse(pendingText.slice(0,n));pendingText=pendingText.slice(n+1);
  if(v.method==='Runtime.exceptionThrown')errors.push(v.params.exceptionDetails.text);
  if(pending.has(v.id)){const [r,j]=pending.get(v.id);pending.delete(v.id);v.error?j(Error(v.error.message)):r(v.result)}
 }
});
function call(method,params={}){return new Promise((r,j)=>{pending.set(++id,[r,j]);child.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0')})}
function wait(ms){return new Promise(r=>setTimeout(r,ms))}
async function evalJS(expression){
 const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
 if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
 return r.result.value;
}
const site=f=>pathToFileURL(path.resolve(__dirname,'..',f)).href;
async function waitFor(expr){
 for(let i=0;i<50;i++){if(await evalJS(expr).catch(()=>false))return;await wait(50)}
 throw Error('Timed out: '+expr);
}
async function open(f){
 const url=site(f);await navigate(url,url);
 if(f==='index.html')await waitFor('Number(document.getElementById("seek").max)>0');
}
async function navigate(url,expected=url){
 await call('Page.navigate',{url});await waitFor('location.href==='+JSON.stringify(expected)+'&&document.readyState==="complete"');
}
async function libraryFlow(){
 const ea=await evalJS(`(async()=>{const library=await PenAtelierWorkLoader.library(),e=library.entries,d=document.getElementById('works'); return {defaultId:library.defaultId,counts:e.map(x=>[x.id,x.listed,x.title,x.available]), options:[...d.options].filter(x=>x.value!=='import').map(x=>x.textContent), style:!!document.querySelector('link[href=\"./style.css\"]').sheet}})()`);
 S(ea.style,'external CSS loaded when opened directly from Finder');
 S.deepEqual(ea.options,ea.counts.filter(e=>e[1]).map(e=>e[2]+(e[3]?'':'（読込不可）')));
 const sample=ea.counts.find(e=>e[0]==='ito-no-saki'), latest=ea.counts.filter(e=>e[1]&&e[3]).at(-1), hidden=ea.counts.find(e=>!e[1]);
 const count=id=>require('./catalog.cjs').loadWork({id}).page.strokes.length;
 S(sample&&latest&&hidden);
 const suffix='#'+sample[0], modern=site('index.html');
 const has=f=>fs.existsSync(require('node:url').fileURLToPath(site(f)));
 const legacy='../works/ameagari-atelier/site/index.html';
 const existingLegacy=has(legacy);
 await navigate((existingLegacy?site(legacy):modern)+suffix,modern+suffix);
 await waitFor('document.getElementById("title").textContent==='+JSON.stringify(sample[2]));
 S.equal(await evalJS("document.getElementById('title').textContent"),sample[2]);
 S.equal(await evalJS("Number(document.getElementById('seek').max)"),count(sample[0]));
 const cover=await evalJS("document.getElementById('artMedia').querySelector('a').href");
 S(fs.statSync(require('node:url').fileURLToPath(cover)).isFile());
 const hiddenLegacy='../works/'+hidden[0]+'/site/index.html';
 await navigate(has(hiddenLegacy)?site(hiddenLegacy):modern+'#'+hidden[0],modern+'#'+hidden[0]);
 await waitFor('document.getElementById("title").textContent==='+JSON.stringify(hidden[2]));
 S.equal(await evalJS("document.getElementById('title').textContent"),hidden[2]);
 await evalJS('location.hash='+JSON.stringify('#'+latest[0]));
 await waitFor("document.getElementById('title').textContent==="+JSON.stringify(latest[2]));
 S.equal(await evalJS("Number(document.getElementById('seek').max)"),count(latest[0]));
 S(!(await evalJS("Array.from(document.getElementById('works').options).some(o=>o.textContent==="+JSON.stringify(hidden[2])+")")));
 const legacyBrush='../works/ameagari-atelier/site/brush-preview.html';
 await navigate(has(legacyBrush)?site(legacyBrush):site('brush-preview.html'),site('brush-preview.html'));
 S(await evalJS("!!window.PEN_BRUSH_PREVIEW"));
 console.log('Library, file:// deep link, local media, unlisted route, and latest work:',latest[2],count(latest[0]));
 console.log(existingLegacy?'Old file:// redirect passed':'Old file:// redirect absent in this checkout; tested current file:// deep link.');
}
async function compareLegacy(){
 if(!process.argv[2])return;
 const source=fs.readFileSync(process.argv[2],'utf8');
 const result=await evalJS(`(async()=>{
  const next=window.PenAtelier;
  window.eval(${JSON.stringify(source)});
  const old=window.PenAtelier;window.PenAtelier=next;
  const {entries}=await PenAtelierWorkLoader.library();
  const examples=await Promise.all(entries.filter(e=>e.available).slice(0,3).map(e=>PenAtelierWorkLoader.open(e,new AbortController().signal).then(v=>v.page)));
  return examples.map(art=>{
   const raster=(lib,d,scale=1)=>{const c=document.createElement('canvas');c.width=Math.round(d.width*scale);c.height=Math.round(d.height*scale);const g=c.getContext('2d');g.setTransform(c.width/d.width,0,0,c.height/d.height,0,0);lib.render(g,d);return c.toDataURL()};
   return {title:art.title,version:art.version??'unversioned',same:raster(next,art)===raster(old,art),scaleHalf:raster(next,art,.5)===raster(old,art,.5),
     explicitV1:art.version!==undefined||raster(next,{...art,version:1})===raster(old,art),
     svg:next.svg(art)===old.svg(art)};
  })
 })()`);
 S(result.every(x=>x.same&&x.scaleHalf&&x.explicitV1&&x.svg),JSON.stringify(result));console.log('Legacy parity:',result);
}
async function preview(){
 S.equal(await evalJS("document.getElementById('brushPreview').hidden"),false);
 await evalJS("document.getElementById('brushPreview').click()");
 await waitFor("location.href.endsWith('/brush-preview.html')&&!!window.PEN_BRUSH_PREVIEW");
 const info=await evalJS(`(async()=>{
  const {hard,soft}=PEN_BRUSH_PREVIEW;
  const sample=(c,x,y)=>[...c.getContext('2d').getImageData(x,y,1,1).data];
  const h=document.getElementById('hard'),s=document.getElementById('soft');
  const hEdge=sample(h,320,207),sEdge=sample(s,320,207),hCenter=sample(h,320,226),sCenter=sample(s,320,226),paper=sample(s,320,180);
  const small=c=>{const k=document.createElement('canvas');k.width=240;k.height=150;const g=k.getContext('2d');g.drawImage(c,0,0,240,150);return [...g.getImageData(120,78,1,1).data]};
  let blob;const create=URL.createObjectURL;URL.createObjectURL=b=>{blob=b;return create(b)};HTMLAnchorElement.prototype.click=function(){};
  document.querySelector('#download-soft').click();
  const file=JSON.parse(await blob.text());
  return {status:document.querySelector('#status').textContent,sameRecipe:soft.strokes.every((m,i)=>{
   const {brush,feather,...common}=m;
   return JSON.stringify(common)===JSON.stringify(hard.strokes[i]);
  }),fileIsSample:JSON.stringify(file)===JSON.stringify(soft),hEdge,sEdge,hCenter,sCenter,paper,smallHard:small(h),smallSoft:small(s),soft}
 })()`);
 S.equal(info.status,'');S(info.sameRecipe&&info.fileIsSample);S(info.hEdge[0]>info.sEdge[0]&&info.sEdge[0]>info.paper[0]);
 S.deepEqual(info.hCenter,info.sCenter);S(info.smallHard[0]>info.smallSoft[0]);
 console.log('A/B',JSON.stringify({hard:info.hEdge,soft:info.sEdge,background:info.paper,smallHard:info.smallHard,smallSoft:info.smallSoft}));
 if(process.argv[3]){
  const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  fs.writeFileSync(process.argv[3],Buffer.from(shot.data,'base64'));
 }
 await call('Emulation.setDeviceMetricsOverride',{width:320,height:790,deviceScaleFactor:1,mobile:true});
 S(await evalJS("document.documentElement.scrollWidth<=321&&document.getElementById('soft').getBoundingClientRect().top>document.getElementById('hard').getBoundingClientRect().top"));
 await call('Emulation.clearDeviceMetricsOverride');
 return info.soft;
}
async function replay(spec){
 spec.strokes[0].pressure=spec.strokes[0].points.map((_,i)=>i/(spec.strokes[0].points.length-1));
 await open('index.html');
 const result=await evalJS(`(async()=>{
 const art=${JSON.stringify(spec)},$=id=>document.getElementById(id),P=PenAtelier,check={};
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),snapshot=c=>$(c).toDataURL();
 const dt=new DataTransfer();dt.items.add(new File([JSON.stringify(art)],'soft.json',{type:'application/json'}));
 $('file').files=dt.files;$('file').dispatchEvent(new Event('change'));
 for(let i=0;i<55&&$('works').value!=='import';i++)await wait(32);
 check.imported=$('works').value==='import'&&$('status').textContent==='';
 const full=snapshot('base'),scene=(count,travel)=>{
  const c=document.createElement('canvas');c.width=$('base').width;c.height=$('base').height;
  const g=c.getContext('2d');g.setTransform(c.width/art.width,0,0,c.height/art.height,0,0);
  if(count!==null)P.render(g,art,count);
  else P.stroke(g,art.ink,art.strokes[0],travel);
  return c.toDataURL();
 };
 check.opened=full===scene(art.strokes.length);
 $('seek').value='1';$('seek').dispatchEvent(new Event('input'));check.seek=snapshot('base')===scene(1);
 const timeline=P.timing(art),mid=timeline.marks[0].end*.43;let frame,virtual;
 Object.defineProperty(performance,'now',{value:()=>virtual,configurable:true});
 window.requestAnimationFrame=f=>(frame=f,1);window.cancelAnimationFrame=()=>{frame=null};
 function steps(list){
  $('reset').click();$('speed').value='1';virtual=400;$('toggle').click();
  for(const elapsed of list){virtual=400+elapsed;const f=frame;frame=null;if(!f)throw Error('no pending frame');f(virtual)}
  return snapshot('live');
 }
 const single=steps([mid]),many=steps([mid*.13,mid*.38,mid*.55,mid*.89,mid]);
 check.rateIndependent=single===many&&many===scene(null,timeline.marks[0].size*.43);
 let blob;const create=URL.createObjectURL;URL.createObjectURL=b=>{blob=b;return create(b)};HTMLAnchorElement.prototype.click=function(){};
 $('save').click();for(let i=0;i<50&&!blob;i++)await wait(42);
 const png=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(blob)});check.savedDuringReplay=png===full;
 let virtualFrames=0;
 while(frame&&virtualFrames<500){const f=frame;frame=null;virtual+=200;f(virtual);virtualFrames++}
 check.replayFinish=snapshot('base')===full&&Number($('seek').value)===art.strokes.length;
 $('json').click();const saved=JSON.parse(await blob.text());check.roundtrip=JSON.stringify(saved)===JSON.stringify(art);
 $('mark').value='1';$('color').value='#e4d0ac';$('apply').click();$('json').click();
 const revised=JSON.parse(await blob.text());
 check.colorEdit=revised.version===3&&revised.strokes[0].color==='#e4d0ac'&&revised.strokes[0].brush==='soft'&&JSON.stringify(revised.strokes[0].pressure)===JSON.stringify(art.strokes[0].pressure);
 $('original').click();check.undo=snapshot('base')===full;
 const d2=new DataTransfer();d2.items.add(new File([JSON.stringify(saved)],'restored.json',{type:'application/json'}));$('file').files=d2.files;$('file').dispatchEvent(new Event('change'));
 await wait(190);check.reopened=snapshot('base')===full&&$('status').textContent==='';
 const {entries}=await PenAtelierWorkLoader.library();
 const i=entries.findLastIndex(e=>e.listed&&e.available);
 $('works').value=String(i);$('works').dispatchEvent(new Event('change'));
 const expected=entries[i].title;
 for(let n=0;n<65&&$('title').textContent!==expected;n++)await wait(45);
 check.shelf=snapshot('base')!==full&&$('title').textContent===expected;
 return {check,virtualFrames}
 })()`);
 S(Object.values(result.check).every(Boolean),JSON.stringify(result));
 console.log('Offline replay:',result);
}
(async()=>{try{
 const {targetId}=await call('Target.createTarget',{url:'about:blank'});
 sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId;
 for(const field of ['Page','Runtime','Network'])await call(field+'.enable');
 await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await call('Emulation.setDeviceMetricsOverride',{width:1120,height:660,deviceScaleFactor:1,mobile:false});
 await open('index.html');
 await compareLegacy();
 const soft=await preview();
 await replay(soft);
 await libraryFlow();
 S.deepEqual(errors,[]);
}finally{
 sessionId=undefined;
 // Ask Chrome to close cleanly before cleaning its temporary profile.
 await Promise.race([call('Browser.close').catch(()=>{}),wait(1800)]);
 if(child.exitCode===null&&child.signalCode===null)child.kill();
}})().catch(e=>{console.error(e.stack);process.exitCode=1});
