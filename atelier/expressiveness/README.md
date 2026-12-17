# 画材スタジオ v4

作品棚の「画材スタジオ（v4）」から開く。サーバーなしなら `atelier/studio.html` を直接開ける。既存の v1–3 は従来どおり作品棚で開き、同じ旧エンジンで再生する。本体と26点の筆跡正本は変更していない。v4プロジェクトは当面、旧作品棚ではなく新しいスタジオで読み込む。

## 描く・確かめる

- 画材、径、濃さ、入り・抜きの距離を指定して描く。ペン入力はポインターの筆圧、マウスは設定された筆圧。径と濃さは独立。スタイルの値は筆を置いた時に確定する。
- レイヤーは上へ・下へ、表示、用途、不透明度を編集。「下描き・補助線を隠す」は作品データを消さない。再生していても非表示の筆順は残る。
- 「筆跡の修正」では筆と制御点を選ぶ。X/Y、筆圧、濃さ、色の変更と、指定点から次の点までの部分的な非表示/復帰ができる。筆全体も削除できる。
- 記録したチェックポイントは作品の筆跡・レイヤー・紙を復元する。「チェックポイント込みで保存」で再起動後にも持ち運べる。普通の作品JSONには途中のチェックポイントを入れない。
- 再生とシークは同じ軌跡・色・紙目を使用する。縮小、左右反転、グレーは確認用。工程PNGはシーク位置から保存し、反転・グレーを入れたい時だけ「反転・グレー設定も反映」を選ぶ。

## 画材

| 画材 | 初期の筆先と着色 |
| --- | --- |
| 鉛筆 | 楕円の細い芯。紙の凹凸に応じて明滅し、下地色を隠し切らない。 |
| 墨筆 | 丸先。輪郭を締め、径の筆圧と入り抜きが形で分かる。 |
| ドライブラシ | 平先。凹凸と毛筋に応じて顔料が飛び、下の紙目が透ける。 |
| 水彩筆 | 丸く柔らかい輪郭。中央を薄くし、色が既にある箇所では透過・吸収を近似。 |
| 不透明平筆 | 平先で硬めの縁。既定で下地色の吸収効果を使わず、濃さ1では広い面を覆う。 |

## 低水準の筆API

Node.jsでは `require('./atelier/expressiveness/brush.js')`、ブラウザでは `window.AtelierBrush`。点・曲線・筆・面しか操作しない。既存画像や画素の取り込み、風景を一括生成する機能はない。

```js
const fs = require('node:fs');
const B = require('./atelier/expressiveness/brush.js');
const d = B.create('ひと筆', 640, 420);
d.strokes.push(B.controls(
  'first', 'paint',
  { medium:'ink', color:'#314650', size:22, opacity:.9,
    taperIn:25, taperOut:62, shape:'oval', aspect:.68, follow:true },
  { at:[80,250], p:.16, a:.72 },
).curve([180,280], [224,100], [320,174], { p:1, a:.89 })
 .curve([417,206], [481,134], [542,106], { p:.22, a:.65, color:'#617c79' })
 .result());
B.validate(d);
fs.writeFileSync('gesture-v4.json', JSON.stringify(d, null, 2) + '\n');
```

- レイヤーの配列は奥→手前。描き順は作品共通の `strokes` に保存。制御点の `at` は位置、`in/out` はベジェのハンドル、`p` は径の係数、`a` は不透明度の係数。点ごとに `color` と `angle` も指定でき、省略時は前の点の値を引き継ぐ。紙の座標単位で指定する。
- `controls().line(at,keys)` と `curve(out,in,at,keys)` を混ぜられる。手作業で点列を渡す場合は `sculpt(keys, smoothness)` で接線を推定できる。距離近似で画材を一定間隔に置くため、曲線の密サンプリングを入力する必要はない。
- `p`、`a` の補間は点間で滑らか。入り・抜きは経路距離に対する径の包絡。進行方向の角度を足す `follow`、形状は `round / oval / chisel`、縦横比は `aspect`。 `grain` と紙の `tooth` で乾筆のかすれを調整。 `mix` は下地の色を光学的に取り入れる量で、水分の物理シミュレーションではない。
- `B.raster(doc,{count,fraction,scale,clean,gray,flip})` は決定的なRGBA結果を返す。 `count` は完了筆、`fraction` は次の筆の距離比。 `B.paint(canvas,doc,opts)` は共通のCanvas表示。 `B.timing(doc).cursor(ms)` を使えば再生カーソルを復元できる。同一入力・同一倍率で決定的。倍率変更時はアンチエイリアスと紙目の見え方が変わる。
- `B.replaceKey(doc,strokeId,index,patch)` と `B.cut(doc,strokeId,firstSegment,lastSegment,restore=false)` は元のデータを変えずに新版を返す。切る単位は制御点間。 `B.project(doc)` は名前付きの `checkpoint()`、`restore()`、`save()/load()` を提供する。

現行の作品数・径・画素数上限は `brush.js` の `LIMITS` と入力検証を参照。画材スタジオのブラウザ確認はマウス相当で、実機スタイラスとSafariは今回未確認。描画はCPUベースなので大きな画面や濃い画材は50〜75%のプレビューが軽い。細かい区間の削除は現在制御点単位。ハンドルの精密入力はAPI側。

## 六点で比較する

[画材六景](compare.html) は同じ構図を旧画材と新画材で描画する。正本は `examples/*-v3.json`、`examples/*-v4.json`。実測プレビューは `review/` の `*-pair.png`、v4単体は `*-v4.png`、6点の一覧は `review/contact-sheet.png`。作例はすべて曲線と筆で作り、生成画像・トレース・画素の再構築は使わない。

```sh
npm run atelier:examples
npm run atelier:compare-png   # Mac上のChrome、または CHROME を明示
npm run test:atelier
npm run test:atelier:browser
npm run test:atelier:v4
```

比較は同じ軸線。v3の径・色の制約内で描画しており、旧版の画力を測る素材ではない。[目視の比較・限界](REVIEW.md)。

