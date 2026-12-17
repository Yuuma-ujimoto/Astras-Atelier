#!/usr/bin/env node
'use strict';
const {spawn}=require('node:child_process'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const dir=path.resolve(__dirname,'..'),work=require('../strokes.json');
const chrome=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile=fs.mkdtempSync('/tmp/quiet-pen-');
const child=spawn(chrome,['--headless','--disable-gpu','--disable-background-networking','--disable-sync','--no-first-run','--no-default-browser-check','--user-data-dir='+profile,'--remote-debugging-pipe','--window-size=1460,1000','about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
const requests=new Map(),errors=[];let messageID=1,tab,buffer='';
child.stdio[4].setEncoding('utf8');child.stdio[4].on('data',d=>{
 buffer+=d;let i;
 while((i=buffer.indexOf('\0'))>=0){
  const v=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);
  if(v.method==='Runtime.exceptionThrown') errors.push(v.params.exceptionDetails.text);
  if(requests.has(v.id)){
   const reply=requests.get(v.id);requests.delete(v.id);
   v.error?reply.reject(Error(v.error.message)):reply.resolve(v.result)
  }
 }
});
child.on('exit',()=>{for(const r of requests.values())r.reject(Error('Chrome closed'));requests.clear()});
function cdp(method,params={},sessionId=tab){
 const id=messageID++;
 return new Promise((resolve,reject)=>{requests.set(id,{resolve,reject});child.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0')})
}
async function js(expression){
 const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
 if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
 return r.result.value;
}
async function open(relative,hash=''){
 const url=pathToFileURL(path.resolve(dir,relative)).href+hash;
 await cdp('Page.navigate',{url});
 for(let i=0;i<50;i++){
  const good=await js(`location.href===${JSON.stringify(url)}&&document.readyState==='complete'&&document.getElementById('seek')?.max==='${work.strokes.length}'`).catch(()=>false);
  if(good)return;
  await new Promise(r=>setTimeout(r,65));
 }
 throw Error('Page did not reach expected stroke count');
}
async function png(name,w,h,clip=null){
 const {data}=await js(`(()=>{
  const page=PEN_ARTWORK, c=document.createElement('canvas'), g=c.getContext('2d',{alpha:false});
  const q=${JSON.stringify(clip)}||[0,0,page.width,page.height];
  c.width=${w};c.height=${h};
  g.scale(c.width/q[2],c.height/q[3]);g.translate(-q[0],-q[1]);PenAtelier.render(g,page);
  return {data:c.toDataURL('image/png').slice(22)};
 })()`);
 const bytes=Buffer.from(data,'base64');assert.equal(bytes.readUInt32BE(16),w);assert.equal(bytes.readUInt32BE(20),h);
 fs.writeFileSync(path.join(__dirname,name),bytes);
}
async function tests(){
 const results=await js(`(async()=>{
  const $=id=>document.getElementById(id),full=$('base').toDataURL(),out={};
  const wait=t=>new Promise(r=>setTimeout(r,t)),key=k=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));
  key('Home');out.home=$('seek').value==='0';key('ArrowRight');out.step=$('seek').value==='1';key('End');out.end=$('base').toDataURL()===full;
  out.chapters=window.PEN_CHAPTERS[PEN_ARTWORK.title].every((c,i)=>{
   $('chapter').selectedIndex=i+1;$('chapter').dispatchEvent(new Event('change'));return Number($('seek').value)===c.from-1});
  $('finish').click();$('speed').value='64';out.speed=$('speed').value==='64';
  $('toggle').click();await wait(675);$('toggle').click();
  const n=+$('seek').max,at=+$('seek').value;await wait(185);out.pause=at===+$('seek').value&&at>0&&at<n;
  let blob;const make=URL.createObjectURL;URL.createObjectURL=b=>{blob=b;return make(b)};HTMLAnchorElement.prototype.click=function(){};
  $('save').click();for(let i=0;i<50&&!blob;i++)await wait(45);
  const saved=await new Promise(r=>{const rd=new FileReader();rd.onload=()=>r(rd.result);rd.readAsDataURL(blob)});
  out.pngDuringPlayback=saved===full;$('json').click();
  const raw=await blob.text();out.json=JSON.stringify(JSON.parse(raw))===JSON.stringify(PEN_ARTWORK);
  const dt=new DataTransfer();dt.items.add(new File([raw],'restored.json',{type:'application/json'}));$('file').files=dt.files;
  $('file').dispatchEvent(new Event('change'));for(let i=0;i<39&&$('works').value!=='import';i++)await wait(50);
  out.reimport=$('works').value==='import'&&$('base').toDataURL()===full;$('original').click();
  let cb,t=performance.now(),frames=0,last=0;window.requestAnimationFrame=f=>(cb=f,1);$('toggle').click();
  while(cb&&frames<900){const f=cb;cb=null;t+=200;f(t);frames++;let n=Number($('seek').value);if(n<last)throw Error('Rewind in uninterrupted replay');last=n;}
  out.replayFinish=last===n&&$('base').toDataURL()===full;
  return {out,frames}
 })()`);
 assert(Object.values(results.out).every(Boolean),JSON.stringify(results));
 for(const [width,height] of [[320,650],[390,844],[667,375],[1280,720]]){
  await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<1000});
  const [doc,paper]=await js("[document.documentElement.scrollWidth,document.querySelector('#paper').getBoundingClientRect().width]");
  assert(doc<=width+1&&paper>100,'layout overflow or hidden paper');
 }
 await cdp('Emulation.clearDeviceMetricsOverride');console.log(JSON.stringify(results),'and 320 / 390 / 667 / 1280 px layout');
 if(process.argv.includes('--shelf')){
  const digest="(async()=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(document.querySelector('#base').toDataURL())))))()";
  const own=await js(digest);
  await open('../ameagari-atelier/site/index.html','#oto-ga-yamu-tokoro');
  const got=await js(`({title:document.querySelector('#works').selectedOptions[0]?.textContent,entries:[...document.querySelector('#works').options].filter(o=>o.value!=='import').length})`);
  assert.equal(got.title,work.title);assert.equal(got.entries,8);
  assert.deepEqual(await js(digest),own,'shelf and standalone are not pixel-equivalent');
  console.log('shelf',got,'canvas digest equal');

 }
}
(async()=>{try{
 const {targetId}=await cdp('Target.createTarget',{url:'about:blank'});
 tab=(await cdp('Target.attachToTarget',{targetId,flatten:true})).sessionId;
 for(const name of ['Page','Runtime','Network'])await cdp(name+'.enable');
 await cdp('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await open('site/index.html');
 if(process.argv.includes('--render')){
  await png('study.png',1440,960);
  await png('thumbnail.png',450,300);
  await png('detail-line.png',1200,1040,[1050,500,600,520]);
  await png('detail-metal.png',1420,680,[350,134,710,340]);
 }
 if(process.argv.includes('--final'))await png('oto-ga-yamu-tokoro.png',3840,2560);
 if(process.argv.includes('--test')) await tests();
 assert.deepEqual(errors,[]);
}finally{child.kill()}})().catch(e=>{console.error(e.stack);process.exitCode=1});
