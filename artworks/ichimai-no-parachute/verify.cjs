'use strict';
const {withChrome}=require('../../atelier/tools/chrome.cjs'),B=require('../../atelier/expressiveness/brush.js'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
process.chdir(__dirname);
withChrome(async({js,waitFor,go,errors})=>{
 await go(pathToFileURL(path.resolve('../../atelier/studio.html')).href,"!!window.AtelierBrush");
 for(const name of ['studies/02-ink.json','strokes.json','media/ichimai-no-parachute-project.json']){
 const raw=fs.readFileSync(name,'utf8'),doc=JSON.parse(raw),want=doc.document||doc;
 await js(`(()=>{const s=document.getElementById("status");s.textContent="";const dt=new DataTransfer;dt.items.add(new File([${JSON.stringify(raw)}],"drawing.json",{type:"application/json"}));const e=document.getElementById("file");e.files=dt.files;e.dispatchEvent(new Event('change'));return true})()`);
 await waitFor('document.getElementById("status").textContent.includes("開きました")',30000);
 const count=+await js('document.getElementById("seek").max');assert.equal(count,want.strokes.length);
 async function compare(item){
 const hash=await js(`(()=>{const c=document.getElementById("view"),img=c.getContext('2d').getImageData(0,0,c.width,c.height);let a=5381;for(const v of img.data)a=(a*33^v)>>>0;return a;})()`);
 const pic=B.raster(item);let ref=5381;for(const v of pic.data)ref=(ref*33^v)>>>0;console.log(name,item.strokes.length,hash,ref);assert.equal(hash,ref);
 }
 await compare(want);
 if(doc.document){for(const i of [0,1,2,6]){await js(`document.getElementById("checkpoints").selectedIndex=${i};document.getElementById("restore").click();true`);await compare(doc.checkpoints[i].document);}}
 }
 assert.deepEqual(errors,[]);console.log('Studio v4 checks passed')
}).catch(e=>{console.error(e);process.exitCode=1});
