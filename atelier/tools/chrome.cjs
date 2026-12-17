'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process');
const pause = ms=>new Promise(r=>setTimeout(r,ms));
async function withChrome(f){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'atelier-chrome-'));
 const chrome=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
 const child=spawn(chrome,['--headless','--disable-gpu','--disable-background-networking','--disable-sync','--no-first-run','--no-default-browser-check','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe','pipe','pipe']});
 let session,id=0,dead=false,err='',buf='';
 const pending=new Map(),errors=[],listeners=new Map();
 function on(name,fn){if(!listeners.has(name))listeners.set(name,new Set());listeners.get(name).add(fn);return ()=>listeners.get(name).delete(fn)}
 function call(method,params={}){
  if(dead)return Promise.reject(Error('Chrome is unavailable: '+err.slice(-200)));
  const n=++id;
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{pending.delete(n);reject(Error('Timed out: '+method+' '+err.slice(-300)))},140000);
   pending.set(n,{resolve,reject,timer});
   child.stdio[3].write(JSON.stringify({id:n,method,params,sessionId:session})+'\0');
  });
 }
 child.stderr.on('data',b=>{err=(err+b).slice(-6000)});
 child.stdio[3].on('error',()=>{});
 const halt=e=>{
  dead=true;
  for(const {timer,reject} of pending.values()){clearTimeout(timer);reject(e);}
  pending.clear();
 };
 child.on('error',halt);child.on('exit',(status)=>halt(Error('Chrome exited '+status+' '+err.slice(-500))));
 child.stdio[4].setEncoding('utf8');
 child.stdio[4].on('data',data=>{
  buf+=data;let i;
  while((i=buf.indexOf('\0'))>=0){
   const x=JSON.parse(buf.slice(0,i));buf=buf.slice(i+1);
   if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.exception?.description??x.params.exceptionDetails.text);
   if(x.method)for(const fn of listeners.get(x.method)??[])fn(x.params);
   const cb=pending.get(x.id);if(!cb)continue;
   pending.delete(x.id);clearTimeout(cb.timer);
   if(x.error)cb.reject(Error(x.error.message));else cb.resolve(x.result);
  }
 });
 async function js(expression){
  const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,timeout:130000});
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
  return r.result.value;
 }
 async function waitFor(expr, timeout=8000){
  const deadline=Date.now()+timeout;
  while(Date.now()<deadline){if(await js(expr).catch(()=>false))return;await pause(38)}
  throw Error('waitFor: '+expr);
 }
 async function go(url,expr='true'){
  await call('Page.navigate',{url});
  await waitFor('location.href==='+JSON.stringify(url)+' && document.readyState==="complete" && ('+expr+')');
 }
 try {
  const {targetId}=await call('Target.createTarget',{url:'about:blank'});
  session=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await call('Runtime.enable');await call('Network.enable');await call('DOM.enable');
  await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await call('Emulation.setDeviceMetricsOverride',{width:1240,height:1020,deviceScaleFactor:1,mobile:false});
  return await f({call,js,errors,waitFor,go,on});
 } finally {
  session=undefined;
  await Promise.race([call('Browser.close').catch(()=>{}),pause(850)]);
  if(child.exitCode===null&&child.signalCode===null)child.kill();
  if(!dead)await pause(250);
  try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:6,retryDelay:120})}catch(e){console.error('Chrome temporary profile cleanup: '+e.code)}
 }
}
module.exports={withChrome};

