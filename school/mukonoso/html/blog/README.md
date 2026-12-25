# ブログ記事の足し方（2026-12-26 書き直し）

## 手で作るとき
1. `ARTICLE_TEMPLATE.html` を写して、`YY_MMDD_01.html` の名前にする（例: `27_0110_01.html`）
2. 中身を書きかえる。順番は「題 → 副題 → 日付と分類 → 3行でわかること → 目次 → 本文 → 予約とLINE → 出典 → ほかの記事2本」。使わない所は消す
3. `<head>` に `/ga4-tracking.js`・`description`・`canonical` を入れ、ひな形の `robots` の行を消す（前の記事を手本にする）
4. `js/blog-data.js` の `STATIC_ARTICLES` に1行足す。一覧とトップの「新しいブログ」の両方に出る
5. `sitemap.xml` に足し、`school/mukonoso` で `python build-search-index.py` を動かす

## 管理画面の記事投稿エディタから出すとき
`admin/article-editor.html` で投稿すると、一覧とトップに自動で並ぶ。

## 決まり
- 分類は「お知らせ」「教室の様子」「子育てと学び」の3つ
- 題は短く。長い説明は副題へ
- 「3行でわかること」は、本文に書いてあることだけ
- 一覧に足す前に、`href` のファイルが本当にあることを確かめる
- 記事ごとの `<style>` は書かない。見た目は `css/blog.css` で全記事そろえる
