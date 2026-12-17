'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),S=require('node:assert/strict');
const {spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const mode=process.argv[2]||'study';
const shelf=process.argv.includes('--shelf');
const chrome=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'pen-dawn-test-'));
const child=spawn(chrome,['--headless','--disable-gpu','--disable-background-networking','--disable-sync','--no-first-run','--no-default-browser-check','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','inherit','pipe','pipe']});
let pendingText='',sessionId,id=0;const pending=new Map(),errors=[];
child.on('exit',()=>{for(const r of pending.values())r[1](Error('browser closed'));pending.clear();fs.rmSync(profile,{recursive:true,force:true,maxRetries:8,retryDelay:120});});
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
async function ev(expression){
 const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
 if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
 return r.result.value;
}
async function waitFor(expr){
 for(let i=0;i<58;i++){if(await ev(expr).catch(()=>false))return;await wait(50)}
 throw Error('Timed out: '+expr);
}
const root=path.resolve(__dirname,'..');
(async()=>{
 const {targetId}=await call('Target.createTarget',{url:'about:blank'});
 ({sessionId}=await call('Target.attachToTarget',{targetId,flatten:true}));
 await call('Runtime.enable');await call('Page.enable');
 await call('Network.enable');
 await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 const target=shelf?path.resolve(root,'../ameagari-atelier/site/index.html'):path.join(root,'site/index.html');
 const url=pathToFileURL(target).href+(shelf?'#shu-ga-koboreru':'');
 await call('Page.navigate',{url});
 await waitFor('location.href==='+JSON.stringify(url)+'&&document.readyState==="complete"&&document.querySelector("#title").textContent==="朱がこぼれる"');
 const sha=require('node:crypto').createHash('sha256');
 for(const [w,h,name] of mode==='verify'?[]:mode==='final'?[[4200,2050,'shu-ga-koboreru.png'],[1260,615,'preview.png'],[420,205,'thumbnail.png']]:[[1260,615,'study.png'],[420,205,'study-small.png']]){
   const data=await ev(`(()=>{
    const d=${shelf?'PEN_GALLERY[PEN_GALLERY_IDS.indexOf("shu-ga-koboreru")]':'PEN_ARTWORK'};
    const c=document.createElement('canvas');c.width=${w};c.height=${h};
    const g=c.getContext('2d');g.setTransform(c.width/d.width,0,0,c.height/d.height,0,0);
    PenAtelier.render(g,d);return c.toDataURL('image/png').split(',')[1];
   })()`);
   const buffer=Buffer.from(data,'base64');
   S.equal(buffer.readUInt32BE(16),w);S.equal(buffer.readUInt32BE(20),h);
   sha.update(buffer);fs.writeFileSync(path.join(__dirname,name),buffer);
 }
 const details=await ev(`(()=>{
  const d=${shelf?'PEN_GALLERY[PEN_GALLERY_IDS.indexOf("shu-ga-koboreru")]':'PEN_ARTWORK'};
  const $=id=>document.getElementById(id);
  const initial=+$('seek').value; const canvas=$('base'); const img=canvas.toDataURL();
  $('seek').value=0;$('seek').dispatchEvent(new Event('input'));
  const blank=+$('seek').value===0&&canvas.toDataURL()!==img;
  const chapters=$('chapter').options.length-1;
  $('chapter').value=$('chapter').options[3].value;
  $('chapter').dispatchEvent(new Event('change'));
  const mid=+$('seek').value;
  $('speed').value='64';$('toggle').click();
  window.__inspect={d,img,blank,mid,initial,chapters};
  return {shelf:!!window.PEN_GALLERY_IDS,version:d.version,strokes:d.strokes.length,soft:d.strokes.filter(s=>s.brush==='soft').length,initial,blank,mid,chapters};
 })()`);
 S(details.blank&&details.mid>0&&details.chapters===4&&details.initial===details.strokes&&details.version===3,JSON.stringify(details));
 await waitFor('Number(document.getElementById("seek").value)>window.__inspect.mid');
 const exportOk=await ev(`(async()=>{
   const context=window.__inspect, $=id=>document.getElementById(id);
   $('finish').click();
   const finished=+$('seek').value===context.d.strokes.length&&$('base').toDataURL()===context.img;
   let saved=[];const create=URL.createObjectURL; URL.createObjectURL=b=>{saved.push(b);return create.call(URL,b)};
   HTMLAnchorElement.prototype.click=()=>{};
   $('seek').value=0;$('seek').dispatchEvent(new Event('input'));$('save').click();$('json').click();
   for(let i=0;i<50&&saved.length<2;i++)await new Promise(r=>setTimeout(r,20));
   const json=saved.find(b=>b.type==='application/json'),png=saved.find(b=>b.type==='image/png');
   const uri=png?await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(png)}):'';
   return finished&&uri===context.img&&json&&PenAtelier.serialize(JSON.parse(await json.text()))===PenAtelier.serialize(context.d);
 })()`);
 S(exportOk);S.deepEqual(errors,[]);
 console.log('Offline atelier render, zero seek, chapters, replay, full export at zero seek and JSON parity:',details,sha.digest('hex'));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{call('Browser.close').catch(()=>{});setTimeout(()=>child.kill(),350).unref()});
