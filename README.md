# Astra Works

Astra と一緒に作品を企画し、試し、次作に手応えを引き継ぐための作業場。

## 最初の依頼例

> AGENTS.md と TASTE.md を読んで、「名もない橋」を試作して。誰かのためにした小さな行為が、思いがけない場所に届く瞬間を見たい。板を置く場所は自分で選びたい。文字で説明せず、翌朝の人の動きで気づかせて。まず川一本と数人で因果関係を確かめてから、絵と音を磨いて。実際に操作して、面白さが弱かった部分を一度作り直して。

別の環境の Astra に頼む場合は AGENTS.md と TASTE.md、継続時は該当作の BRIEF.md と LOG.md も渡す。

## 手元で始める

Node.js 22 を使用。独立した作品のプレビューには Python 3 を使用。追加パッケージは不要。

### ペンのアトリエ

`npm run atelier` を実行して表示されたURLを開くか、`npm run atelier:build` 後に [atelier/index.html](atelier/index.html) を直接開く。HTTPは `artworks/catalog.json` を直に読み、作品選択時にIDから組み立てたパスで筆跡と任意の章を取得する。Finderだけはブラウザのローカルファイル制約があるため、小さな一覧ミラーと選択時の作品別キャッシュを読む。作品ごとにHTMLは作らない。

- 共通の描画・再生・エディタと開発ツールは `atelier/`。
- 各作品の筆跡JSON、章、完成画、制作資料は `artworks/<id>/`。作品棚の順序・表示名・既定作は `artworks/catalog.json`。
- `npm run atelier:new -- <id>` で新作を用意し、筆跡を保存してから `npm run atelier:add -- <id>` で棚に追加。旧URL・以前の `#作品ID` は既存作のみ互換。作品別の `npm run dev -- <id>` でも共通アトリエで選択済みの状態を開ける。
- 詳しい操作・登録・検証は [アトリエの使い方](atelier/README.md)。

### 独立作品（絵以外）

```sh
npm run new -- nameless-bridge
npm run dev -- nameless-bridge
```

[ローカルプレビュー](http://127.0.0.1:4310/) を開く。保存後はブラウザを再読み込み。停止は Ctrl+C。別作品を同時に見る時は PORT=4311 npm run dev -- 別のID を使う。ID は半角英小文字と数字をハイフンでつなぐ。

- works/作品ID/BRIEF.md に企画と現在地、LOG.md に試行と感想を残す。
- site/ がプレビュー範囲。中に秘密情報や外部へのシンボリックリンクを置かない。個人用メモは Git 管理外のルート直下 .local/ に置く。
- [重ね刷り](template/site/index.html) は動作確認用の小品。直接開いて試せる。新作には template/ が複製され、元の雛形や既存作品はそのまま残る。
- Web以外の作品でも企画と記録は共用できる。実行方法が異なる時は作品の BRIEF.md に記載する。

## LLMOps 検証基盤

[契約プランの照会・変更・承認](works/llmops-eval/README.md) を合成データとSQLiteで検証する。
`npm run llmops -- challenge` で [悪意・想定外入力の追加試験](works/llmops-eval/reports/challenge.md) を追加のAPI通信なしで再検査できる。[比較画面](works/llmops-eval/site/challenge.html) で24件の分類、操作、対策案、入力境界10件を確認できる。
`npm run llmops -- smoke` で開発用3件、`npm run llmops -- demo` で旧版と修正版を比較できる。
[Luna固定27件の本番適用判断](works/llmops-eval/reports/production-readiness.md) と [固定評価の画面](works/llmops-eval/site/fixed.html) で、実APIの結果と誤分類への耐性を確認できる。
[ローカル評価](works/llmops-eval/reports/evaluation.md)、[GPT-6 Lunaの開発3件](works/llmops-eval/reports/luna.md)、[試行ごとの比較画面](works/llmops-eval/site/index.html) もローカルで開ける。
