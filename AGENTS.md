# Astra Works で制作する時に

この場所では、作者が自分でも予想しなかった体験を発見できる作品を試す。本人の依頼を最優先し、以下は指定がない時の進め方とする。

1. README.md と TASTE.md を読む。継続作品なら対象の BRIEF.md と LOG.md の最新記録を先に確認。個人資料は制作の参考に留め、原文や個人情報を配信ファイルやコミットに含めない。
2. 発想を任されたら、鑑賞者の行為が異なる案を3つ考える。各案を一場面で描写し、何を発見できるか、技術上の難所、ありきたりになる危険を比較する。企画のみの依頼ならここまで。制作まで任されたら推す案を選び進める。
3. 筆のアトリエを使う絵は下記「絵とアトリエの境界」に従う。それ以外の独立した作品は npm run new -- <id> で分ける。BRIEF.md に今回の狙いを短く書く。複雑な仕組みほど、まず一操作から結果まで通して試す。雛形の題名・意匠・操作は自由に置き換える。
4. 初見で説明を読まなくても変化に気づけるか実際に操作する。狭い画面、繰り返し、リセット、キーボード操作を確認。動きや音を使う時は停止手段や動きを減らす設定も検討する。
5. LOG.md に結果、残った違和感、次の一手を残す。本人の反応と自分の解釈を分ける。別作品にも適用してよいと本人が示した好みだけ TASTE.md の共通項に移す。

## 絵とアトリエの境界

- アトリエで描く作品は `npm run atelier:new -- <id>` で `artworks/<id>/` に分ける。筆跡の正本は `strokes.json`。章は `chapters.json`、完成PNG・カバー・動画等は `media/`、下描き・実験は `studies/`、チェックポイント・レビューは `review/`。BRIEF/LOGも各作品に置く。既存作品、依頼上の別バージョンは上書きしない。
- 絵を作る・直す依頼では該当する `artworks/<id>/` と、必要な棚登録だけを変更する。版を登録するときは、筆跡確認（`node atelier/tools/pen.cjs check artworks/<id>/strokes.json`）のあと `npm run atelier:add -- <id>`。登録済みの筆跡の変更はHTTP版で再選択すると読める。Finder直開き用には `npm run atelier:build`。棚の表示名や関連ファイルを変える時はカタログを更新し、HTTP版は再読み込みする。
- 棚の唯一の正本は `artworks/catalog.json`。独立したHTML、作品ごとのエンジンの複製、旧 `gallery.js` への追記はしない。HTTPは `catalog.json` をそのまま読み、選択されたIDから `artworks/<id>/strokes.json` と任意の `chapters.json` のパスを決める。筆跡JSONの中身やURLを棚に複製しない。`atelier/offline/_catalog.js` と `atelier/offline/<id>.js` はFinder直開き専用の生成物で、手編集しない。旧 `library.generated.js` は廃止。
- 描画・編集・再生・共通エクスポート・棚生成の改修は、ユーザーがアトリエ改修を頼んだ時に `atelier/` で行う。本体の変更で無関係な作品の筆跡は描き直さない。作品側の制作スクリプトは `../../atelier/engine.js` のように共通エンジンを参照する。旧 `works/<id>/site/index.html` はブックマーク互換用であり、新作時に増やさない。

- v4の筆跡（可変径、画材、レイヤー）を作るときは `atelier/expressiveness/README.md` を参照し、`studio.html` で実描画・確認。旧作のデータをv4に書き換えない。作品棚に入れない画材検証は `atelier/expressiveness/examples/` で管理する。

## 人生哲学の参照

本人が指定した ../my-portfolio/philosophy/ を読み取り専用で参照する。新作の企画時は PUBLIC_PHILOSOPHY.md で公開可能な主題を確認し、必要に応じて SOUL.md の関連節（特に 7、8、16）をローカルで参照する。Hypothesis は検証候補として扱う。非公開資料の転記・自動同期・外部への送信はしない。資料がない環境では TASTE.md から始める。毎回同じ主題を使う必要はない。
