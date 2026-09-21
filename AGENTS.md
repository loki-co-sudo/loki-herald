# AGENTS.md — Loki Herald

このリポジトリで作業するAIエージェント向けの指示書。**作業を始める前に必ず全部読むこと。**

## このアプリ

`loki-herald`(旧名 `Loki-Huginn`。同じ作者の別プロジェクト `huginn`(セキュリティ観測+
LLM判断CLI)と紛らわしかったため2026-09-21にリポジトリごと改名)は、AI関連ニュースと
情報セキュリティ全般のニュースを毎日自動収集して表示するPWA。名前の由来は
「報せを運ぶ者(Herald)」。

- 収集は1日1回、Vercel Cronがサーバー側で実行する。フロントエンドは収集結果のJSONを
  読んで表示するだけの薄いクライアント。
- カテゴリは3つ: `release`(モデル・製品リリース)、`dev`(開発トレンド)、
  `security`(情報セキュリティ全般)。
  **`security` カテゴリだけは意図的にAIキーワードで絞り込まない。** ユーザー要望により、
  AI以外のセキュリティニュースも全部拾う方針(2026-08-11 ユーザー確定)。
  `release` / `dev` はソース自体がAI専門なので、これ以上の絞り込みは行わない。
- `shared/keywords.ts` の `PRIORITY_KEYWORDS` が、収集時のタグ付けと画面上の優先表示
  (該当記事を先頭に出す・タグを表示する)の**両方に使われる唯一の一覧**。
  ソース(フィード)を増減する場合は `server/sources.ts` を編集する。
- 記事タイトルは Azure Translator(無料枠F0、月200万文字・毎月リセット)で日本語訳する
  (2026-08-12 ユーザー確定。要約・本文までは訳さない — コスト試算の結果、全文翻訳は
  無料枠を超え月数千〜2万円規模の課金になる見込みだったため、タイトルのみに絞った)。
  `AZURE_TRANSLATOR_KEY` 未設定時は翻訳をスキップし原文英語のまま表示する
  (エラーにはしない。`server/translate.ts` の `translateToJapanese()`)。

## 技術スタック

| 用途 | 採用 | 備考 |
| --- | --- | --- |
| ビルド | Vite 7 | |
| UI | React 19 + TypeScript (strict) | ルーティングなし(単一画面) |
| PWA | vite-plugin-pwa | `autoUpdate`。オフライン時は前回取得分の `/api/news` レスポンスを表示 |
| RSS/Atom取得 | rss-parser | `server/collect.ts` |
| タイトル翻訳 | Azure Translator (REST API、SDK未使用) | `server/translate.ts`。キー未設定なら翻訳スキップ |
| 保存先 | Vercel Blob | `news/latest.json` を毎日上書き(`allowOverwrite: true`) |
| 定期実行 | Vercel Cron | `vercel.json` の `crons`。1日1回、`0 22 * * *`(UTC) = 日本時間 朝7時 |
| ユニットテスト | Vitest + Testing Library | |

**新しい依存パッケージを勝手に増やさないこと。** 必要になったら理由を添えてユーザーに相談する。

## アーキテクチャ

```
Vercel Cron(1日1回)
  → api/collect-news.ts (CRON_SECRETで認証)
    → server/collect.ts が server/sources.ts の全フィードを並行取得(rss-parser)
    → server/transform.ts でキーワードタグ付け・重複除去・日付ソート
    → Vercel Blob へ news/latest.json として保存

ブラウザ(PWA)
  → api/news.ts が Blob から news/latest.json を中継
  → src/App.tsx が取得してカテゴリごとに表示(src/lib/rank.ts で優先度ソート)
```

`api/` 配下はVercel Functionsとして個別にデプロイされる。共有ロジックを `api/` 直下に
置くとそれ自体がエンドポイントとして扱われてしまうため、**共有コードは必ず `server/` か
`shared/` に置く**(Vercelの仕様)。

## 開発ループ(すべてのコーディングタスクに適用)

コーディングは1回きりの「直線」ではなく、チェックが通るまで回す「ループ」で行う:

1. 【変更】コードを修正・追加する。
2. 【検証】`npm run verify` を実行する(typecheck → test → build を順に回す)。
3. 【修正】失敗したらエラーログを読み、原因を特定して直し、手順2へ戻る。

停止条件:

- 【成功】`npm run verify` が全通過したときだけ「完了」と報告する。**通過した出力(末尾)を証拠として添える**。
- 【上限】ループは最大 **5 回**。使い切ったら止めて、何が残っているかを報告する。
- 【手詰まり】**同じエラーが2回連続**したら思考の固着と判断して止め、別コンテキスト
  (新しいセッション)での修復を提案する。

絶対禁止:

- チェック出力(通過の証拠)なしで「完了」と報告すること。
- **テストを通すためにアサーションを削除・弱体化・スキップすること。** 直すのはコードであり、評価基準ではない。
- **型エラーを消すために `tsconfig.json` の strict 系設定を緩めること。** 直すのはコード。
- `// @ts-ignore` / `// @ts-expect-error` / `any` で握りつぶすこと。

## 完了の定義 (Definition of Done)

- [ ] `npm run verify` が通っている(証拠の出力を添える)
- [ ] ロジックの変更にはユニットテストがある(`server/`・`shared/`・`src/lib/` は純関数として切り出してから書く)
- [ ] `README.md` を同じ変更で更新した(通常の技術文書として、キャラクター口調を使わない)

## ディレクトリの読み方

```
api/            Vercel Functions(この中のファイル1つ1つがエンドポイントになる)
  collect-news.ts  Cronから叩かれる収集エンドポイント
  news.ts          フロントエンドが読みに来る配信エンドポイント
server/         収集ロジック本体(Node専用。api/ から呼ばれる共有コード)
  sources.ts       フィード一覧(★ ソースを増減するときはここ)
  collect.ts       全フィードを並行取得して1つのNewsDigestにまとめる
  transform.ts     純関数群(キーワードマッチ・重複除去・ソート)。ユニットテスト対象
  translate.ts     Azure Translatorへのバッチ翻訳呼び出し(失敗時はnullで埋めて継続)
shared/         フロント・サーバー両方から使う型と設定
  types.ts         Article / NewsDigest の型定義
  keywords.ts       ★ 優先表示キーワード一覧
src/
  App.tsx          画面本体。/api/news を取得してカテゴリ別に表示
  lib/rank.ts       純関数(カテゴリ分け・優先度ソート)
  components/       ArticleCard / CategorySection / TabBar(画面下固定のジャンル切り替え)
scripts/collect-local.ts  ローカルで実際にRSSを取りに行き .local/news.json を書く
                          (`npm run collect:local`。vite devの/api/newsモックが読む)
scripts/generate-icons.mjs  design/icon-source.png から favicon・PWAアイコン各サイズを書き出す
                            (`npm run icons`)
design/icon-source.png    アイコンの元絵(正方形、732x732)。2026-08-12 ユーザーがChatGPTで
                          生成したカラスのイラストを採用。差し替えたらこのファイルを
                          置き換えて `npm run icons` を実行する
```

## 守ること

1. **`security` カテゴリをAIキーワードで絞り込まない。** ユーザーが明示的に決めた仕様。
   絞り込みたくなったら実装せず先に相談する。
2. **キーワード一覧の変更は `shared/keywords.ts` の1箇所だけ。** 収集側・表示側で
   別々のリストを持たない(食い違いの元になる)。
3. **`api/` 直下に共有ヘルパーファイルを置かない。** Vercelがそれ自体をエンドポイントとして
   デプロイしようとする。共有コードは `server/` または `shared/` に置く。
4. **`server/` はNode専用。** ブラウザ側の `src/` から `server/` を import しない
   (Vercel Blob SDK・rss-parser はブラウザで動かない)。
5. **フィードを追加/削除したら `server/sources.ts` の1箇所だけ直す。**
6. **ユーザーのデータを外部に送らない。** このアプリが外部に投げる通信は「RSS取得」
   「Vercel Blobへの保存」のみ。分析・トラッキングを勝手に足さない。
7. **`api/`・`server/`・`shared/` の相対importには`.js`拡張子を明記する。**
   (例: `from '../shared/types.js'`)。Vercel Functions(Node.js ESM)は拡張子なしの
   相対importを解決できず、`Error [ERR_MODULE_NOT_FOUND]`で本番が500になる
   (2026-08-12に実際に発生・修正した不具合)。`src/`側はViteがバンドルするので対象外。
8. **スマホでの押しやすさを優先する。** タップ領域(ボタン等)は最低44px四方を確保する。
   このアプリはスマホでの利用を主眼に置いている(2026-08-12 タブUI導入時にユーザー確定)。
9. **記事リンクは `src/lib/links.ts` の `toPreferredBrowserUrl()` を必ず経由する。**
   ユーザーがiPhone+Chrome利用者のため、iOS判定時のみ`googlechromes://`(Chrome for iOSの
   専用スキーム)へ変換して、リンクタップ時にChromeアプリを直接開く(2026-08-12 ユーザー確定)。
   Chrome未インストール端末では無反応になるトレードオフを承知の上での仕様。

## ユーザーとの進め方

- 大きな仕様変更・機能の追加削除・技術スタックの変更は、**先に決め打ちで進めず相談する**。
  「こういう方向でどうか」という提案は歓迎。決定はユーザーと一緒に行う。
- 些細な実装の詳細(変数名・内部構造・CSSの書き方)は相談不要、そのまま進めてよい。
- 説明・コメント・コミットメッセージ・ドキュメントは**日本語**で書く。

## Git

> `git init` 済み。ブランチは `main`、リモートは `origin`
> (`github.com/loki-co-sudo/loki-herald`、private)が設定済み。
> **`git push` は毎回の確認なしでAIが行ってよい**(2026-08-12 ユーザー確定:
> 「今後、俺に確認しなくていいよ」)。`git remote` の変更(リモート先そのものを
> 差し替える等)は別途相談する。

- コミットメッセージは**英語のプレフィックス** + **日本語の説明**。
  - `feat:` / `fix:` / `chore:` / `docs:` / `refactor:` / `test:` / `style:`
- `npm run verify` が通っていないコミットは作らない。
- `main` に直接コミットしてよい(個人プロジェクトのため)。
- 実装タスクが一区切りついたら、確認を挟まず `commit` → `push` まで行ってよい。

## デプロイ

Vercelにデプロイする。デプロイ前に以下がユーザー側の作業として必要:

1. Vercelダッシュボードでプロジェクトを作成し、このリポジトリと連携する。
2. **Vercel Blob ストアを作成してプロジェクトに接続する**(`BLOB_READ_WRITE_TOKEN` が
   自動で環境変数に入る)。
3. 環境変数 `CRON_SECRET` に16文字以上のランダムな文字列を設定する
   (`/api/collect-news` を誰でも叩けないようにするため)。
4. (任意)タイトルの日本語訳を有効にするなら `AZURE_TRANSLATOR_KEY`
   (取得手順は README.md 参照。アカウント作成が要るためユーザー自身が行う)を設定する。
   未設定でもエラーにはならず、タイトルが英語のまま表示されるだけ。
5. デプロイ後、`vercel.json` の `crons` 設定に従って毎日1回自動収集が走る。
   初回だけ手動で `/api/collect-news` にPOST/GETして動作確認するとよい
   (`CRON_SECRET` を設定した場合は `Authorization: Bearer <値>` が必要)。

**初回のプロジェクト連携・環境変数設定・デプロイはユーザーが行う。** AIは `vercel` CLI を
勝手に実行しない。

## 記事化について

機能追加やバグ修正が一区切りして `npm run verify` が通ったら、`~/projects/Loki-Saga`
(技術記事の下書きリポジトリ)への記事化を聞かれなくても提案してよい。公開の可否は必ず
チャットで確認する(このリポジトリのpush方針とは別枠)。詳細は `Loki-Saga/AGENTS.md` 参照。
