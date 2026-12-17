'use strict';
(() => {
  const fileMode = location.protocol === 'file:';
  const collectionError = 'Finder用の作品棚がありません。Astra-worksで npm run atelier:build を実行し、開き直してください。';
  const fileUrl = (id, filename) => '../artworks/' + id + '/' + filename.split('/').map(encodeURIComponent).join('/');
  const pending = new WeakMap();
  let cachedCatalog, fileCatalog;
  if (fileMode) window.PenAtelierOffline = Object.freeze({
    catalog(payload, unavailableIds) {
      if (document.currentScript?.src === new URL('./offline/_catalog.js', location.href).href) {
        fileCatalog = {payload, unavailableIds};
      }
    },
    deliver(id,payload) {
      const request = pending.get(document.currentScript);
      if (request && request.id === id) request.accept(payload);
    }
  });
  const missing = '正本の strokes.json が見つかりません。';
  const offlineError = 'Finder用の筆跡がありません。Astra-worksで npm run atelier:build を実行し、開き直してください。';
  async function readCatalog() {
    let source, unavailable = new Set();
    if (fileMode) {
      await new Promise((resolve,reject) => {
        const script = document.createElement('script');
        script.src = './offline/_catalog.js';
        script.onload = () => { script.remove(); resolve(); };
        script.onerror = () => { script.remove(); reject(new Error(collectionError)); };
        document.head.append(script);
      });
      if (!fileCatalog) throw new Error(collectionError);
      source = fileCatalog.payload;
      unavailable = new Set(fileCatalog.unavailableIds);
      fileCatalog = undefined;
    } else {
      source = await json('../artworks/catalog.json',undefined,'作品棚');
    }
    const {defaultId, works} = window.PenCatalogSchema.validate(source);
    return {defaultId,entries:works.map(w => ({...w,listed:w.listed !== false,media:w.media ?? [],available:!unavailable.has(w.id)}))};
  }
  function library() { return cachedCatalog ??= readCatalog(); }
  function local(entry,signal) {
    return new Promise((accept, reject) => {
      const script = document.createElement('script');
      let received = false;
      const onAbort = () => finish(reject, signal.reason ?? new DOMException('Aborted','AbortError'));
      function finish(done, value) {
        pending.delete(script);
        signal.removeEventListener('abort',onAbort);
        script.onload = script.onerror = null;
        script.remove();
        done(value);
      }
      if (signal.aborted) { onAbort(); return; }
      pending.set(script,{id:entry.id,accept(payload){received=true;finish(accept,payload);}});
      script.onload = () => { if (!received) finish(reject,new Error(offlineError)); };
      script.onerror = () => finish(reject,new Error(offlineError));
      signal.addEventListener('abort',onAbort,{once:true});
      script.src = './offline/' + entry.id + '.js';
      document.head.append(script);
    });
  }
  async function json(url,signal,label,optional=false){
    const response=await fetch(url,{signal,cache:'no-store'});
    if (response.status === 404 && optional) return undefined;
    if (!response.ok) throw new Error(response.status===404&&label==='筆跡'?missing:label+'を読み込めません（HTTP '+response.status+'）。');
    // Editor imports have the same bound. The JSON is parsed only when this work is opened.
    const bytes = Number(response.headers.get('content-length'));
    if (bytes > 16*1024*1024) throw new Error(label+'が大きすぎます（上限16 MB）。');
    const text = await response.text();
    if (text.length > 16*1024*1024) throw new Error(label+'が大きすぎます（上限16 MB）。');
    try {return JSON.parse(text.replace(/^\uFEFF/,''));}
    catch (_) {throw new Error(label+'のJSON形式が正しくありません。');}
  }
  function validateChapters(parts,total){
    if (!Array.isArray(parts)||parts.some((p,i)=>
      typeof p?.title!=='string'||!p.title.trim()||p.title.length>120||!Number.isInteger(p.from)||!Number.isInteger(p.to)||
      p.from!==(i?parts[i-1].to+1:1)||p.from>p.to)||(parts.length&&parts.at(-1).to!==total)) {
      throw new Error('章の範囲が筆跡と一致しません。');
    }
    return parts;
  }
  async function open(entry,signal) {
    // HTTP always checks its current source. A deleted file can also be restored while the page is open.
    if(fileMode){
      if(!entry.available)throw new Error(offlineError);
      const payload=await local(entry,signal);
      const page=window.PenAtelier.validate(payload.page);
      return {page,chapters:validateChapters(payload.chapters,page.strokes.length)};
    }
    const page=window.PenAtelier.validate(await json(fileUrl(entry.id,'strokes.json'),signal,'筆跡'));
    const chapters=await json(fileUrl(entry.id,'chapters.json'),signal,'章',true);
    return {page,chapters:chapters===undefined?[]:validateChapters(chapters,page.strokes.length)};
  }
  window.PenAtelierWorkLoader=Object.freeze({library,open,fileUrl});
})();

