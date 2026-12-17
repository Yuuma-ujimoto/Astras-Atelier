# ペンのアトリエ

共通アプリはこのディレクトリ、筆跡・制作物の正本は `artworks/`。既定の『雨上がりの路地』も他作品と同じ形式で管理する。

## 開き方

- `npm run atelier` → 端末に表示されたURL（このMacの中だけで起動）。`artworks/catalog.json` をそのまま一覧に使う。選択したIDから `artworks/<id>/strokes.json` と `chapters.json` のパスを決め、その作品だけ読み込む。章の404は「章なし」として扱う。HTTPは起動前に生成不要。カタログの変更はページの再読み込みで反映する。
- サーバーなし：`npm run atelier:build` 後、Finderで [index.html](index.html) を開く。作品を更新したら生成コマンドを再実行して再読み込み。Finderの `file://` からはブラウザがローカルJSONの取得を制限するので、小さな `atelier/offline/_catalog.js` を一覧として読み、選択時だけ `atelier/offline/<id>.js` を読み込む。いずれも自動生成物。`_catalog.js` は台帳のミラーとFinderで読み込み不可のIDだけを持ち、筆跡や作品ごとのURLは入れない。旧 `library.generated.js` は廃止。
- 特定の絵は `atelier/index.html#作品ID`。HTTP版では旧個別ページのURLも転送され、旧アトリエの `#作品ID` も共通入口に移動する。以前作ったZIPを別の場所へ展開した場合の中身は変更していない。

正本がない作品もカタログに載っていれば棚に残る。HTTPでは一覧のために全作品を確認せず、選択時だけ読込エラーを表示する。Finderは最後のビルドで読み込み不可だった作品を一覧にも表示する。他の作品は引き続き開ける。切り替え中に別の作品を選ぶと前の読み込みは中断する。

作品棚を開くと完成画から始まる。Spaceで再生・一時停止、←/→で一筆ずつ、Home/Endで最初・最後。筆の色編集・筆跡JSONの読み込みと書き出し・完成PNGの保存は同じページ。色編集はセッション中のドラフトで、明示的に保存するまでは正本を変えない。

## 描く・登録する

```sh
npm run atelier:new -- example
# artworks/example/strokes.json を制作してから
node atelier/tools/pen.cjs check artworks/example/strokes.json
npm run atelier:add -- example
```

`artworks/<id>/strokes.json` は筆跡の正本。必要に応じて連続した筆番号を持つ `chapters.json`、完成ファイル `media/`、制作時の `studies/`・`review/` を置く。作品別のHTMLやエンジンは作らず、制作スクリプトからは `require('../../atelier/engine.js')` を使用。上書きしたくない版には別のIDを振る。旧レビュー内の個別プレビュー専用スクリプトは制作時の記録で、現行の検証入口ではない。

棚の登録順・既定・表示状態・表示名は `artworks/catalog.json` だけで管理する。新規登録時にだけ筆跡JSONの `title` を棚名に転記する。棚の表示名と作品を開いた時の題名は別で、両方変えたい場合はカタログと作品の `title` を更新する。 `cover`・`media` には、その絵のディレクトリ内の相対パスだけを指定する。棚に出さずにリンクで確認したい場合は `npm run atelier:add -- example --unlisted`。`listed: false` は棚の可視性だけで、アクセス制限ではない。画像や章、登録済みの筆跡を変えたら、HTTP版は再選択または再読み込み。Finder用は `npm run atelier:build`。 `atelier:check` は現在の正本とオフライン生成物の一致を確認し、正本のない作品を明示する。

## 検証

```sh
npm run atelier:build
npm run atelier:check
npm run test:atelier
npm run test:atelier:browser
npm run test:atelier:lazy
```

最後はMacのChromeを一時プロファイルで使用する。必要なら環境変数 `CHROME` に実行ファイルのパスを指定。遅延読み込みのテストは、Finderで作品ごとにだけJSが取得されること、HTTPでカタログと選択作品のJSONだけが取得されること、切替の競合や読み込み失敗からの回復を確認する。基本の検証は新旧のファイル直開き、作品切替、章・筆の再生、前後移動、色編集、JSON・PNG保存、JSONの再読込を含む。

移行時の件数と復元の範囲は [移行記録](MIGRATION.md)。


## 新しい画材と比較

[画材スタジオ v4](studio.html) は従来の作品棚と別の入口。レイヤー・筆圧・画材・工程の記録を扱う。[画材六景](expressiveness/compare.html) で旧版と新版を比較できる。[使い方・筆API・制約](expressiveness/README.md)。
