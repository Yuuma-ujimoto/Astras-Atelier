'use strict';
(async () => {
  const $ = id => document.getElementById(id);
  const P = window.PenAtelier;
  const base = $('base'), live = $('live'), paper = $('paper');
  const seek = $('seek'), speed = $('speed'), tip = $('tip'), locator = $('locator');
  const count = $('count'), toggle = $('toggle'), status = $('status');
  const number = n => String(n).padStart(3,'0');
  const works = $('works'), editor = $('editor'), mark = $('mark'), color = $('color'), pin = $('markPin');
  const loader = window.PenAtelierWorkLoader;
  let library;
  status.textContent = '作品棚を読み込み中…';
  try { library = await loader.library(); }
  catch (e) {
    status.textContent = '作品棚を開けません。' + e.message;
    return;
  }
  const entries = library.entries;
  const defaultIndex = entries.findIndex(e => e.id === library.defaultId);
  $('brushPreview').hidden = false;
  const drafts = new Map();
  let source = null, sourceChapters = [], workIndex = -1, importSequence = 0, activeRequest;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let page, clock, ink, pencil, drawn, time = 0, frame = 0, last = 0, playing = false;
  let cursor = { count: 0, fraction: 0 };

  function prepare(canvas, sheet) {
    // Keep both transparent and opaque surfaces at the same page resolution.
    const scale = Math.min(2, 4096 / Math.max(sheet.width, sheet.height), Math.sqrt(5000000 / (sheet.width * sheet.height)));
    canvas.width = Math.round(sheet.width * scale);
    canvas.height = Math.round(sheet.height * scale);
    const c = canvas.getContext('2d');
    c.setTransform(canvas.width / sheet.width, 0, 0, canvas.height / sheet.height, 0, 0);
    return c;
  }
  function clearLocator() {
    locator.hidden = true;
    paper.style.cursor = '';
  }
  function showMarker(point) {
    tip.hidden = !point;
    if (!point) return;
    tip.style.left = (100 * point[0] / page.width) + '%';
    tip.style.top = (100 * point[1] / page.height) + '%';
  }
  function refresh() {
    $('playIcon').setAttribute('href', playing ? '#pause' : '#triangle');
    $('playLabel').textContent = playing ? '一時停止'
      : time >= clock.duration ? '一筆目から再生' : time === 0 ? '筆跡を再生' : '続きから';
    $('reset').disabled = $('prev').disabled = time === 0 && !playing;
    $('finish').disabled = $('next').disabled = time >= clock.duration;
    toggle.title = $('playLabel').textContent + '（Space）';
  }
  function show(ms) {
    time = Math.min(clock.duration, Math.max(0, ms));
    cursor = clock.cursor(time);
    const n = cursor.count, part = cursor.fraction;
    if (drawn < 0 || n < drawn) {
      P.render(ink, page, n);
      drawn = n;
    }
    while (drawn < n) P.stroke(ink, page.ink, page.strokes[drawn++]);
    pencil.clearRect(0, 0, page.width, page.height);
    let point = null;
    if (part > 0) {
      point = P.stroke(pencil, page.ink, page.strokes[n], part * clock.marks[n].size);
    } else if (playing && n > 0 && n < page.strokes.length) {
      const a = page.strokes[n - 1].points.at(-1), b = page.strokes[n].points[0];
      const end = clock.marks[n - 1].end, gap = clock.marks[n].start - end;
      const f = gap > 0 ? (time - end) / gap : 1;
      point = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    }
    const current = page.strokes[n];
    tip.style.background = page.version >= P.COLOR_VERSION ? (current?.color ?? page.ink) : '';
    showMarker(reduceMotion.matches ? null : point);
    drawPin();
    if (count.textContent !== number(n) || !seek.hasAttribute('aria-valuetext')) {
      count.textContent = number(n);
      seek.value = n;
      seek.setAttribute('aria-valuetext', page.strokes.length + '筆中' + n + '筆');
      $('reset').disabled = $('prev').disabled = time === 0 && !playing;
      $('finish').disabled = $('next').disabled = time >= clock.duration;
    }
    seek.style.setProperty('--at', (100 * n / page.strokes.length) + '%');
  }
  function pause() {
    if (frame) cancelAnimationFrame(frame);
    playing = false;
    frame = 0;
    showMarker(null);
    if (page) { refresh(); drawPin(); }
  }
  function jump(n) {
    pause();
    clearLocator();
    show(clock.at(Math.max(0, Math.min(page.strokes.length, n))));
    refresh();
  }
  function tick(now) {
    if (!playing) return;
    const elapsed = Math.max(0, now - last);
    last = now;
    show(time + elapsed * Number(speed.value));
    if (time >= clock.duration) pause();
    else frame = requestAnimationFrame(tick);
  }
  function play() {
    clearLocator();
    if (time >= clock.duration) jump(0);
    playing = true;
    drawPin();
    last = performance.now();
    refresh();
    frame = requestAnimationFrame(tick);
  }
  function updateColors() {
    const colors = [...new Set(page.strokes.map(s => (s.color ?? page.ink).toLowerCase()))];
    const palette = $('palette');
    $('inkCount').textContent = colors.length === 1 && ['#211e1a','#000000'].includes(colors[0])
      ? '黒インク一色' : '色インク' + colors.length + '色';
    palette.replaceChildren();
    palette.hidden = colors.length < 2;
    for (const value of colors.slice(0, 10)) {
      const swatch = document.createElement('li');
      swatch.style.backgroundColor = value;
      swatch.title = value;
      swatch.setAttribute('aria-label', value);
      palette.append(swatch);
    }
  }
  function indexOfMark() { return mark.validity.valid ? Number(mark.value) - 1 : -1; }
  function drawPin() {
    const i = indexOfMark();
    pin.hidden = !page || !editor.open || playing || cursor.count !== page.strokes.length || i < 0;
    if (pin.hidden) return;
    const [x,y] = page.strokes[i].points[0];
    pin.style.left = (100*x/page.width) + '%';
    pin.style.top = (100*y/page.height) + '%';
  }
  function updateEditor() {
    const i = indexOfMark();
    $('apply').disabled = color.disabled = i < 0;
    $('defaultInk').disabled = i < 0 || page.strokes[i].color === undefined;
    if (i >= 0) color.value = (page.strokes[i].color ?? page.ink).toLowerCase();
    drawPin();
  }
  function load(art, original, index, selectedMark, chapters) {
    const timeline = P.timing(art); // Validate the whole input before replacing the previous drawing.
    const sections = index < 0 ? [] : (chapters ?? (index === workIndex ? sourceChapters : []));
    pause();
    page = art;
    source = original;
    sourceChapters = sections;
    workIndex = index;
    updateMedia(index);
    clock = timeline;
    status.textContent = '';
    document.title = page.title + ' | ペンのアトリエ';
    $('title').textContent = page.title;
    $('dimensions').textContent = page.width + ' × ' + page.height;
    updateColors();
    $('total').textContent = number(page.strokes.length);
    updatePaperLabel();
    const restore = $('original');
    restore.hidden = page === source && workIndex >= 0;
    restore.textContent = page === source ? '最初の作品に戻る' : '色編集を戻す';
    updateOptions(index);
    $('importChoice').hidden = index >= 0;
    works.value = index < 0 ? 'import' : String(index);
    mark.max = page.strokes.length;
    mark.value = Math.min(page.strokes.length, selectedMark);
    editor.hidden = false;
    document.documentElement.style.setProperty('--ratio', String(page.width / page.height));
    ink = prepare(base, page);
    pencil = prepare(live, page);
    drawn = -1;
    const select = $("chapter");
    select.replaceChildren(new Option("章の始めへ", ""));
    for (const part of sections) select.add(new Option(part.title, String(part.from - 1)));
    $("chapters").hidden = sections.length === 0;
    seek.max = page.strokes.length;
    seek.removeAttribute('aria-valuetext');
    seek.disabled = toggle.disabled = $('save').disabled = $('json').disabled = false;
    jump(page.strokes.length);
    updateEditor();
  }
  function tryLoad(art, original = art, index = -1, selectedMark = 1, chapters) {
    try {
      if (!P) throw Error('engine.js が見つかりません。');
      if (!art) throw Error('筆跡JSONを開いてください。');
      load(art, original, index, selectedMark, chapters);
      return true;
    } catch (e) { status.textContent = e.message; return false; }
  }

  toggle.onclick = () => playing ? pause() : play();
  $('reset').onclick = () => jump(0);
  $('finish').onclick = () => jump(page.strokes.length);
  $('prev').onclick = () => jump(cursor.count - (cursor.fraction ? 0 : 1));
  $('next').onclick = () => jump(cursor.count + 1);
  $("chapter").onchange = e => {
    if (e.target.value !== "") jump(Number(e.target.value));
    e.target.value = "";
  };
  seek.oninput = () => jump(Number(seek.value));
  seek.onpointerdown = () => pause();
  function beginSelection() {
    activeRequest?.abort();
    activeRequest = undefined;
    return ++importSequence;
  }
  function restoreSelection(index) {
    updateOptions(page ? workIndex : index);
    importedOption.hidden = !page || workIndex >= 0;
    works.value = page && workIndex < 0 ? 'import' : String(page ? workIndex : index);
  }
  async function openBuiltin(index) {
    const entry = entries[index];
    if (!entry) return;
    const sequence = beginSelection();
    if (index === workIndex) {
      restoreSelection(index);
      status.textContent = '';
      return;
    }
    pause();
    updateOptions(index);
    works.value = String(index);
    status.textContent = '「' + entry.title + '」を読み込み中…';
    const request = new AbortController();
    activeRequest = request;
    try {
      if (!loader) throw new Error('描画データの読み込み機能が見つかりません。');
      const {page: original, chapters} = await loader.open(entry, request.signal);
      if (sequence !== importSequence) return; // Future selection or local import owns the canvas.
      const draft = drafts.get(index);
      const current = draft && JSON.stringify(draft.base) === JSON.stringify(original) ? draft.page : original;
      editor.open = false;
      if (!tryLoad(current, original, index, 1, chapters)) throw Error(status.textContent);
      if (draft && current === original) {
        drafts.delete(index);
        status.textContent = '正本が更新されていたため、新しい筆跡を表示しました。';
      } else if (draft) {
        status.textContent = 'このセッションの色編集を表示中。残すには「筆跡を保存」。';
      }
    } catch(e) {
      if (sequence !== importSequence || request.signal.aborted) return;
      restoreSelection(index);
      status.textContent = '「' + entry.title + '」を開けません。' + (e?.message || '作品の筆跡を確認してください。');
    } finally {
      if (activeRequest === request) activeRequest = undefined;
    }
  }
  $('original').onclick = () => {
    if (page === source) return openBuiltin(defaultIndex);
    if (workIndex >= 0) drafts.delete(workIndex);
    tryLoad(source, source, workIndex, Math.max(1, indexOfMark() + 1));
    status.textContent = '色編集を戻しました。';
  };
  mark.oninput = updateEditor;
  function updatePaperLabel() {
    paper.setAttribute('aria-label', page.title + (editor.open ? '。線を押すと、その筆を色編集用に選択。' : '。線を選ぶとその筆から再生。左右の矢印で一筆ずつ移動。'));
  }
  editor.ontoggle = () => {
    if (!page) return;
    updatePaperLabel();
    if (editor.open) jump(page.strokes.length);
    updateEditor();
  };
  function recolor(reset) {
    const i = indexOfMark();
    if (i < 0) return;
    const current = page.strokes[i], hex = color.value.toLowerCase();
    if (!reset && hex === (current.color ?? page.ink).toLowerCase()) return;
    const chosen = { ...current };
    if (reset) delete chosen.color;
    else chosen.color = hex;
    const strokes = page.strokes.map((s,j) => j === i ? chosen : s);
    // Returning all overrides to their original values also restores the old format if applicable.
    const originalColors = strokes.every((s,j) => s.color === source.strokes[j].color);
    const version = page.version === P.BRUSH_VERSION ? P.BRUSH_VERSION : P.COLOR_VERSION;
    const next = originalColors ? source : { ...page, version, strokes };
    if (!tryLoad(next, source, workIndex, i + 1)) return;
    if (workIndex >= 0) {
      if (page === source) drafts.delete(workIndex);
      else drafts.set(workIndex, {page,base:source});
    }
    status.textContent = (i + 1) + '筆目の色を変更。残すには「筆跡を保存」。';
  }
  $('apply').onclick = () => recolor(false);
  $('defaultInk').onclick = () => recolor(true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  document.addEventListener('keydown', e => {
    if (!page || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey ||
        e.target.matches('input, select, textarea, [contenteditable]')) return;
    if (e.key === ' ' && e.target.closest('button')) return;
    const buttons = { ' ': 'toggle', ArrowLeft:'prev', ArrowRight:'next', Home:'reset', End:'finish' };
    if (!Object.hasOwn(buttons, e.key)) return;
    e.preventDefault();
    if (e.key !== ' ' || !e.repeat) $(buttons[e.key]).click();
  });

  // Touch the line itself to replay from its beginning. Blank paper is inert.
  function hit(event) {
    if (!page || !drawn) return null;
    const rect = paper.getBoundingClientRect();
    const u = page.width / rect.width;
    const x = (event.clientX - rect.left) * u;
    const y = (event.clientY - rect.top) * page.height / rect.height;
    return P.nearest(page, x, y, u * (event.pointerType === 'touch' ? 10 : 5), drawn);
  }
  paper.addEventListener('pointermove', e => {
    if (playing || e.pointerType !== 'mouse') return;
    const found = hit(e);
    if (!found) return clearLocator();
    paper.style.cursor = 'crosshair';
    locator.hidden = false;
    locator.textContent = (found.index + 1) + '筆目' + (editor.open ? '・選択' : '');
    locator.style.left = Math.min(92, Math.max(8, 100 * found.x / page.width)) + '%';
    locator.style.top = Math.max(8, 100 * found.y / page.height) + '%';
  });
  paper.addEventListener('pointerleave', clearLocator);
  paper.addEventListener('click', e => {
    const found = hit(e);
    if (!found) return;
    if (editor.open) {
      mark.value = found.index + 1;
      jump(page.strokes.length);
      updateEditor();
    } else {
      jump(found.index);
      play();
    }
  });

  function download(blob, name) {
    if (!blob) { status.textContent = '保存に失敗しました。'; return; }
    const link = document.createElement('a');
    link.download = name.replace(/[\\/:?*"<>|]/g, '_');
    link.href = URL.createObjectURL(blob);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
  $('save').onclick = () => {
    const final = document.createElement('canvas');
    const sheet = page;
    P.render(prepare(final, sheet), sheet);
    final.toBlob(blob => download(blob, sheet.title + '.png'), 'image/png');
  };
  $('json').onclick = () => {
    download(new Blob([P.serialize(page)], { type: 'application/json' }), page.title + '.json');
  };
  $('open').onclick = () => { pause(); $('file').click(); };
  $('file').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    const sequence = beginSelection();
    restoreSelection(defaultIndex);
    // Even a fully populated, pretty-printed export with long decimal coordinates fits.
    if (file.size > 16 * 1024 * 1024) { status.textContent = '16MB以下のJSONを開いてください。'; return; }
    try {
      const art = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
      if (sequence !== importSequence) return;
      if (tryLoad(art)) editor.open = false;
    } catch {
      if (sequence === importSequence) status.textContent = '筆跡JSONを読み込めませんでした。';
    }
  };
  const options = entries.map((entry, i) => new Option(entry.title + (entry.available ? '' : '（読込不可）'), String(i)));
  const importedOption = new Option('読み込んだ筆跡', 'import');
  importedOption.id = 'importChoice';
  importedOption.disabled = importedOption.hidden = true;
  function updateOptions(index) {
    works.replaceChildren(...options.filter((_, i) => entries[i].listed || i === index), importedOption);
  }
  function updateMedia(index) {
    const media = $('artMedia');
    media.replaceChildren();
    const entry = entries[index];
    const filenames = entry ? [entry.cover, ...entry.media].filter(Boolean) : [];
    media.hidden = filenames.length === 0;
    filenames.forEach((filename, i) => {
      if (i) media.append(' · ');
      const link = document.createElement('a');
      link.href = loader.fileUrl(entry.id, filename);
      link.textContent = filename === entry.cover ? '完成画像' : filename.split('/').at(-1);
      media.append(link);
    });
  }
  works.onchange = () => { if (works.value !== 'import') openBuiltin(Number(works.value)); };
  $('collection').hidden = entries.filter(e => e.listed).length < 2;
  function requestedIndex() {
    const id = location.hash.slice(1);
    const index = entries.findIndex(entry => entry.id === id);
    return index < 0 ? defaultIndex : index;
  }
  window.addEventListener('hashchange', () => openBuiltin(requestedIndex()));
  void openBuiltin(requestedIndex());
})();
