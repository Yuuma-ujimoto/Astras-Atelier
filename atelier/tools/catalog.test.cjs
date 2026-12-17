'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {validate}=require('../catalog-schema.js');
const {readCatalog,loadWork,cache,offline,renderOfflineCatalog}=require('./catalog.cjs');
const source=readCatalog();
test('the source contains titles and optional shelf metadata, not stroke-derived fields or URLs',()=>{
  assert.equal(validate(source),source);
  assert.ok(source.works.every(e=>e.id&&e.title));
  assert.ok(source.works.every(e=>Object.keys(e).every(k=>['id','title','listed','cover','media'].includes(k))));
});
test('invalid metadata fails without traversing arbitrary paths',()=>{
  const edit=f=>{const m=structuredClone(source);f(m);return m};
  for(const mutate of [
    m=>{ m.works.push(m.works[0]) },
    m=>{ m.works[0].id='../draft' },
    m=>{ m.works[0].cover='../off-limits.png' },
    m=>{ m.defaultId='__proto__' },
    m=>{ m.works[0].listed='yes' },
    m=>{ delete m.works[0].title },
    m=>{ m.works[0].strokeUrl='/unexpected.json' },
    m=>{ m.unexpected='not shelf metadata' },
  ])assert.throws(()=>validate(edit(mutate)));
});
test('catalog validation does not read or require any artwork files',()=>{
  const x=structuredClone(source);
  const added={id:'nonexistent-catalog-unit-fixture',title:'未到着の作品'};
  x.works.push(added);
  assert.equal(validate(x).works.at(-1),added);
  assert.throws(()=>loadWork(added),/Missing strokes.json/);
  assert.ok(loadWork(source.works[0]).page.strokes.length);
});
test('the Finder catalog mirrors catalog.json and each wrapper carries only its own work',()=>{
  const code=fs.readFileSync(cache,'utf8');
  let mirrored,unavailable;
  vm.runInNewContext(code,{window:{PenAtelierOffline:{catalog(payload,unavailableIds){
    mirrored=payload;unavailable=unavailableIds;
  }}}});
  assert.equal(JSON.stringify(mirrored),JSON.stringify(source));
  assert.equal(code,renderOfflineCatalog(source,unavailable));
  assert.ok(!code.includes('"page":')&&!code.includes('"strokes":')&&!code.includes('"strokeUrl":')&&!code.includes('"chaptersUrl":'));
  assert.ok(Buffer.byteLength(code)<Buffer.byteLength(JSON.stringify(source))+source.works.length*120+512);
  for(const e of source.works){
    const wrapper=path.join(offline,e.id+'.js');
    if(unavailable.includes(e.id)){
      assert.throws(()=>loadWork(e));
      assert.equal(fs.existsSync(wrapper),false);
      continue;
    }
    const work=loadWork(e);let received=0;
    const c={window:{PenAtelierOffline:{deliver(id,payload){
      assert.equal(id,e.id);assert.equal(JSON.stringify(payload),JSON.stringify(work));received++;
    }}}};
    vm.runInNewContext(fs.readFileSync(wrapper,'utf8'),c);
    assert.equal(received,1);
  }
});
