// 動作確認用の小品。作品に合わせて描画と操作を入れ替える。
const paper = document.querySelector('svg')
const [add, reset] = document.querySelectorAll('button')
function printLayer() {
  const n = paper.childElementCount
  const layer = document.createElementNS(paper.namespaceURI, 'g')
  layer.setAttribute('transform', 'rotate(' + (n * 23 - 15) + ' 300 300)')
  layer.setAttribute('stroke', n % 3 === 1 ? '#d24b2a' : '#174857')
  layer.setAttribute('fill', 'none')
  for (let i = 0; i < 52; i++) {
    const ring = document.createElementNS(paper.namespaceURI, 'ellipse')
    ring.setAttribute('cx', 240 + i * 2.4)
    ring.setAttribute('cy', 300)
    ring.setAttribute('rx', 155 - i * 2)
    ring.setAttribute('ry', 222 - i * 2.8)
    layer.append(ring)
  }
  paper.append(layer)
  document.querySelector('output').value = String(n+1).padStart(2,'0') + ' / 12'
  add.disabled = n === 11
}
add.onclick = printLayer
reset.onclick = () => { paper.replaceChildren(); printLayer() }
printLayer()
