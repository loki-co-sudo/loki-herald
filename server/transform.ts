import { createHash } from 'node:crypto';
import { PRIORITY_KEYWORDS } from '../shared/keywords.js';
import type { Article, NewsCategory } from '../shared/types.js';

export function hashId(url: string): string {
  return createHash('sha256').update(url).digest('hex').slice(0, 16);
}

export function matchKeywords(text: string): string[] {
  const lower = text.toLowerCase();
  return PRIORITY_KEYWORDS.filter((keyword) => lower.includes(keyword.toLowerCase()));
}

export interface RawFeedItem {
  title?: string;
  link?: string;
  isoDate?: string;
  pubDate?: string;
  contentSnippet?: string;
}

export function toArticle(
  item: RawFeedItem,
  source: string,
  category: NewsCategory,
  now: Date = new Date(),
): Article | null {
  const url = item.link;
  const title = item.title;
  if (!url || !title) return null;

  const publishedAt = item.isoDate ?? item.pubDate ?? now.toISOString();
  const snippet = item.contentSnippet?.trim();
  // hnrss.org の概要はURLとポイント数の羅列で、読む価値がないため捨てる
  const summary = snippet?.startsWith('Article URL:') ? undefined : snippet?.slice(0, 280);

  return {
    id: hashId(url),
    title,
    url,
    source,
    category,
    publishedAt,
    matchedKeywords: matchKeywords(`${title} ${item.contentSnippet ?? ''}`),
    ...(summary ? { summary } : {}),
  };
}

export function dedupeArticles(articles: readonly Article[]): Article[] {
  const seen = new Set<string>();
  const result: Article[] = [];
  for (const article of articles) {
    if (seen.has(article.id)) continue;
    seen.add(article.id);
    result.push(article);
  }
  return result;
}

export function sortByPublishedDateDesc(articles: readonly Article[]): Article[] {
  return [...articles].sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
}

/**
 * フィードによっては過去記事も丸ごと配信してくるため(例: Hugging Face Blogは
 * 数百件の全アーカイブを返す)、「1日1回の収集」が毎回アーカイブ全件を
 * 積み上げてしまわないよう、直近 `windowHours` 時間以内の記事だけに絞る。
 * Cronの実行間隔(1日)より少し広め(既定48時間)にして、収集タイミングのズレや
 * 更新頻度が低いフィードを取りこぼさないようにする。
 */
export function filterRecent(articles: readonly Article[], now: Date = new Date(), windowHours = 48): Article[] {
  const cutoff = now.getTime() - windowHours * 60 * 60 * 1000;
  return articles.filter((article) => new Date(article.publishedAt).getTime() >= cutoff);
}

/**
 * `translateToJapanese()` の結果(記事と同じ並び順の配列)を記事へ反映する。
 * null(翻訳できなかった)や空文字の要素は無視し、その記事は原文タイトルのまま残す。
 */
export function applyTitleTranslations(
  articles: readonly Article[],
  translations: readonly (string | null)[],
): Article[] {
  return articles.map((article, index) => {
    const titleJa = translations[index];
    return titleJa ? { ...article, titleJa } : article;
  });
}
