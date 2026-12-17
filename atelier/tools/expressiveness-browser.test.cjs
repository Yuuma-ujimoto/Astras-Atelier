#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),S=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {withChrome}=require('./chrome.cjs'),root=path.resolve(__dirname,'../..');
const site=f=>pathToFileURL(path.join(root,'atelier',f)).href;
withChrome(async ({go,waitFor,call,js,errors})=>{
 const v4=site('studio.html'),old=site('index.html'),view='document.getElementById("view")';
 const click=id=>js('document.getElementById('+JSON.stringify(id)+').click();true');
 const set=(id,val,kind='change')=>js(`(()=>{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(val)};e.dispatchEvent(new Event(${JSON.stringify(kind)}));return true;})()`);
 const read=(id,key='value')=>js(`document.getElementById(${JSON.stringify(id)})[${JSON.stringify(key)}]`);
 await go(old,'Number(document.getElementById("seek").max)>0');
 await js("document.querySelector('a[href=\"./studio.html\"]').click();true");
 await waitFor('location.href==='+JSON.stringify(v4)+' && !!window.AtelierBrush');
 const bounds=await js(`(()=>{const a=${view}.getBoundingClientRect();return {x:a.left,y:a.top,w:a.width,h:a.height}})()`);
 S(bounds.w>100&&bounds.h>100);
 async function draw(coords){
  for(let i=0;i<coords.length;i++){
   const [u,v]=coords[i],mouse=i===0?'mousePressed':i===coords.length-1?'mouseReleased':'mouseMoved';
   await call('Input.dispatchMouseEvent',{type:mouse,x:bounds.x+bounds.w*u,y:bounds.y+bounds.h*v,
    button:mouse==='mouseMoved'?'none':'left',buttons:mouse==='mouseReleased'?0:1,clickCount:1,pointerType:'mouse'});
  }
 }
 await draw([[.15,.46],[.24,.39],[.35,.41],[.47,.43],[.56,.47],[.61,.4],[.68,.34]]);
 S.equal(Number(await read('seek','max')),1);
 S(Number(await js("document.getElementById('keys').options.length"))>=4);
 const original=await js(view+'.toDataURL()');
 await set('checkpointName','最初の筆');await click('checkpoint');
 await set('keys',1);await set('keyP',.24);
 await click('applyKey');
 S.notEqual(await js(view+'.toDataURL()'),original);
 await click('cut');
 const cut=await js(view+'.toDataURL()');
 await click('restoreCut');
 S.notEqual(await js(view+'.toDataURL()'),cut);
 await click('restore');
 S.equal(await js(view+'.toDataURL()'),original);
 await click('addLayer');await set('layerRole','guide');
 await set('medium','pencil');await draw([[.14,.73],[.28,.76],[.41,.7],[.55,.76],[.67,.74]]);
 S.equal(Number(await read('seek','max')),2);
 const guide=await js(view+'.toDataURL()');S.notEqual(guide,original);
 await click('clean'); S.equal(await js(view+'.toDataURL()'),original);
 await click('clean'); await click('flip');const flipped=await js(view+'.toDataURL()');S.notEqual(flipped,guide);
 await click('flip');S.equal(await js(view+'.toDataURL()'),guide);
 await click('gray');S.notEqual(await js(view+'.toDataURL()'),guide);await click('gray');
 await click('layerVisible');S.equal(await js(view+'.toDataURL()'),original);
 await click('layerVisible');await click('lower');await click('raise');
 await js(`(()=>{
  window.capture=null;
  const original=URL.createObjectURL;
  URL.createObjectURL=b=>{window.capture=b;return original.apply(URL,[b]);};
  HTMLAnchorElement.prototype.click=function(){};
  return true;
 })()`);
 await click('saveProject');
 const packed=await js('capture.text().then(JSON.parse)');
 S.equal(packed.format,'atelier-project');S.equal(packed.checkpoints[0].label,'最初の筆');S.equal(packed.document.strokes.length,2);S.equal(packed.document.layers.length,2);
 const epoch=await js(view+'.toDataURL()');
 await click('start');await click('savePng');
 await waitFor("capture?.type==='image/png'");
 const start=await js("capture.arrayBuffer().then(x=>new Uint8Array(x).length)");
 await click('end');await js('capture=null;true');await click('savePng');await waitFor("capture?.type==='image/png'");
 const end=await js("capture.arrayBuffer().then(x=>new Uint8Array(x).length)");S.notEqual(start,end);
 await click('start');await click('play');
 await waitFor('document.getElementById("play").textContent==="再生" && +document.getElementById("seek").value===2',16000);
 S.equal(await js(view+'.toDataURL()'),epoch);
 await click('saveDoc');const d=await js('capture.text().then(JSON.parse)');
 S.equal(d.version,4);S.equal(d.strokes[1].style.medium,'pencil');
 await js(`(()=>{
  const file=new File([${JSON.stringify(JSON.stringify(packed))}],'studio-test.json',{type:'application/json'});
  const d=new DataTransfer();d.items.add(file);const input=document.getElementById('file');input.files=d.files;
  input.dispatchEvent(new Event('change'));return true;
 })()`);
 await waitFor('document.getElementById("status").textContent.includes("開きました")');
 S.equal(await js(view+'.toDataURL()'),epoch);await click('restore');
 S.equal(await js(view+'.toDataURL()'),original);
 const compare=site('expressiveness/compare.html');
 await go(compare,'!!document.documentElement.dataset.rendered');
 const demos=await js('ATELIER_EXAMPLES.map(o=>o.id)');
 S.equal(demos.length,6);
 for(const demo of demos){
  await set('examples',demo);
  S.equal(await js('document.documentElement.dataset.rendered'),demo);
  S(await js("document.getElementById('before').toDataURL()!==document.getElementById('after').toDataURL()"));
 }
 S(await js("document.getElementById('afterData').href.endsWith('06-landscape-v4.json')"));
 S.deepEqual(errors,[]);
 console.log('v4 browser: pointer strokes, local layers/order/visibility, move/pressure edit, cut/restore, checkpoint file round-trip, gray/flip, two PNG phases, playback-final parity, six rendered comparisons passed.');
}).catch(e=>{console.error(e.stack);process.exitCode=1});

