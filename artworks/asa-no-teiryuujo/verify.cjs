'use strict';
const {withChrome}=require('../../atelier/tools/chrome.cjs'),B=require('../../atelier/expressiveness/brush.js'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
process.chdir(__dirname);
let raw=fs.readFileSync('strokes.json','utf8'),d=JSON.parse(raw);
function hash(item){const p=B.raster(item);let a=5381;for(const v of p.data)a=(a*33^v)>>>0;return [a,p.width,p.height]}
withChrome(async({js,waitFor,go,errors})=>{
 await go(pathToFileURL(path.resolve('../../atelier/studio.html')).href,"!!window.AtelierBrush");
 await js(`(()=>{const s=document.getElementById("status");s.textContent="";const dt=new DataTransfer;dt.items.add(new File([${JSON.stringify(raw)}],"drawing.json",{type:"application/json"}));const e=document.getElementById("file");e.files=dt.files;e.dispatchEvent(new Event('change'));return true})()`);
 await waitFor('document.getElementById("status").textContent.includes("開きました")',30000);
 assert.equal(+await js('document.getElementById("seek").max'),d.strokes.length);
 async function compare(doc){const a=await js(`(()=>{const c=document.getElementById("view"),img=c.getContext('2d').getImageData(0,0,c.width,c.height);let a=5381;for(const v of img.data)a=(a*33^v)>>>0;return [a,c.width,c.height]})()`);assert.deepEqual(a,hash(doc));console.log(a)}
 await compare(d);
 await js(`(()=>{const a=document.getElementById('layers');a.value='guides';a.dispatchEvent(new Event('change'));const b=document.getElementById('layerVisible');if(!b.checked)b.click();return true})()`);
 d.layers[0].visible=true;
 await compare(d); assert.deepEqual(errors,[]);
 console.log('Studio checks passed: default ink and optional guide match RGBA');
}).catch(e=>{console.error(e);process.exitCode=1});
