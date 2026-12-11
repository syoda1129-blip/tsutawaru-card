# fonts：アプリに入れた UD フォント

iPhone・Android・Mac には、UD フォント（読みやすさを考えて作られたフォント）が入っていません。
そこで、無料の UD フォント「BIZ UDPゴシック」を、アプリに入れています。
Windows では、Windows に入っている「UD デジタル 教科書体」を先に使います（css/style.css）。

## 入っているもの

| ファイル | 中身 |
|---|---|
| biz-udpgothic-400.woff2 | BIZ UDPゴシック（ふつうの太さ）。約31KB |
| biz-udpgothic-700.woff2 | BIZ UDPゴシック（太字）。約31KB |
| OFL.txt | ライセンス（使ってよい条件）の文 |

## どこから取ったか

- フォント：BIZ UDPゴシック（BIZ UDPGothic）バージョン 1.051
- 作った会社：モリサワ（Morisawa Inc.）と Type Network
- 元のファイル：Google Fonts の公式の置き場 https://github.com/googlefonts/morisawa-biz-ud-gothic
  （コミット a58cc68）の `fonts/ttf/BIZUDPGothic-Regular.ttf` と `fonts/ttf/BIZUDPGothic-Bold.ttf`
- OFL.txt は、同じ置き場の OFL.txt を、そのまま入れました。
  1行目の URL が「mincho」になっているのも、元のファイルのままです。

## 使ってよい条件（ライセンス）

SIL Open Font License 1.1（OFL）です。

- 無料で使えます。アプリに入れて配ってもよいです。字を減らして使ってもよいです。
- 守ること
  - OFL.txt を、フォントといっしょに置いておく
  - フォントだけを売らない
  - 変えたフォントも、OFL のまま配る
- 名前の制限（Reserved Font Name）はありません。字を減らしたフォントも、同じ名前のまま使えます。

## 元のフォントから変えたところ

アプリで使う字だけを残しました（サブセット）。
元のファイルは1つ約4.6MB、残したあとは1つ約31KB です。

残した字（Unicode の番号）：

| 番号 | 字 |
|---|---|
| U+0020-007E | 半角の英数字と記号（スペースもふくむ） |
| U+00A0, U+00D7 | 改行しないスペース、× |
| U+2010-2015, U+2018-201D, U+2025-2026 | ダッシュ、引用符、‥ … |
| U+2190-2193 | 矢印（← ↑ → ↓） |
| U+3000-303F | 全角のスペース、、 。 「 」 など |
| U+3041-3096, U+3099-309F | ひらがな |
| U+30A0-30FF | カタカナ（・ ー もふくむ） |
| U+FF01-FF5E | 全角の英数字と記号（！ ？ （ ） ： など） |

- 漢字は入っていません。アプリは漢字を使わないためです。
- 横書きで使う機能（ccmp、liga）だけを残しました。

## 作り方（字を足すとき）

fonttools（フォントを作り直す Python の道具）で作りました。

```bash
pip install fonttools brotli
```

```bash
pyftsubset BIZUDPGothic-Regular.ttf \
  --unicodes="U+0020-007E,U+00A0,U+00D7,U+2010-2015,U+2018-201D,U+2025-2026,U+2190-2193,U+3000-303F,U+3041-3096,U+3099-30FF,U+FF01-FF5E" \
  --layout-features='ccmp,liga,locl,calt,clig,rlig,kern' \
  --name-IDs='*' --name-languages='*' --name-legacy \
  --flavor=woff2 --output-file=biz-udpgothic-400.woff2
```

太字は、`BIZUDPGothic-Bold.ttf` から `biz-udpgothic-700.woff2` を作ります（ほかは同じ）。

字を足したときは、css/style.css の `@font-face` の `unicode-range` も、同じ番号にそろえます。

公開したサイトでは、フォントがブラウザに30日のこります（_headers）。
作りなおしたフォントは、ファイル名をかえます（例：`biz-udpgothic-400-v2.woff2`）。
css/style.css の `@font-face` の `url(...)` も、新しい名前にします。
同じ名前のままだと、前のフォントを使いつづける人が出るためです。
