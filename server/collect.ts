import Parser from 'rss-parser';
import { FEED_SOURCES } from './sources';
import { dedupeArticles, filterRecent, sortByPublishedDateDesc, toArticle } from './transform';
import type { Article, NewsDigest } from '../shared/types';

const parser = new Parser();

export async function collectArticles(): Promise<NewsDigest> {
  const results = await Promise.allSettled(
    FEED_SOURCES.map(async (source) => {
      const feed = await parser.parseURL(source.url);
      return (feed.items ?? [])
        .map((item) => toArticle(item, source.name, source.category))
        .filter((article): article is Article => article !== null);
    }),
  );

  const articles: Article[] = [];
  for (const result of results) {
    if (result.status === 'fulfilled') {
      articles.push(...result.value);
    } else {
      // 1フィードの失敗で全体を止めない。ログだけ残して他のフィードは活かす
      console.error('[collectArticles] フィード取得に失敗:', result.reason);
    }
  }

  return {
    updatedAt: new Date().toISOString(),
    articles: sortByPublishedDateDesc(filterRecent(dedupeArticles(articles))),
  };
}
