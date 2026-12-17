# 潮の天球儀

日蝕の下、二つの崖に街の灯りがともる。運河に浮かぶ小さな舟から見上げると、遠い月を囲む環が、空に係留された方舟の道具に見えてくる。

## 鑑賞

- このフォルダの [site/index.html](site/index.html) を直接開く。アトリエの作品棚 [潮の天球儀](../ameagari-atelier/site/index.html#shio-no-tenkyugi) からも見られる。
- 最初は完成画。**描画の章 → 方舟と係留塔**で、船のない空から描き始められる。全7章。
- 32倍なら全編約34秒、等速は約18分22秒。時間はアトリエが線の長さと筆の移動から計算した再生値。
- [完成 PNG](review/final.png)・[完成 SVG](review/final.svg)・[再生と編集用の JSON](strokes.json)。

5201筆、25色、39672点。紙の下地以外はすべて線。座標・筆順はこの作品用に書いた `draw.cjs` から再現できる。

```sh
node draw.cjs --write
node build.cjs
```
