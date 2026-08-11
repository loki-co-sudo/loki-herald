import { mkdir, writeFile } from 'node:fs/promises';
import { collectArticles } from '../server/collect';

// `npm run dev` 中に /api/news が読みに行くローカル用スナップショットを作る。
// 本番のVercel Blobは使わず、実際にRSSを取りに行った結果をファイルへ書くだけ。
async function main() {
  console.log('RSS/HNフィードを取得中...');
  const digest = await collectArticles();

  await mkdir('.local', { recursive: true });
  await writeFile('.local/news.json', JSON.stringify(digest, null, 2));

  console.log(`${digest.articles.length}件の記事を .local/news.json に保存したよ`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
