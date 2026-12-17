#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),S=require('node:assert/strict'),{spawn}=require('node:child_process'),p=require('node:path'),{pathToFileURL}=require('node:url');
const chrome=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const child=spawn(chrome,['--headless','--disable-gpu','--disable-background-networking','--disable-sync','--no-first-run','--no-default-browser-check','--remote-debugging-pipe','--user-data-dir='+fs.mkdtempSync('/tmp/atelier-pen-render-'),'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
let buf='',id=0,sessionId;const queue=new Map(),errors=[];
child.on('exit',()=>{for(const q of queue.values())q[1](Error('Chrome ended'));queue.clear()});
child.stdio[4].setEncoding('utf8');
child.stdio[4].on('data',data=>{buf+=data;let j;while((j=buf.indexOf('\0'))>=0){
 const v=JSON.parse(buf.slice(0,j));buf=buf.slice(j+1);
 if(v.method==='Runtime.exceptionThrown')errors.push(v.params.exceptionDetails.text);
 if(queue.has(v.id)){const [resolve,reject]=queue.get(v.id);queue.delete(v.id);if(v.error)reject(Error(v.error.message));else resolve(v.result)}
}});
const cdp=(method,params={})=>new Promise((r,j)=>{queue.set(++id,[r,j]);child.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0')});
async function js(expression){
 const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
 if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;
}
const art=require('../strokes.json'),chap=require('../chapters.json');
async function open(file,anchor=''){
 const url=pathToFileURL(p.resolve(__dirname,'..',file)).href+anchor;await cdp('Page.navigate',{url});
 for(let i=0;i<52;i++){
  if(await js(`location.href===${JSON.stringify(url)}&&document.readyState==='complete'&&document.querySelector('#seek')?.max==='${art.strokes.length}'`).catch(()=>false))return;
  await new Promise(r=>setTimeout(r,80));
 }throw Error('work did not load');
}
async function png(name,w,h,region=[0,0,art.width,art.height]){
 const b=Buffer.from(await js(`(()=>{const c=document.createElement('canvas');c.width=${w};c.height=${h};const g=c.getContext('2d',{alpha:false}),[x,y,w,h]=${JSON.stringify(region)};g.scale(c.width/w,c.height/h);g.translate(-x,-y);PenAtelier.render(g,PEN_ARTWORK);return c.toDataURL().split(',')[1]})()`),'base64');
 S.equal(b.readUInt32BE(16),w);S.equal(b.readUInt32BE(20),h);fs.writeFileSync(p.join(__dirname,name),b);
}
async function tests(){
 const result=await js(`(async()=>{
 const $=x=>document.getElementById(x),snap=()=>$('base').toDataURL(),full=snap(),ok={},step=()=>Number($('seek').value);
 const wait=t=>new Promise(r=>setTimeout(r,t)),k=key=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
 k('Home');ok.home=step()===0;k('ArrowRight');ok.step=step()===1;k('End');ok.end=snap()===full;
 ok.chapters=window.PEN_CHAPTERS[PEN_ARTWORK.title].every((c,i)=>{$('chapter').selectedIndex=i+1;$('chapter').dispatchEvent(new Event('change'));return step()===c.from-1});
 $('finish').click();$('speed').value='64';ok.speed=$('speed').value==='64';$('toggle').click();await wait(510);$('toggle').click();const pos=step();await wait(170);
 ok.pause=pos===step()&&pos>0&&pos<Number($('seek').max);
 let blob;const get=URL.createObjectURL;URL.createObjectURL=b=>{blob=b;return get(b)};HTMLAnchorElement.prototype.click=function(){};
 $('save').click();for(let i=0;i<40&&!blob;i++)await wait(55);
 const saved=await new Promise(r=>{const a=new FileReader();a.onload=()=>r(a.result);a.readAsDataURL(blob)});ok.png=full===saved;
 $('json').click();const raw=await blob.text();ok.savedJson=JSON.stringify(JSON.parse(raw))===JSON.stringify(PEN_ARTWORK);
 const d=new DataTransfer();d.items.add(new File([raw],'restored.json',{type:'application/json'}));$('file').files=d.files;$('file').dispatchEvent(new Event('change'));
 for(let i=0;i<40&&$('works').value!=='import';i++)await wait(48);
 ok.reimport=full===snap()&&$('works').value==='import';$('original').click();let cb,ms=performance.now(),frames=0,last=0;
 window.requestAnimationFrame=f=>(cb=f,1);$('toggle').click();
 while(cb&&frames<900){const f=cb;cb=null;ms+=200;f(ms);frames++;if(step()<last)throw Error('playback moved backward');last=step()}
 ok.complete=step()===Number($('seek').max)&&full===snap();
 return {ok,frames}
 })()`);
 S(Object.values(result.ok).every(Boolean),JSON.stringify(result));console.log(JSON.stringify(result));
 for(const [width,height] of [[320,640],[390,844],[667,375],[1280,720]]){
  await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<1000});
  const [doc,canvas]=await js("[document.documentElement.scrollWidth,document.querySelector('#paper').getBoundingClientRect().width]");
  S(doc<=width+1&&canvas>100);
 }
 await cdp('Emulation.clearDeviceMetricsOverride');console.log('Widths 320, 390, 667, 1280 tested');
}
(async()=>{try{
 const {targetId}=await cdp('Target.createTarget',{url:'about:blank'});
 sessionId=(await cdp('Target.attachToTarget',{targetId,flatten:true})).sessionId;
 for(const q of ['Runtime','Page','Network'])await cdp(q+'.enable');
 await cdp('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await open('site/index.html');
 if(process.argv.includes('--preview')){
  await png('study.png',912,1152);
  await png('thumbnail.png',342,432);
  await png('veil-detail.png',790,1040,[519,311,395,520]);
 }
 if(process.argv.includes('--final'))await png('ha-no-naka-no-sora.png',2850,3600);
 if(process.argv.includes('--test'))await tests();
 if(process.argv.includes('--shelf')){
  const digest="(async()=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(document.querySelector('#base').toDataURL())))))()";
  const a=await js(digest);
  await open('../ameagari-atelier/site/index.html','#ha-no-naka-no-sora');
  S.equal(await js("document.querySelector('#works').selectedOptions[0].textContent"),art.title);S.deepEqual(await js(digest),a);
  console.log('Shelf and standalone reach the identical canvas');
 }
 S.deepEqual(errors,[]);
}finally{child.kill()}})().catch(e=>{console.error(e.stack);process.exitCode=1});
