# Linkish

つながって聞こえる英語に耳を慣らす、リスニング練習アプリ。

- `app/` … 公開するアプリ本体
- `tools/sentences.txt` … 問題文、日本読み、ネイティブ読み、意味、解説、外れの選択肢
- `tools/more.txt` … 人（you / he / she など）の聞き分け用と、追加の似ている文
- `tools/talks.txt` … 会話と長い文の問題
- `tools/steps.txt` … 塊（ここだけ聞ければOK）と、動詞・助動詞・人で分けた選択肢
- `tools/fix.json` … 発音記号の手直し
- `tools/build.py` … `sentences.txt` から音声と `app/data.js` を作る
- `.github/workflows/pages.yml` … `main` に入れると GitHub Pages に公開する（Settings > Pages の Source は GitHub Actions）

公開するたびに `app/version.js` の番号を上げる。スマホ側に「新しい版があるよ」と出る。

音声: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)（Apache-2.0）で生成。文はすべてオリジナル。
