#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const catalog=require('./catalog.cjs');
const initial=catalog.readCatalog();
const selected=process.argv[2];
if(selected&&!initial.works.some(w=>w.id===selected))throw Error('Unknown artwork: '+selected);
const files=new Map([
 ...['index.html','style.css','engine.js','app.js','catalog-schema.js','work-loader.js','brush-preview.html','brush-preview.js','studio.html','expressiveness/brush.js','expressiveness/studio.js','expressiveness/studio.css','expressiveness/compare.html','expressiveness/compare.js','expressiveness/compare.css','expressiveness/examples.generated.js'].map(f=>['/atelier/'+f,path.join(root,'atelier',f)])
]);
for(const name of ['01-pressure','02-branch','03-sphere','04-materials','05-mixing','06-landscape']) {
 for(const version of [3,4]) {
  const f='/atelier/expressiveness/examples/'+name+'-v'+version+'.json';files.set(f,path.join(root,f));
 }
 for(const type of ['pair','v4']){
  const f='/atelier/expressiveness/review/'+name+'-'+type+'.png';files.set(f,path.join(root,f));
 }
}
const sheet='/atelier/expressiveness/review/contact-sheet.png';if(fs.existsSync(path.join(root,sheet)))files.set(sheet,path.join(root,sheet));
const artworkUrl='/artworks/catalog.json';
const esc=s=>s.split('/').map(encodeURIComponent).join('/');
const type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
 '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp4':'video/mp4','.webm':'video/webm'};
const port=Number(process.env.PORT ?? 4310);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('PORT must be in 1..65535');
const server=http.createServer((req,res)=>{
 const requested=req.url.split('?')[0];
 const deny = code => {res.writeHead(code,{'Cache-Control':'no-store'});res.end()};
 if(req.method!=='GET'&&req.method!=='HEAD')return deny(405);
 let location, file=files.get(requested);
 // Re-read only the small canonical catalog for routes that rely on it. New registrations
 // and metadata changes work after refresh, without restarting or rebuilding the server.
 const legacy=requested.match(/^\/works\/([a-z0-9-]+)(?:\/site)?(?:\/index\.html|\/)?$/);
 const artwork=requested.match(/^\/artworks\/([a-z0-9-]+)\/(.+)$/);
 if(requested==='/'||requested==='/index.html'||requested===artworkUrl||legacy||artwork){
  try{
   if(fs.realpathSync(catalog.manifest)!==catalog.manifest)return deny(404);
   const current=catalog.readCatalog();
   if(requested==='/'||requested==='/index.html'){
    const id=current.works.some(w=>w.id===selected)?selected:current.defaultId;
    location='/atelier/index.html'+(id===current.defaultId?'':'#'+id);
   }else if(requested===artworkUrl){
    file=catalog.manifest;
   }else if(legacy&&current.works.some(w=>w.id===legacy[1])){
    location='/atelier/index.html'+(legacy[1]===current.defaultId?'':'#'+legacy[1]);
   }else if(artwork){
    const entry=current.works.find(w=>w.id===artwork[1]);
    const name=entry&&['strokes.json','chapters.json',entry.cover,...(entry.media??[])].find(f=>f&&esc(f)===artwork[2]);
    if(name)file=path.join(catalog.works,entry.id,name);
   }
  }catch(e){console.error(e.message);return deny(500)}
 }else if(requested==='/atelier'||requested==='/atelier/')location='/atelier/index.html';
 else if(requested==='/works/ameagari-atelier/site/brush-preview.html')location='/atelier/brush-preview.html';
 if(location){res.writeHead(302,{Location:location,'Cache-Control':'no-store'});return res.end();}
 if(!file)return deny(404);
 try{
  if(fs.realpathSync(file)!==file)return deny(404);
  const stat=fs.statSync(file);
  if(!stat.isFile())return deny(404);
  const size=stat.size;
  const headers={'Content-Type':type[path.extname(file).toLowerCase()]??'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes'};
  const range=req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
  let start=0,end=size-1,code=200;
  if(req.headers.range && (!range||!range[1]&&!range[2]))return deny(416);
  if(range){
   if(range[1]){start=Number(range[1]);end=range[2]?Math.min(Number(range[2]),end):end}
   else start=Math.max(0,size-Number(range[2]));
   if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
   code=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
  }
  headers['Content-Length']=end-start+1;
  res.writeHead(code,headers);
  if(req.method==='HEAD'||size===0)return res.end();
  const stream=fs.createReadStream(file,{start,end});
  stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
 }catch(_){return deny(404)}
});
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/atelier/index.html'+(!selected||selected===initial.defaultId?'':'#'+selected)));

