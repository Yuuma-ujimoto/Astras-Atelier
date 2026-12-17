#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{spawn}=require('node:child_process'),{withChrome}=require('./chrome.cjs');
const root=path.resolve(__dirname,'../..'),{readCatalog,loadWork}=require('./catalog.cjs');
const index=readCatalog(), entries=index.works, expected=Object.fromEntries(entries.map(e=>[e.id,e.title]));
const idToOption=x=>String(entries.findIndex(w=>w.id===x));
const local=file=>pathToFileURL(path.join(root,file)).href;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function server(){
 const probe=net.createServer();
 const port=await new Promise((ok,no)=>{probe.once('error',no);probe.listen(0,'127.0.0.1',()=>ok(probe.address().port));});
 await new Promise(ok=>probe.close(ok));
 const child=spawn(process.execPath,['studio.mjs','dev','atelier'],{cwd:root,detached:true,env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
 let output='';
 child.stdout.on('data',b=>{output+=b});child.stderr.on('data',b=>{output+=b});
 const base='http://127.0.0.1:'+port;
 const until=Date.now()+9000;
 while(!output.includes(base+'/atelier/index.html')){
  if(child.exitCode!==null||Date.now()>until){
   try{process.kill(-child.pid,'SIGTERM')}catch(_){}
   throw Error('Server did not start: '+output);
  }
  await pause(45);
 }
 return {child,base};
}
(async()=>{
 const {child,base}=await server();
 try{await withChrome(async ({call,go,js,on,waitFor,errors})=>{
  const req=[], sizes={},canceled=new Set(),held=[];
  on('Network.requestWillBeSent',e=>req.push({url:e.request.url,id:e.requestId}));
  const statuses={};
  on('Network.responseReceived',e=>{
   statuses[e.response.url]=e.response.status;
   const headers=Object.entries(e.response.headers).find(([k])=>k.toLowerCase()==='content-length');
   if(headers)sizes[e.response.url]=Number(headers[1]);
  });
  on('Network.loadingFailed',e=>{if(e.canceled)canceled.add(e.requestId);});
  const ready=x=>waitFor('document.getElementById("title").textContent==='+JSON.stringify(expected[x])+' && Number(document.getElementById("seek").max)>0');
  const select=id=>js(`(()=>{const e=document.getElementById('works');e.value=${JSON.stringify(idToOption(id))};e.dispatchEvent(new Event('change'));return true;})()`);
  const HTTP=id=>base+'/artworks/'+id+'/strokes.json';
  const off=id=>local('atelier/offline/'+id+'.js');
  const menu=()=>js("Array.from(document.querySelectorAll('#works option')).filter(o=>o.value!=='import').map(o=>o.textContent)");
  const names=entries.filter(e=>e.listed!==false).map(e=>e.title);
  const hidden=entries.find(e=>e.listed===false);
  const chapters=id=>base+'/artworks/'+id+'/chapters.json';
  const catalog=base+'/artworks/catalog.json';
  const fileShelf=local('atelier/index.html');
  const rootShelf=base+'/atelier/index.html';
  await go(fileShelf,'Number(document.getElementById("seek").max)>0');
  await ready(index.defaultId);
  assert.deepEqual(req.map(x=>x.url).filter(url=>url.includes('/atelier/offline/')),[off('_catalog'),off(index.defaultId)]);
  assert.equal(req.filter(r=>r.url.includes('/artworks/')&&r.url.endsWith('.json')).length,0);
  assert(!req.some(r=>r.url.includes('library.generated.js')));
  assert.deepEqual(await menu(),names);
  await select('ito-no-saki');await ready('ito-no-saki');
  assert.deepEqual(req.map(x=>x.url).filter(url=>url.includes('/atelier/offline/')),[off('_catalog'),off(index.defaultId),off('ito-no-saki')]);
  await js('location.hash='+JSON.stringify('#'+hidden.id));
  await ready(hidden.id);
  assert(await js('Number(document.getElementById("seek").max)')===loadWork(hidden).page.strokes.length);
  await js('location.hash=""');
  await ready(index.defaultId);
  assert.deepEqual(await menu(),names);
  console.log('Finder: canonical metadata mirror '+fs.statSync(path.join(root,'atelier','offline','_catalog.js')).size+' bytes; only the selected wrapper, no JSON or old bundle.');
  req.length=0;
  await call('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  // Go through the actual user URL and wait for the application's redirect.
  await call('Page.navigate',{url:base+'/'});
  await waitFor('location.href==='+JSON.stringify(rootShelf));
  await ready(index.defaultId);
  const artRequests=()=>req.map(x=>x.url).filter(x=>x.includes('/artworks/'));
  assert.deepEqual(artRequests(),[catalog,HTTP(index.defaultId),chapters(index.defaultId)]);
  assert.equal(statuses[chapters(index.defaultId)],404);
  assert(await js('document.getElementById("chapters").hidden'));
  assert.deepEqual(await menu(),names);
  const firstBytes=sizes[HTTP(index.defaultId)];
  const metadataBytes=sizes[catalog];
  await select('ito-no-saki');await ready('ito-no-saki');
  assert.deepEqual(artRequests(),[catalog,HTTP(index.defaultId),chapters(index.defaultId),HTTP('ito-no-saki'),chapters('ito-no-saki')]);
  assert.equal(statuses[chapters('ito-no-saki')],200);
  assert.equal(await js('document.getElementById("chapter").options.length'),loadWork({id:'ito-no-saki'}).chapters.length+1);
  const switchBytes=sizes[HTTP('ito-no-saki')], pausedUrl=HTTP('tsuki-wo-hodoku');
  await call('Fetch.enable',{patterns:[{urlPattern:pausedUrl}]});
  on('Fetch.requestPaused',e=>held.push(e));
  await select('tsuki-wo-hodoku');
  for(let i=0;i<80&&!held.length;i++)await pause(30);
  assert.equal(held.length,1,'a real slow response should be pending');
  await select('ameagari-atelier');await ready('ameagari-atelier');
  try{await call('Fetch.continueRequest',{requestId:held[0].requestId})}catch(e){assert.match(e.message,/Invalid|not found|canceled/i);}
  await pause(100);
  assert.equal(await js('document.getElementById("title").textContent'),expected['ameagari-atelier']);
  assert(canceled.has(held[0].networkId)||canceled.size>0,'the discarded request was aborted');
  await select('tsuki-wo-hodoku');
  for(let i=0;i<80&&held.length<2;i++)await pause(30);
  assert.equal(held.length,2);
  await call('Fetch.fulfillRequest',{requestId:held[1].requestId,responseCode:200,
    responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from('{broken').toString('base64')});
  await waitFor('document.getElementById("status").textContent.includes("JSON形式")');
  assert.equal(await js('document.getElementById("title").textContent'),expected['ameagari-atelier']);
  await select('tsuki-wo-hodoku');
  for(let i=0;i<80&&held.length<3;i++)await pause(30);
  assert.equal(held.length,3);
  await call('Fetch.fulfillRequest',{requestId:held[2].requestId,responseCode:404,body:''});
  await waitFor('document.getElementById("status").textContent.includes("正本")');
  assert.equal(await js('document.getElementById("title").textContent'),expected['ameagari-atelier']);
  await call('Fetch.disable');
  await select('tsuki-wo-hodoku');await ready('tsuki-wo-hodoku');
  assert.equal(await js('document.getElementById("status").textContent'),'');
  assert(!req.some(r=>r.url.includes('/atelier/offline/')||r.url.includes('library.generated.js')));
  await call('Page.navigate',{url:rootShelf+'#'+hidden.id});
  await ready(hidden.id);
  await js('location.hash=""');
  await ready(index.defaultId);
  assert.deepEqual(await menu(),names);
  await call('Page.navigate',{url:base+'/works/ameagari-atelier/site/index.html#ito-no-saki'});
  await ready('ito-no-saki');
  await waitFor('location.href==='+JSON.stringify(rootShelf+'#ito-no-saki'));
  await js("document.querySelector('a[href=\"./studio.html\"]').click();true");
  await waitFor('location.href==='+JSON.stringify(base+'/atelier/studio.html')+' && !!window.AtelierBrush');
  assert(await js('!!document.getElementById("view").getContext("2d")'));
  assert.deepEqual(errors,[]);
  console.log('HTTP: canonical catalog bytes '+metadataBytes+', only default master on first load '+firstBytes+' bytes (optional chapters 404 accepted); switching to 糸の先 fetched its '+switchBytes+'-byte master and its chapters; no wrappers.');
  console.log('HTTP: abort race, malformed JSON, missing-work recovery, old deep link, and v4 link passed.');
 });}finally{try{process.kill(-child.pid,'SIGTERM')}catch(e){if(e.code!=='ESRCH')throw e}}
})().catch(e=>{console.error(e.stack);process.exitCode=1});

