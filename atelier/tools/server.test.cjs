'use strict';
const fs=require('node:fs'),S=require('node:assert/strict'),net=require('node:net'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const path=require('node:path'),test=require('node:test');
const root=path.resolve(__dirname,'../..');
async function portNumber(){
 const s=net.createServer();
 const result=await new Promise((ok,no)=>{s.once('error',no);s.listen(0,'127.0.0.1',()=>ok(s.address().port))});
 await new Promise(resolve=>s.close(resolve));return result;
}
const digest=a=>crypto.createHash('sha256').update(a).digest('hex');
test('the paired runtime and canonical media can be accessed through the actual studio entry point',async()=>{
 const port=await portNumber();
 const env={...process.env,PORT:String(port)};const app=spawn(process.execPath,['studio.mjs','dev','ito-no-saki'],{cwd:root,env,stdio:['ignore','pipe','pipe'],detached:true});
 let out='';app.stdout.on('data',s=>out+=s);app.stderr.on('data',s=>out+=s);
 try{
  const base='http://127.0.0.1:'+port;
  await new Promise((ok,no)=>{
   const t=setTimeout(()=>no(Error('HTTP server did not start: '+out)),16000);
   app.once('exit',(code)=>{clearTimeout(t);no(Error('Exited '+code+' '+out))});
   app.stdout.on('data',s=>{if(out.includes('/atelier/index.html#ito-no-saki')){clearTimeout(t);ok()}});
  });
  async function check(url,status,opts={}){
    const r=await fetch(base+url,opts);S.equal(r.status,status,url);return r;
  }
  const redir=await check('/',302,{redirect:'manual'});
  S.equal(redir.headers.get('location'),'/atelier/index.html#ito-no-saki');
  S.doesNotMatch(await (await check('/atelier/index.html',200)).text(),/library\.generated\.js|offline\//);
  S.equal((await check('/works/ameagari-atelier/site/index.html',302,{redirect:'manual'})).headers.get('location'),'/atelier/index.html');
  S.equal((await check('/works/ito-no-saki/site/index.html',302,{redirect:'manual'})).headers.get('location'),'/atelier/index.html#ito-no-saki');
  await check('/.local/atelier-reorg/audit.json',404);
  await check('/artworks/ito-no-saki/LOG.md',404);
  await check('/atelier/tools/serve.cjs',404);
  S.match(await (await check('/atelier/studio.html',200)).text(),/画材スタジオ/);
  S.match(await (await check('/atelier/expressiveness/compare.html',200)).text(),/画材六景/);
  const v4=await check('/atelier/expressiveness/examples/05-mixing-v4.json',200);
  S.equal((await v4.json()).version,4);
  if(fs.existsSync(path.join(root,'atelier/expressiveness/review/contact-sheet.png')))await check('/atelier/expressiveness/review/contact-sheet.png',200,{method:'HEAD'});
  await check('/atelier/library.generated.js',404);
  await check('/atelier/offline/_catalog.js',404);
  await check('/atelier/offline/ito-no-saki.js',404);
  const metadata=await check('/artworks/catalog.json',200);
  S.match(metadata.headers.get('content-type'),/^application\/json/);
  S.deepEqual(Buffer.from(await metadata.arrayBuffer()),fs.readFileSync(path.join(root,'artworks','catalog.json')));
  const chapters=await check('/artworks/ito-no-saki/chapters.json',200);S((await chapters.json()).length>0);
  await check('/artworks/ameagari-atelier/chapters.json',404);
  await check('/artworks/zakuro-wo-hiraku/strokes.json',404);
  const asset='/artworks/ito-no-saki/media/ito-no-saki.png';
  const r=await check(asset,200);
  S.equal(digest(Buffer.from(await r.arrayBuffer())),digest(fs.readFileSync(path.join(root, '.'+asset))));
  const partial=await check(asset,206,{headers:{Range:'bytes=0-7'}});
  S.equal(Buffer.from(await partial.arrayBuffer()).toString('hex'),'89504e470d0a1a0a');
  const json=await check('/artworks/ito-no-saki/strokes.json',200);
  S.equal((await json.json()).title,'糸の先');
  console.log('HTTP: new page, legacy redirects, named startup, private-path isolation, PNG hash/range, original JSON verified.');
 }finally{
  try{process.kill(-app.pid,'SIGTERM')}catch(e){if(e.code!=='ESRCH')throw e;}
 }
});


test('HTTP follows live catalog changes without any generated files', async()=>{
 const os=require('node:os');
 const fixture=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'pen-live-catalog-'));
 const write=(f,data)=>{
  const dest=path.join(fixture,f);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,data);
 };
 let app;
 try{
  for(const f of ['studio.mjs','atelier/tools/serve.cjs','atelier/tools/catalog.cjs','atelier/catalog-schema.js','atelier/engine.js']){
   write(f,fs.readFileSync(path.join(root,f)));
  }
  const catalog={version:1,defaultId:'first',works:[{id:'first',title:'First'}]};
  const canon='artworks/catalog.json', update=()=>write(canon,JSON.stringify(catalog));
  update();
  const art=fs.readFileSync(path.join(root,'artworks/ameagari-atelier/strokes.json'));
  write('artworks/first/strokes.json',art);
  write('artworks/second/strokes.json',art);
  const port=await portNumber(),base='http://127.0.0.1:'+port;
  app=spawn(process.execPath,['studio.mjs','dev','atelier'],{cwd:fixture,env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe'],detached:true});
  await new Promise((ok,no)=>{
   const timer=setTimeout(()=>no(Error('HTTP server did not start in the clean fixture')),10000);
   app.once('exit',code=>{clearTimeout(timer);no(Error('Fixture server exited: '+code))});
   app.stdout.on('data',s=>{if(s.includes(base)){clearTimeout(timer);ok()}});
  });
  const get=(f,opts)=>fetch(base+'/'+f,opts);
  const second='artworks/second/strokes.json';
  S.deepEqual(await (await get(canon)).json(),catalog);
  S.equal((await get(second)).status,404);
  catalog.works=[{id:'second',title:'New first',listed:true}];
  catalog.defaultId='second';
  update();
  S.deepEqual(await (await get(canon)).json(),catalog);
  S.deepEqual(Buffer.from(await (await get(second)).arrayBuffer()),art);
  S.equal((await get('artworks/first/strokes.json')).status,404);
  S.equal((await get('works/second/site/index.html',{redirect:'manual'})).headers.get('location'),'/atelier/index.html');
  S.equal((await get('works/first/site/index.html',{redirect:'manual'})).status,404);
  S.equal(fs.existsSync(path.join(fixture,'atelier','offline')),false);
 }finally{
  if(app)try{process.kill(-app.pid,'SIGTERM')}catch(e){if(e.code!=='ESRCH')throw e;}
  fs.rmSync(fixture,{recursive:true,force:true});
 }
});
