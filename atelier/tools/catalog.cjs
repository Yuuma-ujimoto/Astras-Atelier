#!/usr/bin/env node
'use strict';

const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {validate}=require('../engine.js');
const schema=require('../catalog-schema.js');
const root=path.resolve(__dirname,'../..');
const works=path.join(root,'artworks'), manifest=path.join(works,'catalog.json');
const offline=path.resolve(__dirname,'../offline'), cache=path.join(offline,'_catalog.js');
const {idPattern,title}=schema;
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const readCatalog=()=>schema.validate(read(manifest));
const encode=value=>JSON.stringify(value).replace(/[<\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));

function isFile(base,name){
  const file=path.join(base,name);
  try{
    // Even missing work directories retain their safe metadata. They never broaden the server's allowlist.
    return fs.realpathSync(file)===file&&fs.statSync(file).isFile();
  }catch(e){if(e.code==='ENOENT'||e.code==='ENOTDIR')return false;throw e}
}
function validateChapters(value,marks){
  assert.ok(Array.isArray(value)&&value.length&&value.every((part,i)=>
    title(part?.title)&&Number.isInteger(part.from)&&Number.isInteger(part.to)&&
    part.from===(i?value[i-1].to+1:1)&&part.from<=part.to)&&value.at(-1).to===marks,'Invalid chapter intervals');
  return value;
}
function loadWork(entry){
  const folder=path.join(works,entry.id);
  assert.ok(isFile(folder,'strokes.json'),'Missing strokes.json: '+entry.id);
  const page=validate(read(path.join(folder,'strokes.json')));
  const chapters=isFile(folder,'chapters.json')?validateChapters(read(path.join(folder,'chapters.json')),page.strokes.length):[];
  return {page,chapters};
}
function renderOfflineCatalog(source,unavailableIds){
  return '// Derived for file:// only. Source: artworks/catalog.json. Do not edit.\nwindow.PenAtelierOffline.catalog('+encode(source)+','+encode(unavailableIds)+');\n';
}
function offlineCode(id,payload){
  return '// Derived for file:// only. Edit artworks/'+id+'/strokes.json instead.\nwindow.PenAtelierOffline.deliver('+encode(id)+','+encode(payload)+');\n';
}
function replace(file,data){
  if(fs.existsSync(file)&&fs.readFileSync(file,'utf8')===data)return;
  const temp=file+'.'+process.pid+'.tmp';
  fs.writeFileSync(temp,data,{flag:'wx'});
  try{fs.renameSync(temp,file)}finally{if(fs.existsSync(temp))fs.unlinkSync(temp)}
}
function compile(source,strictId){
  schema.validate(source);
  const wrappers=new Map(), failures=[];
  for(const e of source.works){
    try{wrappers.set(e.id,offlineCode(e.id,loadWork(e)))}
    catch(error){
      if(strictId===e.id)throw error;
      failures.push({id:e.id,error:error.message});
    }
  }
  return {wrappers,failures};
}
function buildOrCheck(source,write,strictId){
  const {wrappers,failures}=compile(source,strictId);
  const code=renderOfflineCatalog(source,failures.map(f=>f.id));
  if(write){
    fs.mkdirSync(offline,{recursive:true});
    for(const [id,js] of wrappers)replace(path.join(offline,id+'.js'),js);
    // Prune only generated per-work wrappers that are no longer referenced. No artwork files are touched.
    for(const f of fs.readdirSync(offline,{withFileTypes:true})){
      const id=f.name.endsWith('.js')?f.name.slice(0,-3):'';
      if(!f.isFile()||!idPattern.test(id)||wrappers.has(id))continue;
      const file=path.join(offline,f.name);
      if(fs.readFileSync(file,'utf8').startsWith('// Derived for file:// only. Edit artworks/'+id+'/strokes.json instead.\n'))fs.unlinkSync(file);
    }
    replace(cache,code);
  }else{
    assert.equal(fs.existsSync(cache)&&fs.readFileSync(cache,'utf8')===code,true,'The Finder catalog is missing or stale. Run npm run atelier:build.');
    for(const [id,js] of wrappers)assert.equal(fs.existsSync(path.join(offline,id+'.js'))&&fs.readFileSync(path.join(offline,id+'.js'),'utf8')===js,true,'Offline cache missing or stale: '+id);
  }
  for(const f of failures)console.warn(f.id+': '+f.error+' (kept in the shelf as unavailable in file://)');
  console.log((write?'build':'check')+': '+source.works.length+' entries; '+wrappers.size+' individual offline files');
}
function run([cmd,id,...flags]){
  if(cmd==='build'||cmd==='check'){
    assert.equal(id,undefined,'Unexpected arguments');
    buildOrCheck(readCatalog(),cmd==='build');
    return;
  }
  assert.ok(typeof id==='string'&&idPattern.test(id),'Use a lowercase hyphen-separated work id');
  if(cmd==='new'){
    assert.equal(flags.length,0,'Unexpected arguments');
    const folder=path.join(works,id);
    fs.mkdirSync(folder);
    fs.writeFileSync(path.join(folder,'BRIEF.md'),'# '+id+'\n\n意図・構図・確認したいこと。\n',{flag:'wx'});
    fs.writeFileSync(path.join(folder,'LOG.md'),'# 制作ログ\n\n試行・判断・確認結果。\n',{flag:'wx'});
    fs.mkdirSync(path.join(folder,'review'));fs.mkdirSync(path.join(folder,'studies'));
    console.log('Add artworks/'+id+'/strokes.json, then npm run atelier:add -- '+id);
    return;
  }
  if(cmd==='add'){
    const source=readCatalog();
    assert.ok(!source.works.some(w=>w.id===id),'Already registered: '+id);
    assert.ok(flags.every(f=>f==='--unlisted')&&flags.length<=1,'Unknown option');
    const {page}=loadWork({id});
    source.works.push({id,title:page.title,...(flags.includes('--unlisted')?{listed:false}:{})});
    buildOrCheck(source,true,id);
    replace(manifest,JSON.stringify(source,null,2)+'\n');
    console.log('Registered '+id+(flags.length?' (unlisted)':''));
    return;
  }
  throw Error('Use build, check, new <id>, or add <id> [--unlisted]');
}
if(require.main===module){
  try{run(process.argv.slice(2))}catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={readCatalog,loadWork,validateChapters,renderOfflineCatalog,offlineCode,works,manifest,cache,offline};

