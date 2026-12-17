// Requires local Playwright and Chrome. No network service or real user profile.
const {chromium}=require(process.env.PW||'playwright');
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const page=require('../strokes.json'),n=page.strokes.length,chapters=require('../chapters.json');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--disable-background-networking']});
try {
 const context=await browser.newContext({offline:true,acceptDownloads:true,viewport:{width:1440,height:980}});
 const p=await context.newPage(); const issues=[];
 p.on('pageerror',e=>issues.push(e.message));
 p.on('request',q=>{if(q.url().startsWith('http'))issues.push(q.url())});
 const file=f=>pathToFileURL(path.resolve(root,f)).href;
 await p.goto(file('../ameagari-atelier/site/index.html')+'#nemuri-no-ori');
 const seek=async()=>Number(await p.inputValue('#seek'));
 const hash=async()=>p.evaluate(()=>document.querySelector('#base').toDataURL());
 assert.equal(await seek(),n);assert.equal(await p.textContent('#title'),page.title);
 const orig=await hash();
 for(let i=0;i<4;i++){await p.selectOption('#works',String(i));assert.equal(await seek(),[200,200,5201,n][i])}
 for(const ch of chapters){await p.selectOption('#chapter',String(ch.from-1));assert.equal(await seek(),ch.from-1)}
 await p.click('#next');assert.equal(await seek(),chapters.at(-1).from);
 await p.keyboard.press('Home');assert.equal(await seek(),0);
 await p.keyboard.press('ArrowRight');assert.equal(await seek(),1);
 await p.keyboard.press('End');assert.equal(await hash(),orig);
 console.log('4 gallery works, 10 chapters, arrows & rewind OK');
 await p.selectOption('#speed','32');await p.click('#toggle');await p.waitForTimeout(650);await p.click('#toggle');const pos=await seek();
 assert(pos>0&&pos<n);await p.waitForTimeout(120);assert.equal(await seek(),pos);
 console.log('realtime play & pause',pos);
 const d=async sel=>{const [download]=await Promise.all([p.waitForEvent('download'),p.click(sel)]);return fs.readFileSync(await download.path())};
 const img=await d('#save');assert.equal(img.readUInt32BE(16),2000);assert.equal(img.readUInt32BE(20),2400);
 assert.equal('data:image/png;base64,'+img.toString('base64'),orig);
 const json=await d('#json');assert.deepEqual(JSON.parse(json),page);
 await p.setInputFiles('#file',{name:'test.json',mimeType:'application/json',buffer:json});
 await p.waitForFunction(()=>document.querySelector('#works').value==='import');assert.equal(await hash(),orig);
 console.log('PNG at mid-replay == complete canvas; JSON import roundtrip == original');
 await p.goto(file('./site/index.html'));assert.equal(await hash(),orig);
 const render=async size=>{const url=await p.evaluate(w=>{
   const art=window.PEN_ARTWORK,c=document.createElement('canvas');c.width=w;c.height=w*1.2;const ctx=c.getContext('2d');ctx.scale(w/1000,w/1000);PenAtelier.render(ctx,art);return c.toDataURL()
 },size);return Buffer.from(url.split(',')[1],'base64')};
 fs.writeFileSync(path.join(__dirname,'final.png'),await render(3200));
 fs.writeFileSync(path.join(__dirname,'study.png'),await render(1000));
 for(const [width,height] of [[320,740],[390,844],[667,375]]){
  await p.setViewportSize({width,height});const dims=await p.evaluate(()=>[document.documentElement.scrollWidth,document.querySelector('#paper').getBoundingClientRect().width]);
  assert(dims[0]<=width+1&&dims[1]>110,JSON.stringify(dims))
 }
 console.log('standalone offline, 320/390/667px, export 3200x3840 OK');
 // Exercise real player in a deterministic, accelerated animation-frame clock.
 const frames=await p.evaluate(()=>{
   const $=id=>document.getElementById(id);let cb=null,t=performance.now(),frames=0,prev=0;
   window.requestAnimationFrame=f=>(cb=f,1);
   $('speed').value='32';$('toggle').click();
   while(cb&&frames<1000){let current=cb;cb=null;t+=240;current(t);frames++;let seek=Number($('seek').value);if(seek<prev)throw Error('reverse');prev=seek}
   return frames;
 });
 assert.equal(await seek(),n);assert.equal(await hash(),orig);assert.equal(issues.length,0,issues.toString());console.log('Full virtual replay to same pixels',frames,'frames; no browser errors or HTTP requests.');
}finally{await browser.close()}
})().catch(e=>{console.error(String(e).slice(0,300));console.error(e.stack.slice(-490));process.exitCode=1});
