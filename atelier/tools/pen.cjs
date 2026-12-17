#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { validate, serialize, svg, script, length } = require('../engine.js');

function main([command, file, ...args]) {
  if (!command || ['-h', '--help', 'help'].includes(command)) {
    console.log('node tools/pen.cjs check INPUT.json\nnode tools/pen.cjs svg INPUT.json [--first N] [--out OUTPUT.svg]\nnode tools/pen.cjs js INPUT.json [--out OUTPUT.js]\nnode tools/pen.cjs json INPUT.json [--out OUTPUT.json]');
    return;
  }
  if (!['check', 'svg', 'js', 'json'].includes(command) || !file) throw Error('使い方: node tools/pen.cjs --help');
  let first, output;
  while (args.length) {
    const flag = args.shift(), value = args.shift();
    if (flag === '--first' && command === 'svg' && first === undefined && /^\d+$/.test(value)) first = Number(value);
    else if (flag === '--out' && command !== 'check' && !output && value) output = value;
    else throw Error('不正な引数: ' + flag + ' ' + (value ?? ''));
  }
  const page = validate(JSON.parse(fs.readFileSync(file, 'utf8')));
  if (command === 'check') {
    console.log(page.title + ': ' + page.width + '×' + page.height + ' / ' + page.strokes.length +
      '筆 / ' + page.strokes.reduce((n, s) => n + s.points.length, 0) + '点 / 全長 ' +
      Math.round(page.strokes.reduce((n, s) => n + length(s), 0)));
    return;
  }
  const data = command === 'svg' ? svg(page, first) : command === 'js' ? script(page) : serialize(page);
  if (!output) return void process.stdout.write(data);
  const sourceStat = fs.statSync(file);
  const outputStat = fs.statSync(output, { throwIfNoEntry: false });
  const sameFile = outputStat && outputStat.dev === sourceStat.dev && outputStat.ino === sourceStat.ino;
  if (path.resolve(output) === path.resolve(file) || sameFile || path.extname(output) !== '.' + command)
    throw Error('出力先には原本と別の .' + command + ' ファイルを指定してください。');
  const tmp = output + '.' + process.pid + '.tmp';
  const fd = fs.openSync(tmp, 'wx');
  try {
    try { fs.writeFileSync(fd, data); } finally { fs.closeSync(fd); }
    fs.renameSync(tmp, output);
  } catch (e) { fs.unlinkSync(tmp); throw e; }
}
try { main(process.argv.slice(2)); } catch (error) {
  console.error('pen: ' + error.message);
  process.exitCode = 1;
}
