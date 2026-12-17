// The drawing language has just one mark: a continuous, round-capped line.
// Works both as a classic script (including file://) and via require() in Node.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PenAtelier = api;
})(globalThis, function () {
  'use strict';
  const PAPER = '#f4efdf', INK = '#211e1a', COLOR_VERSION = 2, BRUSH_VERSION = 3;
  const MAX_MARKS = 10000, MAX_POINTS = 100000;
  const MAX_SOFT_MARKS = 384, MAX_SOFT_POINTS = 12000, MAX_SOFT_POINTS_PER_MARK = 512;
  const MAX_SOFT_WORK = 16000000, MAX_SOFT_WORK_PER_MARK = 2000000, MAX_MASK_PIXELS = 1500000;
  const BRUSH_FIELDS = ['brush', 'feather', 'pressure'];
  const hasColor = version => version === COLOR_VERSION || version === BRUSH_VERSION;

  function check(ok, message) {
    if (!ok) throw new TypeError(message);
  }
  function keys(obj, allowed, label) {
    check(obj && typeof obj === 'object' && !Array.isArray(obj), label + ' の形式が不正です。');
    for (const key of Object.keys(obj)) {
      check(allowed.includes(key), label + ' に未対応の項目があります: ' + key.slice(0, 40));
    }
  }
  function checkColor(color, label) {
    check(typeof color === 'string' && color.length === 7 && /^#[0-9a-f]{6}$/i.test(color),
      label + ' は #RRGGBB 形式で指定してください。');
  }
  function checkPage(page) {
    keys(page, ['version', 'title', 'width', 'height', 'paper', 'ink', 'strokes'], '作品');
    if (Object.hasOwn(page, 'version')) check(page.version === 1 || hasColor(page.version), '未対応の版です。');
    check(typeof page.title === 'string' && page.title.trim() && page.title.length <= 120 &&
      !/[\u0000-\u001f\u007f]/.test(page.title), '題名は改行なしの1〜120文字です。');
    for (const n of [page.width, page.height]) {
      check(Number.isInteger(n) && n >= 1 && n <= 4096, '紙の幅と高さは1〜4096の整数です。');
    }
    if (hasColor(page.version)) {
      checkColor(page.paper, '紙の色');
      checkColor(page.ink, '既定のインク色');
    } else {
      check(page.paper === PAPER && (page.ink === INK || page.ink === '#000000'),
        '旧形式の紙は ' + PAPER + '、インクは ' + INK + ' または #000000 です。');
    }
  }
  function checkPoint(p, page, label) {
    check(Array.isArray(p) && p.length === 2 &&
      Number.isFinite(p[0]) && p[0] >= 0 && p[0] <= page.width &&
      Number.isFinite(p[1]) && p[1] >= 0 && p[1] <= page.height,
      label + ': 座標 [x, y] は紙の内側を指定してください。');
  }
  function checkTip(width, opacity, label) {
    check(Number.isFinite(width) && width > 0 && width <= 64, label + ': 太さは0より大きく64以下です。');
    check(opacity === undefined || (Number.isFinite(opacity) && opacity > 0 && opacity <= 1),
      label + ': 不透明度は0より大きく1以下です。');
  }
  function checkBrush(s, label) {
    if (!BRUSH_FIELDS.some(k => Object.hasOwn(s, k))) return false;
    check(s.brush === 'soft', label + ': brush は soft のみ。硬い筆は省略してください。');
    check(Number.isFinite(s.feather) && s.feather > 0 && s.feather <= 1,
      label + ': feather は0より大きく1以下です。');
    if (Object.hasOwn(s, 'pressure')) {
      check(Array.isArray(s.pressure) && s.pressure.length === s.points.length,
        label + ': pressure は座標と同数の配列です。');
      // An indexed loop also rejects sparse in-memory arrays.
      for (let j = 0; j < s.pressure.length; j++) {
        const q = s.pressure[j];
        check(Number.isFinite(q) && q >= 0 && q <= 1, label + ': pressure は0〜1です。');
      }
    }
    check(s.points.length <= MAX_SOFT_POINTS_PER_MARK,
      label + ': やわらかい筆の座標は一筆' + MAX_SOFT_POINTS_PER_MARK + '点までです。');
    return true;
  }
  function bounds(points) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of points) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return [x0, y0, x1, y1];
  }
  function brushWork(s) {
    const [x0, y0, x1, y1] = bounds(s.points), w = s.width + 2;
    // Bound the cumulative capsule scans and temporary-mask traversal independently of style.
    return Math.ceil(length(s) * w + (s.points.length - 1) * w * w +
      Math.min(MAX_MASK_PIXELS, (x1 - x0 + w) * (y1 - y0 + w)));
  }
  function checkSoftBudget(marks, points, work, one) {
    check(marks <= MAX_SOFT_MARKS, 'やわらかい筆は' + MAX_SOFT_MARKS + '筆までです。');
    check(points <= MAX_SOFT_POINTS, 'やわらかい筆の総座標数は' + MAX_SOFT_POINTS + '点以内です。');
    check(one <= MAX_SOFT_WORK_PER_MARK && work <= MAX_SOFT_WORK,
      'やわらかい筆の描画負荷上限です。範囲、太さまたは筆数を減らしてください。');
  }
  function validate(page) {
    checkPage(page);
    check(Array.isArray(page.strokes) && page.strokes.length >= 1 && page.strokes.length <= MAX_MARKS,
      '筆数は1〜' + MAX_MARKS + 'です。');
    let total = 0, softMarks = 0, softPoints = 0, softWork = 0;
    for (const [i, s] of page.strokes.entries()) {
      const label = (i + 1) + '筆目';
      const allowed = ['width', 'opacity', 'points'];
      if (hasColor(page.version)) allowed.push('color');
      if (page.version === BRUSH_VERSION) allowed.push(...BRUSH_FIELDS);
      keys(s, allowed, label);
      if (Object.hasOwn(s, 'color')) checkColor(s.color, label + 'の色');
      checkTip(s.width, s.opacity, label);
      check(Array.isArray(s.points) && s.points.length >= 2, label + ': 2点以上指定してください。');
      check((total += s.points.length) <= MAX_POINTS, '総座標数は' + MAX_POINTS + '点以内です。');
      const soft = checkBrush(s, label);
      for (const [j, p] of s.points.entries()) checkPoint(p, page, label + '・' + (j + 1) + '点目');
      if (soft) {
        const one = brushWork(s);
        checkSoftBudget(++softMarks, softPoints += s.points.length, softWork += one, one);
      }
    }
    return page;
  }
  function cloneMark(mark) {
    return { ...mark, points: mark.points.map(p => p.slice()),
      ...(mark.pressure === undefined ? {} : { pressure: mark.pressure.slice() }) };
  }
  function serialize(page) {
    return JSON.stringify(validate(page), null, 2) + '\n';
  }

  // An author can stop after any pen-up, inspect a snapshot, and revise a mark.
  function pen({ version, title, width = 1000, height = 720, paper = PAPER, ink = INK, strokes = [] } = {}) {
    const page = { ...(version === undefined ? {} : { version }), title, width, height, paper, ink, strokes: [] };
    checkPage(page);
    let current = null, total = 0, selectedColor = null;
    let softMarks = 0, softPoints = 0, softWork = 0;
    function upOnly() { check(!current, '先に up() でペンを離してください。'); }
    function add(mark) {
      check(page.strokes.length < MAX_MARKS, MAX_MARKS + '筆に達しました。');
      check(total + mark.points.length <= MAX_POINTS, '座標数が多すぎます。');
      if (mark.brush === 'soft') {
        const one = brushWork(mark);
        checkSoftBudget(softMarks + 1, softPoints + mark.points.length, softWork + one, one);
        softMarks++;
        softPoints += mark.points.length;
        softWork += one;
      }
      if (mark.color !== undefined && !hasColor(page.version)) page.version = COLOR_VERSION;
      page.strokes.push(mark);
      total += mark.points.length;
    }
    function strokeStyle(width, opacity, color) {
      checkTip(width, opacity, 'ペン');
      if (color !== null) checkColor(color, 'ペンの色');
      return { width, ...(opacity === 1 ? {} : { opacity }), ...(color === null ? {} : { color }) };
    }
    const api = {
      color(color) {
        upOnly();
        if (color !== null) checkColor(color, 'ペンの色');
        selectedColor = color;
        return api;
      },
      down(x, y, width = 1, opacity = 1, color = selectedColor) {
        upOnly();
        check(page.strokes.length < MAX_MARKS, MAX_MARKS + '筆に達しました。');
        const style = strokeStyle(width, opacity, color);
        checkPoint([x, y], page, '始点');
        current = { ...style, points: [[x, y]] };
        return api;
      },
      move(x, y) {
        check(current, '先に down() でペンを置いてください。');
        checkPoint([x, y], page, '移動先');
        check(total + current.points.length < MAX_POINTS, '座標数が多すぎます。');
        current.points.push([x, y]);
        return api;
      },
      up() {
        check(current && current.points.length >= 2, '少なくとも一度 move() で線を引いてください。');
        add(current);
        current = null;
        return api;
      },
      line(points, width = 1, opacity = 1, color = selectedColor, brush) {
        upOnly();
        if (brush !== undefined) keys(brush, BRUSH_FIELDS, 'ペン設定');
        const mark = { ...strokeStyle(width, opacity, color), points, ...brush };
        const version = color !== null && !hasColor(page.version) ? { version: COLOR_VERSION } : {};
        validate({ ...page, ...version, strokes: [mark] });
        add(cloneMark(mark));
        return api;
      },
      undo() {
        if (current) current = null;
        else if (page.strokes.length) {
          const last = page.strokes.pop();
          total -= last.points.length;
          if (last.brush === 'soft') {
            softMarks--;
            softPoints -= last.points.length;
            softWork -= brushWork(last);
          }
        }
        return api;
      },
      get count() { return page.strokes.length; },
      snapshot() {
        upOnly();
        return JSON.parse(JSON.stringify(validate(page)));
      }
    };
    check(Array.isArray(strokes), 'strokes は配列です。');
    if (strokes.length) {
      validate({ ...page, strokes });
      for (const s of strokes) add(cloneMark(s));
    }
    return api;
  }

  function distance(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  function length(s) {
    let n = 0;
    for (let i = 1; i < s.points.length; i++) n += distance(s.points[i - 1], s.points[i]);
    return n;
  }
  function countFor(page, count) {
    check(Number.isInteger(count) && count >= 0 && count <= page.strokes.length,
      '筆数は0〜' + page.strokes.length + 'の整数です。');
    return count;
  }
  function svg(page, first = page.strokes.length) {
    validate(page);
    countFor(page, first);
    check(!page.strokes.slice(0, first).some(s => s.brush === 'soft'),
      'やわらかい筆を含む区間はSVGに書き出せません。アトリエからPNGを保存してください。');
    const title = page.title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const lines = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + page.width + '" height="' + page.height +
        '" viewBox="0 0 ' + page.width + ' ' + page.height + '">',
      '<title>' + title + '</title>',
      '<rect width="100%" height="100%" fill="' + page.paper + '"/>',
      '<g stroke="' + page.ink + '" fill="none" stroke-linecap="round" stroke-linejoin="round">'
    ];
    for (const s of page.strokes.slice(0, first)) {
      const color = s.color === undefined ? '' : ' stroke="' + s.color + '"';
      lines.push('<polyline' + color + ' stroke-width="' + s.width + '" stroke-opacity="' + (s.opacity ?? 1) +
        '" points="' + s.points.map(p => p.join(',')).join(' ') + '"/>');
    }
    lines.push('</g>', '</svg>', '');
    return lines.join('\n');
  }
  function script(page) {
    const data = JSON.stringify(validate(page)).replace(/[<\u2028\u2029]/g,
      c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
    return 'window.PEN_ARTWORK=' + data + ';\n';
  }

  // Time follows distance along the ink, never the number of control points.
  function timing(page) {
    validate(page);
    let duration = 0;
    const marks = page.strokes.map((s, i) => {
      const size = length(s), speed = page.width * 0.60;
      const start = duration;
      const end = start + Math.max(90, 1000 * size / speed);
      const next = page.strokes[i + 1];
      const lift = next ? Math.min(230, 65 + 260 * distance(s.points.at(-1), next.points[0]) / page.width) : 0;
      duration = end + lift;
      return { start, end, size };
    });
    return {
      duration, marks,
      at(count) {
        countFor(page, count);
        return count === marks.length ? duration : marks[count].start;
      },
      cursor(ms) {
        check(Number.isFinite(ms), '時刻は有限値を指定してください。');
        const i = marks.findIndex(m => m.end > ms);
        if (i === -1) return { count: marks.length, fraction: 0 };
        const m = marks[i];
        return { count: i, fraction: Math.max(0, (ms - m.start) / (m.end - m.start)) };
      }
    };
  }
  const scratchContexts = new WeakMap();
  function scratchFor(ctx) {
    if (!scratchContexts.has(ctx)) {
      const doc = ctx.canvas?.ownerDocument;
      check(doc || typeof OffscreenCanvas === 'function', 'やわらかい筆にはCanvasが必要です。');
      const canvas = doc ? doc.createElement('canvas') : new OffscreenCanvas(1, 1);
      scratchContexts.set(ctx, { canvas, context: canvas.getContext('2d') });
    }
    return scratchContexts.get(ctx);
  }

  function rasterBox(pointsBounds, r, scale) {
    const [x0, y0, x1, y1] = pointsBounds;
    return [Math.floor((x0 - r) * scale) - 1, Math.floor((y0 - r) * scale) - 1,
      Math.ceil((x1 + r) * scale) + 1, Math.ceil((y1 + r) * scale) + 1];
  }

  function softStroke(ctx, ink, mark, travel) {
    const { points, pressure, width, feather } = mark;
    let tip = points[0];
    if (travel <= 0) return tip;
    const m = ctx.getTransform?.();
    let scale = m ? Math.min(2, Math.max(1, Math.hypot(m.a, m.b), Math.hypot(m.c, m.d))) : 1;
    const r = width / 2, whole = bounds(points);
    // Choose resolution from the whole mark, not the visible prefix. A slowly
    // played stroke and one reached through seeking therefore use the same grid.
    for (;;) {
      const [l, t, r0, b] = rasterBox(whole, r, scale);
      const size = (r0 - l) * (b - t);
      if (size <= MAX_MASK_PIXELS) break;
      scale *= .98 * Math.sqrt(MAX_MASK_PIXELS / size);
    }
    const prefix = [tip], ends = [pressure?.[0] ?? 1];
    for (let i = 1; i < points.length; i++) {
      const next = points[i], d = distance(tip, next), q = pressure?.[i] ?? 1;
      if (travel < d) {
        const f = travel / d, previous = ends.at(-1);
        tip = [tip[0] + f * (next[0] - tip[0]), tip[1] + f * (next[1] - tip[1])];
        prefix.push(tip); ends.push(previous + f * (q - previous));
        break;
      }
      tip = next;
      travel -= d;
      prefix.push(tip);
      ends.push(q);
      if (travel === 0) break;
    }
    const [left, top, right, bottom] = rasterBox(bounds(prefix), r, scale);
    const w = right - left, h = bottom - top;
    const scratch = scratchFor(ctx);
    const canvas = scratch.canvas, out = scratch.context;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const im = out.createImageData(w, h), data = im.data;
    const rpx = r * scale;
    const extent = rpx + .34, extent2 = extent * extent;
    const ramp = 1 / (Math.max(rpx * feather, .65) + .34);
    const peak = 255 * (mark.opacity ?? 1) * Math.min(1, rpx * 2);
    const coord = ([x, y]) => [x * scale - left, y * scale - top];
    let [ax, ay] = coord(prefix[0]);
    for (let i = 1; i < prefix.length; i++) {
      const [bx, by] = coord(prefix[i]);
      const qa = ends[i - 1], qb = ends[i];
      const dx = bx - ax, dy = by - ay, d2 = dx * dx + dy * dy;
      if (Math.max(qa, qb) > 0) {
        const from = Math.max(0, Math.floor(Math.min(ay, by) - extent));
        const to = Math.min(h - 1, Math.ceil(Math.max(ay, by) + extent));
        for (let y = from; y <= to; y++) {
          const yc = y + .5 - ay;
          let x0 = ax, x1 = bx;
          if (dy) {
            // Intersect the centreline with the row's radius-sized band so
            // a diagonal does not scan the whole rectangular bounding area.
            const a = (yc - extent) / dy, b = (yc + extent) / dy;
            const ta = Math.max(0, Math.min(a, b)), tb = Math.min(1, Math.max(a, b));
            if (ta > tb) continue;
            x0 = ax + ta * dx; x1 = ax + tb * dx;
          } else if (Math.abs(yc) > extent) continue;
          const start = Math.max(0, Math.floor(Math.min(x0, x1) - extent));
          const end = Math.min(w - 1, Math.ceil(Math.max(x0, x1) + extent));
          let at = 4 * (y * w + start) + 3;
          for (let x = start; x <= end; x++, at += 4) {
            const xc = x + .5 - ax;
            const q = d2 ? Math.max(0, Math.min(1, (xc * dx + yc * dy) / d2)) : 0;
            const rx = xc - q * dx, ry = yc - q * dy, d = rx * rx + ry * ry;
            if (d >= extent2) continue;
            const f = Math.min(1, (extent - Math.sqrt(d)) * ramp);
            const pressureHere = d2 ? qa + (qb - qa) * q : Math.max(qa, qb);
            const alpha = Math.round(peak * pressureHere * f * f * (3 - 2 * f));
            // A single deposited mask: joins and preview frames never stack pigment.
            if (alpha > data[at]) data[at] = alpha;
          }
        }
      }
      ax = bx; ay = by;
    }
    const rgb = Number.parseInt((mark.color ?? ink).slice(1), 16);
    for (let i = 0; i < data.length; i += 4) if (data[i + 3]) {
      data[i] = rgb >>> 16; data[i + 1] = (rgb >>> 8) & 255; data[i + 2] = rgb & 255;
    }
    out.putImageData(im, 0, 0);
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.drawImage(canvas, left / scale, top / scale, w / scale, h / scale);
    ctx.restore();
    ctx.globalAlpha = 1;
    return tip;
  }

  // Canvas coordinates are page units. Only the blank sheet gets a background.
  function stroke(ctx, ink, mark, travel = Infinity) {
    if (mark.brush === 'soft') return softStroke(ctx, ink, mark, travel);
    const points = mark.points;
    let tip = points[0];
    if (travel <= 0) return tip;
    ctx.globalAlpha = mark.opacity ?? 1;
    ctx.strokeStyle = mark.color ?? ink;
    ctx.lineWidth = mark.width;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(...tip);
    for (let i = 1; i < points.length; i++) {
      const p = points[i];
      if (travel !== Infinity) {
        const d = distance(tip, p);
        if (travel < d) {
          const t = travel / d;
          tip = [tip[0] + t * (p[0] - tip[0]), tip[1] + t * (p[1] - tip[1])];
          ctx.lineTo(...tip);
          break;
        }
        travel -= d;
      }
      tip = p;
      ctx.lineTo(...tip);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    return tip;
  }
  function render(ctx, page, first = page.strokes.length) {
    validate(page);
    countFor(page, first);
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = page.paper;
    ctx.fillRect(0, 0, page.width, page.height);
    for (let i = 0; i < first; i++) stroke(ctx, page.ink, page.strokes[i]);
    ctx.restore();
  }

  // Locate real segments rather than the blank space in their bounding boxes.
  function nearest(page, x, y, radius, count = page.strokes.length) {
    countFor(page, count);
    let best = null, limit = radius;
    for (let n = count - 1; n >= 0; n--) {
      const { points, width, pressure } = page.strokes[n];
      for (let j = 1; j < points.length; j++) {
        const [ax, ay] = points[j - 1], [bx, by] = points[j];
        const dx = bx - ax, dy = by - ay;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        if (pressure && pressure[j - 1] * (1 - t) + pressure[j] * t === 0) continue;
        const px = ax + t * dx, py = ay + t * dy;
        const d = Math.max(0, Math.hypot(x - px, y - py) - width / 2);
        if (d < limit || (!best && d === limit)) {
          best = { index: n, x: px, y: py };
          if (!d) return best;
          limit = d;
        }
      }
    }
    return best;
  }
  return Object.freeze({ nearest, PAPER, INK, MAX_MARKS, COLOR_VERSION, BRUSH_VERSION, validate, serialize, pen, length, svg, script, timing, stroke, render });
});
