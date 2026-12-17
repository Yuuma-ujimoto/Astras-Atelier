'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const P = require('../engine.js');

const sheet = () => P.pen({ title: '二筆' })
  .down(10, 10, 2).move(310, 10).move(310, 410).up()
  .line([[80, 420], [80, 0]], 0.8, 0.7)
  .snapshot();

test('a checkpoint survives a later edit, undo or resumed session', () => {
  const original = sheet();
  const p = P.pen(original);
  assert.equal(p.count, 2);
  const before = p.snapshot();
  original.strokes[0].points[0][0] = -99;
  p.undo().down(30, 20).move(30, 40).up();
  assert.deepEqual(before, sheet());
  assert.equal(p.snapshot().strokes[0].points[0][0], 10);
  assert.deepEqual(p.snapshot().strokes[1], {width:1, points:[[30,20], [30,40]]});
  before.strokes[0].width = 33;
  assert.equal(p.snapshot().strokes[0].width, 2);
});

test('no pen lifting by accident, no ambiguous unfinished snapshots', () => {
  const p = P.pen({ title:'試し書き' });
  assert.throws(() => p.move(1,2));
  assert.throws(() => p.snapshot());
  p.down(1,2);
  assert.throws(() => p.down(2,3));
  assert.throws(() => p.up());
  assert.throws(() => p.line([[3,4],[4,5]]));
  assert.throws(() => p.snapshot());
  p.move(3,4).undo();
  assert.equal(p.count, 0);
});

test('invalid shapes, out-of-paper points, paint and hidden content are rejected', () => {
  for (const change of [
    d => d.title = '',
    d => d.width = 4097,
    d => d.height = 1.5,
    d => d.ink = '#ff0000',
    d => d.strokes = [],
    d => d.strokes = Array(10001).fill(d.strokes[0]),
    d => d.strokes[1].opacity = null,
    d => d.strokes[1].opacity = 1.1,
    d => d.strokes[1].width = 0,
    d => d.strokes[1].width = Infinity,
    d => d.strokes[0].points = [[10,10]],
    d => d.strokes[0].points[0] = [NaN, 4],
    d => d.strokes[0].points[1] = [1000,721],
    d => d.strokes[0].points[1] = [-0.001,0],
    d => d.strokes[0].points[1] = [1,'0'],
    d => d.strokes[0].points = Array(100001).fill([1,1]),
    d => d.strokes[0].fill = 'black',
    d => d.bitmap = 'a.png',
  ]) {
    const d = sheet();
    change(d);
    assert.throws(() => P.validate(d), TypeError);
  }
});

test('SVG checkpoints draw exactly the requested paths and one blank sheet', () => {
  const d = sheet();
  d.title = '</title><script>bad() & </script>';
  const svg = P.svg(d, 1);
  assert.equal((svg.match(/<polyline/g) || []).length, 1);
  assert.equal((svg.match(/<rect/g) || []).length, 1);
  assert.equal((svg.match(/<image|<script/g) || []).length, 0);
  assert.match(svg, /fill="none"/);
  assert.match(svg, /10,10 310,10 310,410/);
  assert.doesNotMatch(svg, /80,420/);
  assert.doesNotMatch(P.svg(d,0), /polyline/);
  assert.throws(() => P.svg(d,3));
  assert.throws(() => P.svg(d,0.1));
  const js = P.script(d);
  assert.doesNotMatch(js, /<script|<\/script/);
  assert.deepEqual(JSON.parse(js.slice('window.PEN_ARTWORK='.length,-2)),d);
});

test('interpolation uses distance; the next stroke does not connect across a lift', () => {
  const d = sheet(), t = P.timing(d);
  assert.equal(P.length(d.strokes[0]),700);
  assert.deepEqual(t.cursor(t.marks[0].end/2),{count:0,fraction:0.5});
  assert.deepEqual(t.cursor(t.marks[0].end),{count:1,fraction:0});
  assert.ok(t.at(1)>t.marks[0].end);
  assert.deepEqual(t.cursor(t.at(1)),{count:1,fraction:0});
  assert.deepEqual(t.cursor(t.duration+1000),{count:2,fraction:0});
  assert.equal(t.at(2),t.duration);
  assert.throws(() => t.at(3));
  const calls = [];
  const ctx = Object.fromEntries(['beginPath','moveTo','lineTo','stroke','save','restore','fillRect']
    .map(method => [method,(...args) => calls.push([method,...args])]));
  const tip = P.stroke(ctx,d.ink,d.strokes[0],350);
  assert.deepEqual(tip,[310,60]);
  assert.deepEqual(calls,[['beginPath'],['moveTo',10,10],['lineTo',310,10],['lineTo',310,60],['stroke']]);
  calls.length = 0;
  P.render(ctx,d);
  assert.deepEqual(calls.filter(c => c[0] === 'moveTo'),[['moveTo',10,10],['moveTo',80,420]]);
  assert.deepEqual(calls.filter(c => c[0] === 'fillRect'),[['fillRect',0,0,1000,720]]);
  assert.equal(ctx.globalAlpha,1);
});

test('hit testing prefers the topmost visible line and ignores empty space', () => {
  const d = sheet();
  assert.equal(P.nearest(d,80,10,0).index,1);
  assert.equal(P.nearest(d,80,10,0,1).index,0);
  assert.equal(P.nearest(d,80,10,0,0),null);
  assert.deepEqual(P.nearest(d,25,12,2),{index:0,x:25,y:10});
  assert.equal(P.nearest(d,250,300,5),null);
});

test('10000 strokes stay seekable at every exact pen lift', () => {
  const p = P.pen({title:'上限の試験'});
  for (let i=0; i<10000; i++) p.down(i%1000,0).move(i%1000,720).up();
  assert.throws(() => p.down(10,20));
  const t = P.timing(p.snapshot());
  for (let i=0; i<=10000; i++) assert.deepEqual(t.cursor(t.at(i)),{count:i,fraction:0});
});

test('CLI validates before writing any output and preserves an existing file on failure', t => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pen-check-'));
  const input=path.join(dir,'drawing.json'), output=path.join(dir,'drawing.js');
  t.after(() => {
    for (const file of [input,output]) if (fs.existsSync(file)) fs.unlinkSync(file);
    fs.rmdirSync(dir);
  });
  fs.writeFileSync(input,JSON.stringify(sheet()));
  const run=(cmd,...args) => execFileSync(process.execPath,[path.join(__dirname,'pen.cjs'),cmd,input,...args],
    {encoding:'utf8',stdio:['ignore','pipe','pipe']});
  assert.match(run('check'),/2筆/);
  assert.equal(run('svg','--first','1'),P.svg(sheet(),1));
  run('js','--out',output);
  assert.equal(fs.readFileSync(output,'utf8'),P.script(sheet()));
  assert.throws(() => run('svg','--first','3'));
  fs.writeFileSync(input,'{}');
  assert.throws(() => run('js','--out',output));
  assert.equal(fs.readFileSync(output,'utf8'),P.script(sheet()));
});

const colorSheet = () => P.pen({ version: 2, title: '三色の試し書き', paper: '#091929', ink: '#d7F2C5' })
  .color('#C88B53').down(10, 10, 2, 0.7).move(20, 30).up()
  .line([[25, 10], [30, 45]], 1.2, 1, '#B99ADD')
  .color(null).line([[20, 10], [20, 50]])
  .snapshot();

test('legacy original and v2 color retain fields, alpha and order on both file and pen round-trips', () => {
  const original = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'artworks', 'ameagari-atelier', 'strokes.json'), 'utf8'));
  assert.equal(Object.hasOwn(original, 'version'), false);
  assert.equal(original.strokes.length, 200);
  const context = {window:{}};
  require('node:vm').runInNewContext(P.script(original), context);
  assert.equal(JSON.stringify(context.window.PEN_ARTWORK), JSON.stringify(original));
  for (const page of [original, colorSheet()]) {
    assert.equal(P.validate(page), page);
    const document = P.serialize(page);
    assert.match(document, /\n  "title":/);
    assert.deepEqual(JSON.parse(document), page);
    assert.deepEqual(P.pen(JSON.parse(document)).snapshot(), page);
    assert.equal(P.serialize(JSON.parse(document)), document);
  }
  assert.deepEqual(colorSheet().strokes.map(s => s.color), ['#C88B53', '#B99ADD', undefined]);
});

test('brush color is captured at pen-down and an invalid or cancelled stroke never changes the document', () => {
  const p = P.pen(sheet());
  p.color('#DA7731');
  assert.deepEqual(p.snapshot(), sheet());
  p.down(10, 10).move(20, 20);
  assert.throws(() => p.color('#4325ba'), TypeError);
  p.undo();
  assert.deepEqual(p.snapshot(), sheet());
  p.line([[10, 10], [20, 20]], 2, 1, null);
  assert.equal(Object.hasOwn(p.snapshot(), 'version'), false);
  assert.throws(() => p.line([[-10, 10], [20, 20]]), TypeError);
  assert.equal(Object.hasOwn(p.snapshot(), 'version'), false);
  p.down(20, 20, 2, 0.3).move(22, 30).up();
  const page = p.snapshot();
  assert.equal(page.version, 2);
  assert.equal(page.strokes[3].color, '#DA7731');
  assert.equal(page.strokes[3].opacity, 0.3);
  assert.deepEqual(page.strokes.slice(0, 2), sheet().strokes);
});

test('reject ambiguous color values, unsupported versions and paint in legacy as well as v2', () => {
  const badValues = ['#ABC', '#112233ff', 'rebeccapurple', 'var(--color)', 'url(#grad)', '#112233\n',
    ' #112233', 'c82144', '#aazz00', '＃112233', '" onload="', '#112233;', null, 123, ['#112233']];
  for (const color of badValues) {
    for (const set of [
      p => p.paper = color,
      p => p.ink = color,
      p => p.strokes[0].color = color,
    ]) {
      const page = colorSheet();
      set(page);
      assert.throws(() => P.serialize(page), /#RRGGBB/);
    }
  }
  for (const version of [0, 4, '2', null, undefined]) {
    assert.throws(() => P.validate({ ...colorSheet(), version }), /未対応の版/);
  }
  assert.throws(() => P.validate({ ...colorSheet(), fills: [] }), TypeError);
  assert.throws(() => P.validate({ ...colorSheet(), strokes: [{ ...colorSheet().strokes[0], fill: '#ffffff' }] }), TypeError);
  const legacy = sheet();
  legacy.strokes[0].color = '#30A0F5';
  assert.throws(() => P.validate(legacy), /未対応の項目/);
});

test('every canvas path, partial path, SVG and browser script use the same color and retain alpha', () => {
  const d = colorSheet(), captures = [], paper = [];
  const ctx = {
    beginPath() {}, moveTo() {}, lineTo() {}, save() {}, restore() {},
    stroke() { captures.push([this.strokeStyle, this.globalAlpha]); },
    fillRect() { paper.push(this.fillStyle); }
  };
  P.render(ctx, d);
  P.stroke(ctx, d.ink, d.strokes[0], 4);
  assert.deepEqual(paper, [d.paper]);
  assert.deepEqual(captures, [['#C88B53', 0.7], ['#B99ADD', 1], ['#d7F2C5', 1], ['#C88B53', 0.7]]);
  assert.equal(ctx.globalAlpha, 1);
  const svg = P.svg(d);
  assert.match(svg, /<rect[^>]+fill="#091929"/);
  assert.match(svg, /<g stroke="#d7F2C5" fill="none"/);
  assert.match(svg, /<polyline stroke="#C88B53" stroke-width="2" stroke-opacity="0\.7"/);
  assert.match(svg, /<polyline stroke="#B99ADD"/);
  assert.match(svg, /<polyline stroke-width="1" stroke-opacity="1"/);
  assert.doesNotMatch(P.svg(d, 1), /#B99ADD/);
  const script = P.script(d);
  assert.deepEqual(JSON.parse(script.slice('window.PEN_ARTWORK='.length, -2)), d);
});

test('CLI color JSON rejects lossy or in-place output and preserves legacy on format-only export', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pen-color-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const original = path.join(dir, 'original.json'), output = path.join(dir, 'saved.json');
  const run = (cmd, ...args) => execFileSync(process.execPath, [path.join(__dirname, 'pen.cjs'), cmd, original, ...args],
    {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
  for (const page of [colorSheet(), sheet()]) {
    const initial = JSON.stringify(page);
    fs.writeFileSync(original, initial);
    assert.throws(() => run('json', '--out', original));
    const originalAlias = path.join(dir, 'alias.json');
    fs.symlinkSync(original, originalAlias);
    assert.throws(() => run('json', '--out', originalAlias));
    assert.ok(fs.lstatSync(originalAlias).isSymbolicLink());
    fs.unlinkSync(originalAlias);
    assert.throws(() => run('json', '--first', '1'));
    assert.throws(() => run('json', '--out', path.join(dir, 'wrong.txt')));
    run('json', '--out', output);
    assert.equal(fs.readFileSync(original, 'utf8'), initial);
    assert.equal(fs.readFileSync(output, 'utf8'), P.serialize(page));
    assert.equal(run('svg'), P.svg(page));
  }
  const bad = colorSheet();
  bad.strokes[0].color = 'url(test)';
  fs.writeFileSync(original, JSON.stringify(bad));
  assert.throws(() => run('json', '--out', output));
  assert.equal(fs.readFileSync(output, 'utf8'), P.serialize(sheet()));
});

const softSheet = () => P.pen({ version:3, title:'やわらかい筆', paper:'#13273e', ink:'#ecd4ab', width:120, height:60 })
  .line([[7,8], [102,8]], 1.7)
  .line([[12,35], [38,35], [105,35]], 20, .8, '#f1d0a2',
    { brush:'soft', feather:.87, pressure:[0, .4, 1] })
  .snapshot();

test('v3 adds an explicit soft brush and never changes ordinary hard properties', () => {
  const old = sheet(), v1 = { ...old, version:1 };
  assert.deepEqual(P.pen(v1).snapshot(), v1);
  assert.equal(P.svg(old), P.svg(v1));
  const v2 = colorSheet(), v3 = { ...v2, version:3 };
  assert.equal(P.svg(v3), P.svg(v2));
  assert.deepEqual(P.pen(v3).snapshot(), v3);
  const art = softSheet(), serialized = P.serialize(art), resumed = P.pen(JSON.parse(serialized));
  assert.deepEqual(resumed.snapshot(), art);
  assert.equal(P.serialize(resumed.snapshot()), serialized);
  const direct = P.pen({version:3,title:'複製'}), pressure = [.3, .9];
  direct.line([[1,1],[18,9]],14,.5,null,{brush:'soft',feather:.72,pressure});
  pressure[0] = -1;
  assert.equal(direct.snapshot().strokes[0].pressure[0], .3);
  resumed.undo().down(30,30,3,.9,'#405060').move(40,40).up();
  assert.equal(resumed.snapshot().version,3);
  assert.equal(resumed.snapshot().strokes[1].brush,undefined);
  assert.equal(P.pen({version:3,title:'単独'})
    .line([[4,4],[20,20]],4,1,'#456789',{brush:'soft',feather:.62}).snapshot().strokes[0].pressure, undefined);
});

test('soft stroke validation rejects unknown styles, ambiguous fields and unsafe sizes', () => {
  for (const change of [
    a => a.version = 2,
    a => a.strokes[1].brush = 'hard',
    a => delete a.strokes[1].brush,
    a => delete a.strokes[1].feather,
    a => a.strokes[1].feather = 0,
    a => a.strokes[1].feather = 1.01,
    a => a.strokes[1].feather = '0.6',
    a => a.strokes[1].pressure = [0, 1],
    a => a.strokes[1].pressure = [0, Infinity, 1],
    a => a.strokes[1].pressure = [0, 1.01, 1],
    a => a.strokes[1].pressure = [0, -.01, 1],
    a => a.strokes[1].pressure = [0, , 1],
    a => a.strokes[1].pressure = [0, null, 1],
    a => a.strokes[1].pressure = {0:0, 1:.5, 2:1, length:3},
    a => a.strokes[1].width = 65,
    a => a.strokes[1].layer = 'wash',
    a => {
      a.strokes[1].points = Array.from({length:513}, () => [10, 20]);
      delete a.strokes[1].pressure;
    },
    a => {
      a.width = a.height = 4096; a.strokes[1].width = 64;
      a.strokes[1].points = Array.from({length:100}, (_,i) => i%2 ? [0, 0] : [4096, 4096]);
      delete a.strokes[1].pressure;
    }
  ]) {
    const art = softSheet();change(art);
    assert.throws(() => P.validate(art), TypeError);
  }
  const p = P.pen({version:2,title:'明示版'});
  assert.throws(() => p.line([[1,1], [2,2]],1,1,null,{brush:'soft',feather:.89}), TypeError);
  assert.equal(p.count,0);
  const art = { ...softSheet(), width:10, height:10 };
  art.strokes = Array.from({length:385}, () => ({brush:'soft',width:2,feather:.85,points:[[1,1],[3,3]]}));
  assert.throws(() => P.validate(art), /384筆/);
});

test('soft SVG export refuses honestly; a selected hard prefix still exports', t => {
  const art = softSheet(), dir=fs.mkdtempSync(path.join(os.tmpdir(),'soft-svg-')), input=path.join(dir,'input.json'), file=path.join(dir,'protected.svg');
  t.after(() => fs.rmSync(dir,{force:true,recursive:true}));
  assert.match(P.svg(art,1), /<polyline/);
  assert.throws(() => P.svg(art), /PNGを保存/);
  fs.writeFileSync(input,P.serialize(art));fs.writeFileSync(file,'original');
  const args=[path.join(__dirname,'pen.cjs'),'svg',input,'--out',file];
  assert.throws(() => execFileSync(process.execPath,args,{stdio:['ignore','pipe','pipe']}), /PNGを保存/);
  assert.equal(fs.readFileSync(file,'utf8'),'original');
});

test('soft mask feathers, varies opacity by length, and deposits once at joins and rewinds', () => {
  let img, destination;
  const scratchContext = {
    createImageData(w,h) { return { width:w,height:h,data:new Uint8ClampedArray(w*h*4) }; },
    putImageData(v) { img=v; }
  };
  const scratch = { width:0, height:0, getContext:()=>scratchContext };
  const ctx = {
    canvas:{ownerDocument:{createElement:()=>scratch}},
    save(){},restore(){},drawImage(canvas,x,y){destination=[x,y];},
    getTransform:()=>({a:1,b:0,c:0,d:1})
  };
  const paint=(mark,travel)=>{
    const tip=P.stroke(ctx,'#102030',mark,travel);
    return { img,destination,tip };
  };
  const at=(mark,x,y)=>{
    const [ox,oy]=mark.destination,i=4*((y-oy)*mark.img.width+x-ox);
    return x-ox<0||x-ox>=mark.img.width||y-oy<0||y-oy>=mark.img.height ? 0 : mark.img.data[i+3];
  };
  const art=softSheet(), soft=art.strokes[1], full=paint(soft);
  assert(at(full,80,35)>at(full,35,35) && at(full,35,35)>at(full,14,35));
  assert(at(full,75,35)>at(full,75,42) && at(full,75,42)>at(full,75,44));
  assert.equal(at(full,75,48),0);
  const early=paint(soft,29);
  assert.deepEqual(early.tip,[41,35]); assert.equal(at(early,60,35),0);
  const replay=paint(soft);
  assert.deepEqual(replay.img.data,full.img.data);
  const fold = {...soft,opacity:.4,points:[[12,30],[40,30],[12,30]],pressure:[1,1,1]};
  const folded=paint(fold);
  assert.equal(at(folded,25,30),102); // a crossing never deposits twice
  const invisible=paint({...soft,pressure:[0,0,0]});
  assert.equal(at(invisible,35,35),0);
  assert.equal(P.nearest(art,12,35,0,2),null);
});
