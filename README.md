# Loki Huginn

AI関連ニュースと情報セキュリティ全般のニュースを、毎日自動で収集して表示するPWA
(スマホのホーム画面に追加してアプリのように使えるWebアプリ)。

名前は北欧神話のオーディンの使い、フギン(Huginn)から。世界中を飛び回って情報を
持ち帰ってくるカラスにちなんでいる。

## できること

- 1日1回(日本時間 朝7時ごろ)、Vercel Cronが以下のフィードを自動で取得する。
  - **モデル・製品リリース**: OpenAI News / Google DeepMind / Hugging Face Blog
  - **開発トレンド**: Simon Willison's Weblog / Hacker News(AI関連の検索結果) / TechCrunch AI
  - **情報セキュリティ**: The Hacker News / BleepingComputer / Dark Reading / SecurityWeek
    (AIに絞らず、フィードの内容をそのまま全部拾う)
- `ChatGPT` / `Claude` / `Gemini` などのキーワードにマッチした記事は、一覧の先頭に
  優先表示される。キーワードは `shared/keywords.ts` で自由に編集できる。
- オフライン時は前回取得できた分をそのまま表示する(Service Workerでキャッシュ)。

## 動かす(ローカル開発)

```bash
npm install
npm run collect:local   # 実際にRSSを取りに行き .local/news.json を作る(初回のみ推奨)
npm run dev              # http://localhost:5173
```

`npm run dev` 中は本物のVercel Functionsが動かないため、`/api/news` は
`.local/news.json`(`npm run collect:local` が作るファイル)を返す簡易モックで動く。
本番相当の動作(Vercel Blobへの保存を含む)を確認したい場合は、Vercelにプロジェクトを
連携したうえで `vercel dev` を使う。

### コマンド一覧

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバー |
| `npm run collect:local` | ローカルで実際にRSSを取得し `.local/news.json` に保存 |
| `npm run typecheck` | 型チェック |
| `npm run test` | ユニットテスト(Vitest) |
| `npm run build` | 本番ビルド |
| `npm run preview` | ビルド結果を確認 |
| **`npm run verify`** | 上記(型チェック・テスト・ビルド)を一括実行 |

## デプロイ(Vercel)

1. Vercelにこのリポジトリを連携する。
2. **Vercel Blob ストア**を作成し、プロジェクトに接続する
   (`BLOB_READ_WRITE_TOKEN` が環境変数として自動的に発行・注入される)。
3. 環境変数 `CRON_SECRET` に、16文字以上のランダムな文字列を設定する。
   これがないと収集エンドポイント(`/api/collect-news`)を誰でも実行できてしまう。
4. デプロイすると、`vercel.json` の設定に従って毎日1回自動収集が走る。

無料枠(Hobbyプラン)の範囲で運用できる想定:
Cronは1日1回まで無料、Blobストレージは1GBまで無料(2026年8月時点)。

## ニュースソース・キーワードのカスタマイズ

- フィードの追加・削除: `server/sources.ts`
- 優先表示キーワードの追加・削除: `shared/keywords.ts`

どちらも配列を編集するだけで、収集ロジック・画面表示の両方に反映される。

## 技術構成

React 19 + TypeScript + Vite + vite-plugin-pwa。ニュース収集はVercel Cronから呼ばれる
Vercel Functions(`api/collect-news.ts`)が担当し、`rss-parser` でRSS/Atomフィードを
取得、結果をVercel Blobに保存する。フロントエンドは `api/news.ts` 経由でその結果を
読み込んで表示するだけの薄いクライアント。詳細な設計判断は `CLAUDE.md` を参照。
