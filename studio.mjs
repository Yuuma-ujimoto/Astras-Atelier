import { cpSync, mkdirSync, readdirSync, existsSync, readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const [, , command, id] = process.argv
const valid = name => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)
const list = () => (existsSync('works') ? readdirSync('works', {withFileTypes:true}) : [])
  .filter(entry => entry.isDirectory() && valid(entry.name))
  .map(entry => entry.name).sort()

if (!valid(id ?? '') || !['new','dev'].includes(command)) {
  console.error('npm run new -- <id>  /  npm run dev -- <id>\n作品一覧', list())
  process.exit(1)
}
const manifest = 'artworks/catalog.json'
const isDrawing = existsSync(manifest) && JSON.parse(readFileSync(manifest, 'utf8')).works.some(work => work.id === id)
const dir = 'works/' + id
if (command === 'new') {
  if (existsSync(dir) || existsSync('artworks/'+id) || id === 'atelier') {
    console.error('同名の作品があります。変更しませんでした。')
    process.exit(1)
  }
  mkdirSync(dir, {recursive:true})
  cpSync('template', dir, {recursive:true, force:false, errorOnExist:true})
  console.log(dir + '/BRIEF.md を編集し、npm run dev -- ' + id)
} else {
  if (id === 'atelier' || isDrawing) {
    const server = spawn(process.execPath, ['atelier/tools/serve.cjs',...(isDrawing ? [id] : [])], {stdio:'inherit'})
    server.on('error', err => { console.error(err.message); process.exitCode = 1 })
    server.on('exit', code => { process.exitCode = code ?? 0 })
  } else {
    if (!list().includes(id) || !existsSync(dir + '/site/index.html')) {
      console.error('作品が見つかりません。', list())
      process.exit(1)
    }
    const port = process.env.PORT || '4310'
    console.log('http://127.0.0.1:' + port + '/   ' + id)
    const server = spawn('python3', ['-m','http.server',port,'--bind','127.0.0.1'],
      {cwd:dir + '/site', stdio:'inherit'})
    server.on('error', err => { console.error(err.message); process.exitCode = 1 })
    server.on('exit', code => { process.exitCode = code ?? 0 })
  }
}
