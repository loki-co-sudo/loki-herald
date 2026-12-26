import Parser from 'rss-parser';
import { FEED_SOURCES } from './sources.js';
import { translateToJapanese, type AzureTranslatorConfig } from './translate.js';
import { applyTitleTranslations, dedupeArticles, filterRecent, sortByPublishedDateDesc, toArticle } from './transform.js';
import type { Article, NewsDigest } from '../shared/types.js';

const parser = new Parser();

export interface CollectOptions {
  /** 未指定ならタイトルの日本語訳は行わない(原文英語のまま) */
  translator?: AzureTranslatorConfig;
}

export async function collectArticles(options: CollectOptions = {}): Promise<NewsDigest> {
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

  // 全滅時に空のダイジェストを返すと、保存済みのニュースが空で上書きされてしまう
  if (results.every((result) => result.status === 'rejected')) {
    throw new Error('すべてのフィードの取得に失敗したため、収集を中止しました');
  }

  let finalArticles = sortByPublishedDateDesc(filterRecent(dedupeArticles(articles)));

  if (options.translator) {
    const translations = await translateToJapanese(
      finalArticles.map((article) => article.title),
      options.translator,
    );
    finalArticles = applyTitleTranslations(finalArticles, translations);
  }

  return {
    updatedAt: new Date().toISOString(),
    articles: finalArticles,
  };
}
