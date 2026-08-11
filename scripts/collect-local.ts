import { mkdir, writeFile } from 'node:fs/promises';
import { collectArticles, type CollectOptions } from '../server/collect.js';

function resolveTranslatorConfig(): CollectOptions['translator'] {
  const apiKey = process.env.AZURE_TRANSLATOR_KEY;
  if (!apiKey) return undefined;

  const region = process.env.AZURE_TRANSLATOR_REGION;
  return region ? { apiKey, region } : { apiKey };
}

// `npm run dev` 中に /api/news が読みに行くローカル用スナップショットを作る。
// 本番のVercel Blobは使わず、実際にRSSを取りに行った結果をファイルへ書くだけ。
// .env に AZURE_TRANSLATOR_KEY があれば、ローカルでもタイトルの日本語訳込みで試せる。
async function main() {
  const translator = resolveTranslatorConfig();
  console.log(translator ? '翻訳ありでRSS/HNフィードを取得中...' : 'RSS/HNフィードを取得中...(翻訳キー未設定)');

  const digest = await collectArticles(translator ? { translator } : {});

  await mkdir('.local', { recursive: true });
  await writeFile('.local/news.json', JSON.stringify(digest, null, 2));

  console.log(`${digest.articles.length}件の記事を .local/news.json に保存したよ`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
