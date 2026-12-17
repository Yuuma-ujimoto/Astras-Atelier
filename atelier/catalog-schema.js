'use strict';
/* The same metadata rules apply to HTTP, Finder builds, and browser deep links. */
((root) => {
  const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const assetPattern = /^(?:[A-Za-z0-9][A-Za-z0-9._-]*\/)*[A-Za-z0-9][A-Za-z0-9._-]*\.(?:png|jpe?g|webp|svg|mp4|webm)$/i;
  const title = s => typeof s === 'string' && !!s.trim() && s.length <= 120 && !/[\u0000-\u001f\u007f]/.test(s);
  const fail = message => { throw new Error(message); };
  function validate(source) {
    if (source?.version !== 1) fail('Unsupported catalog version');
    if (!Object.keys(source).every(k => ['version','defaultId','works'].includes(k))) fail('Unknown catalog property');
    if (!Array.isArray(source.works) || !source.works.length) fail('Empty catalog');
    const ids = new Set();
    for (const w of source.works) {
      if (!w || typeof w !== 'object') fail('Invalid catalog entry');
      const {id, listed = true, cover, media = []} = w;
      if (!Object.keys(w).every(k => ['id','title','listed','cover','media'].includes(k))) fail('Unknown catalog property: '+id);
      if (typeof id !== 'string' || !idPattern.test(id) || ids.has(id)) fail('Invalid/duplicate id: '+id);
      ids.add(id);
      if (!title(w.title)) fail('Missing or invalid title: '+id);
      if (typeof listed !== 'boolean') fail('Invalid listed: '+id);
      if (!Array.isArray(media) || media.length > 32 || new Set(media).size !== media.length) fail('Invalid media list: '+id);
      if (![...(cover === undefined ? [] : [cover]),...media].every(f => typeof f === 'string' && assetPattern.test(f))) fail('Unsafe media path: '+id);
    }
    if (!source.works.some(w => w.listed !== false && w.id === source.defaultId)) fail('Missing listed default');
    return source;
  }
  const api = Object.freeze({validate,idPattern,title});
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PenCatalogSchema = api;
})(globalThis);
