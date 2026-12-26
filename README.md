# Loki Herald

AI関連ニュースと情報セキュリティ全般のニュースを、毎日自動で収集して表示するPWA
(スマホのホーム画面に追加してアプリのように使えるWebアプリ)。

名前は「報せを運ぶ者(Herald)」から。世界中のニュースを毎朝届ける役割にちなんでいる。
(旧名 `Loki-Huginn`。同じ作者の別プロジェクト `huginn`(セキュリティ観測+LLM判断CLI)と
紛らわしかったため、2026-09-21にリポジトリごと改名した。)

## できること

- 1日1回(日本時間 朝7時ごろ)、Vercel Cronが以下のフィードを自動で取得する。
  - **モデル・製品リリース**: OpenAI News / Google DeepMind / Hugging Face Blog
  - **開発トレンド**: Simon Willison's Weblog / Hacker News(AI関連の検索結果) / TechCrunch AI
  - **情報セキュリティ**: The Hacker News / BleepingComputer / Dark Reading / SecurityWeek
    (AIに絞らず、フィードの内容をそのまま全部拾う)
- `ChatGPT` / `Claude` / `Gemini` などのキーワードにマッチした記事は、一覧の先頭に
  優先表示される。キーワードは `shared/keywords.ts` で自由に編集できる。
- 記事タイトルはAzure Translatorで日本語に自動翻訳される(未設定の場合は英語のまま表示)。
- 記事の概要があるフィードは、タイトルの下に最大3行で表示する(翻訳はせず原文のまま)。
- 全フィードの取得に失敗した日は保存を行わず、前回収集したニュースを残す。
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
| `npm run icons` | `design/icon-source.png` からfavicon・PWAアイコン各サイズを再生成 |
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

## タイトルの日本語訳(Azure Translator)

タイトルの自動翻訳には[Azure Translator](https://azure.microsoft.com/products/ai-services/ai-translator)の
無料枠(F0: 月200万文字まで無料、毎月リセット)を使う。**APIキーの取得はアカウント作成が
必要なため、自分で行うこと**(AIエージェントには代行させられない)。

1. [Azureポータル](https://portal.azure.com)にMicrosoftアカウントでサインインする
   (アカウントが無ければ作成する)。
2. **この直接リンクから作成画面を開く**:
   https://portal.azure.com/#create/Microsoft.CognitiveServicesTextTranslation

   (Azureは「Microsoft Foundry」という枠組みに再編されていて、通常の検索窓に
   「translator」と入れても目的のリソースが分かりにくい。検索結果に出てくる
   「AI Easy Translator」「Video Subtitle Translator API」等は**サードパーティの
   別商品**なので選ばないこと。上の直接リンクなら公式のTranslator作成フォームに入れる。)
3. 作成画面で以下を設定する。
   - **価格レベル(Pricing tier)は必ず `Free F0` を選ぶ**(デフォルトが有料になっていないか確認)。
   - リージョン(Region)は **`Global`** を選ぶと、後述の `AZURE_TRANSLATOR_REGION` の設定が不要になって楽。
4. 「確認および作成」→「作成」でデプロイする。完了したら「リソースに移動」。
5. 左側メニューの「リソース管理」→「キーとエンドポイント」を開き、`キー1` をコピーする。
6. `.env`(`.env.example` をコピーして作る)に `AZURE_TRANSLATOR_KEY` として貼り付ける。
   リージョンを `Global` 以外にした場合は `AZURE_TRANSLATOR_REGION` にそのリージョン名
   (例: `japaneast`)も設定する。
7. Vercelにデプロイする場合は、同じ2つの値をVercelダッシュボードの環境変数にも設定する。

キー未設定のままでもアプリは正常に動く(タイトルが英語のまま表示されるだけ)ので、
翻訳は後から有効化してもよい。

## ニュースソース・キーワードのカスタマイズ

- フィードの追加・削除: `server/sources.ts`
- 優先表示キーワードの追加・削除: `shared/keywords.ts`

どちらも配列を編集するだけで、収集ロジック・画面表示の両方に反映される。

## 技術構成

React 19 + TypeScript + Vite + vite-plugin-pwa。ニュース収集はVercel Cronから呼ばれる
Vercel Functions(`api/collect-news.ts`)が担当し、`rss-parser` でRSS/Atomフィードを
取得、結果をVercel Blobに保存する。フロントエンドは `api/news.ts` 経由でその結果を
読み込んで表示するだけの薄いクライアント。詳細な設計判断は `CLAUDE.md` を参照。
