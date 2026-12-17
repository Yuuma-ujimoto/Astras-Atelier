#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {withChrome}=require('./chrome.cjs');
const root=path.resolve(__dirname,'../expressiveness');
const out=path.join(root,'review');
fs.mkdirSync(out,{recursive:true});
withChrome(async ({go,js,errors})=>{
 await go(pathToFileURL(path.join(root,'compare.html')).href,'!!document.documentElement.dataset.rendered');
 const list=await js('ATELIER_EXAMPLES.map(x=>[x.id,x.title])');
 for(const [id,title] of list){
  const r=await js(`(()=>{
   const e=document.getElementById('examples');e.value=${JSON.stringify(id)};e.dispatchEvent(new Event('change'));
   const before=document.getElementById('before'),after=document.getElementById('after');
   if(!before.width||before.width!==after.width)throw Error('Missing comparison painting.');
   const w=before.width,h=before.height, ratio=Math.min(1,810/w),W=Math.round(w*ratio),H=Math.round(h*ratio);
   const c=document.createElement('canvas');c.width=W*2+72;c.height=H+118;
   const g=c.getContext('2d');g.fillStyle='#eee7d8';g.fillRect(0,0,c.width,c.height);
   g.fillStyle='#263a37';g.font='600 30px "Hiragino Mincho ProN",serif';g.fillText(${JSON.stringify(title)},24,45);
   g.font='16px system-ui';g.fillText('v3  基準の筆',24,77);g.fillText('v4  新しい画材',48+W,77);
   g.drawImage(before,24,94,W,H);g.drawImage(after,W+48,94,W,H);
   return {pair:c.toDataURL('image/png').split(',')[1],after:after.toDataURL('image/png').split(',')[1]};
  })()`);
  fs.writeFileSync(path.join(out,id+'-pair.png'),Buffer.from(r.pair,'base64'));
  fs.writeFileSync(path.join(out,id+'-v4.png'),Buffer.from(r.after,'base64'));
  console.log('Rendered '+title);
 }

 const src=list.map(([id])=>'data:image/png;base64,'+fs.readFileSync(path.join(out,id+'-pair.png')).toString('base64'));
 const contact=await js(`(async(src)=>{
  const tiles=await Promise.all(src.map(url=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=url;})));
  const c=document.createElement('canvas');const w=920,heights=tiles.map(i=>Math.round(w*i.height/i.width));
  const row=[Math.max(heights[0],heights[1]),Math.max(heights[2],heights[3]),Math.max(heights[4],heights[5])];
  c.width=1912;c.height=176+row.reduce((sum,v)=>sum+v,0);
  const g=c.getContext('2d');g.fillStyle='#242f2e';g.fillRect(0,0,c.width,c.height);
  g.fillStyle='#eae4d4';g.font='600 42px Hiragino Mincho ProN,serif';g.fillText('画材六景',24,60);
  g.font='19px system-ui';g.fillText('Astra Works  /  v3 と v4  ·  同じ構図、異なる筆の置き方',26,91);
  let y=114;
  for(let j=0;j<3;j++){for(let k=0;k<2;k++){const i=j*2+k;g.drawImage(tiles[i],24+k*(w+24),y,w,heights[i]);}y+=row[j]+18;}
  return c.toDataURL('image/png').split(',')[1];
 })(${JSON.stringify(src)})`);
 fs.writeFileSync(path.join(out,'contact-sheet.png'),Buffer.from(contact,'base64'));
 console.log('Rendered six-work contact sheet');
 if(errors.length)throw Error(errors.join('\n'));
}).catch(e=>{console.error(e.stack);process.exitCode=1});

