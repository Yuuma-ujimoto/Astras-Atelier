// Chrome only; ephemeral offline profile. Run from this work's folder via node review/check.cjs [--final]
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const dir=path.resolve(__dirname,'..'),art=require('../strokes.json'),chap=require('../chapters.json'),N=art.strokes.length;
const chrome=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile=fs.mkdtempSync('/tmp/nagi-study-');
const proc=spawn(chrome,['--headless','--disable-gpu','--disable-sync','--disable-background-networking','--no-first-run','--no-default-browser-check','--user-data-dir='+profile,'--remote-debugging-pipe','--window-size=1480,1040','about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
const pending=new Map(),errors=[];let next=1,buf='',session;
function req(method,params={},tab=session){return new Promise((resolve,reject)=>{
  const id=next++;pending.set(id,{resolve,reject});
  proc.stdio[3].write(JSON.stringify({id,method,params,sessionId:tab})+'\0');
})}
proc.stdio[4].setEncoding('utf8');proc.stdio[4].on('data',s=>{
 buf+=s;let n;
 while((n=buf.indexOf('\0'))>=0){
 const v=JSON.parse(buf.slice(0,n));buf=buf.slice(n+1);
 if(v.method==='Runtime.exceptionThrown')errors.push(v.params.exceptionDetails.text);
 if(v.id&&pending.has(v.id)){const {resolve,reject}=pending.get(v.id);pending.delete(v.id);v.error?reject(Error(v.error.message)):resolve(v.result)}
 }
});
proc.on('exit',()=>{for(const {reject} of pending.values())reject(Error('chrome closed'));pending.clear()});
const poll=ms=>new Promise(r=>setTimeout(r,ms));
async function run(js){const obj=await req('Runtime.evaluate',{expression:js,returnByValue:true,awaitPromise:true});if(obj.exceptionDetails)throw Error(obj.exceptionDetails.exception?.description||obj.exceptionDetails.text);return obj.result.value}
async function open(f,hash=''){
 const url=pathToFileURL(path.resolve(dir,f)).href+hash;
 await req('Page.navigate',{url});
 for(let i=0;i<40;i++){
  if(await run("location.href==="+JSON.stringify(url)+" && document.readyState==='complete' && document.getElementById('seek')?.max==='"+N+"'").catch(()=>false))return;
  await poll(80)
 } throw Error('drawing not loaded')
}
async function png(w,name){
 const data=await run(`(()=>{const c=document.createElement('canvas');c.width=${w};c.height=${w}*11/15;const g=c.getContext('2d');g.scale(c.width/1500,c.height/1100);PenAtelier.render(g,PEN_ARTWORK);return c.toDataURL().split(',')[1]})()`);
 const bytes=Buffer.from(data,'base64');assert.equal(bytes.readUInt32BE(16),w);assert.equal(bytes.readUInt32BE(20),w*11/15);fs.writeFileSync(path.join(__dirname,name),bytes);
}
(async()=>{try{
const {targetId}=await req('Target.createTarget',{url:'about:blank'});
session=(await req('Target.attachToTarget',{targetId,flatten:true})).sessionId;
await req('Runtime.enable');await req('Page.enable');await req('Network.enable');
await req('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
await open('site/index.html');await png(1200,'study.png');
if(process.argv.includes('--final')) {await png(3600,'final.png');await tests()}
assert.equal(errors.length,0,JSON.stringify(errors));
}finally{proc.kill()}})().catch(e=>{console.error(e.message.slice(0,450));process.exitCode=1});
async function tests(){
 const base=await run("document.querySelector('#base').toDataURL()");
 const check=await run(`(async()=>{
 const $=id=>document.getElementById(id),snap=()=>$('base').toDataURL(),first=snap(),ok={};
 const key=k=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));
 const wait=t=>new Promise(r=>setTimeout(r,t)),n=Number($('seek').max);
 key('Home');ok.clear=Number($('seek').value)===0;key('ArrowRight');ok.step=Number($('seek').value)===1;key('End');ok.restore=first===snap();
 const go=i=>{$('chapter').selectedIndex=i;$('chapter').dispatchEvent(new Event('change'));return Number($('seek').value)};
 ok.chapters=PEN_CHAPTERS[PEN_ARTWORK.title].every((s,i)=>go(i+1)===s.from-1);
 $('finish').click();$('speed').value='32';$('toggle').click();await wait(710);$('toggle').click();const pos=Number($('seek').value);
 await wait(200);ok.pause=pos===Number($('seek').value)&&pos>0&&pos<n;
 let current;const original=URL.createObjectURL;URL.createObjectURL=b=>{current=b;return original(b)};HTMLAnchorElement.prototype.click=function(){};
 $('save').click();for(let i=0;i<60&&!current;i++)await wait(60);
 const saved=await new Promise(r=>{const v=new FileReader();v.onload=()=>r(v.result);v.readAsDataURL(current)});
 ok.savedPngDuringPlayback=saved===first;
 $('json').click();const json=await current.text();ok.savedJson=JSON.stringify(JSON.parse(json))===JSON.stringify(PEN_ARTWORK);
 const dt=new DataTransfer();dt.items.add(new File([json],'roundtrip.json',{type:'application/json'}));$('file').files=dt.files;
 $('file').dispatchEvent(new Event('change'));for(let i=0;i<30&&$('works').value!=='import';i++)await wait(60);
 ok.import=first===snap()&&$('works').value==='import';
 $('original').click();let cb=null,t=performance.now(),frames=0,prev=0;
 window.requestAnimationFrame=f=>(cb=f,1);
 $('toggle').click();
 while(cb&&frames<1200){let current=cb;cb=null;t+=200;current(t);frames++;let s=Number($('seek').value);if(s<prev)throw Error('nonmonotone');prev=s}
 ok.fullVirtualPlayback=Number($('seek').value)===n&&first===snap();
 return {ok,frames}
 })()`);
 console.log(check);assert(Object.values(check.ok).every(Boolean),'standalone check failed');
 for(const [width,height] of [[320,740],[390,844],[667,375]]){
  await req('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
  const dims=await run("[document.documentElement.scrollWidth,document.querySelector('#paper').getBoundingClientRect().width]");
  assert(dims[0]<=width+1&&dims[1]>108,JSON.stringify(dims))
 }
 console.log('320,390,667px widths OK');
 await req('Emulation.clearDeviceMetricsOverride');
 await open('../ameagari-atelier/site/index.html','#nagi-no-ma');
 assert((await run("document.querySelector('#base').toDataURL()"))===base,'standalone differs from shelf');
 const sizes=await run(`(()=>{const c=document.querySelector('#works');return [0,1,2,3,4].map(i=>{c.value=String(i);c.dispatchEvent(new Event('change'));return Number(document.querySelector('#seek').value)})})()`);
 assert.deepEqual(sizes,[200,200,5201,7616,N]);console.log('Offline Chrome, original 4 and new shelf',sizes);
}
