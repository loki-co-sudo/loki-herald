import type { Article, NewsCategory } from '@shared/types';

export const CATEGORY_ORDER: readonly NewsCategory[] = ['release', 'dev', 'security'];

export function groupByCategory(articles: readonly Article[]): Record<NewsCategory, Article[]> {
  const groups: Record<NewsCategory, Article[]> = { release: [], dev: [], security: [] };
  for (const article of articles) {
    groups[article.category].push(article);
  }
  return groups;
}

/** キーワードにマッチした記事を先頭に、それぞれの中では新しい順に並べる */
export function sortByPriority(articles: readonly Article[]): Article[] {
  return [...articles].sort((a, b) => {
    const priorityDiff = Number(b.matchedKeywords.length > 0) - Number(a.matchedKeywords.length > 0);
    if (priorityDiff !== 0) return priorityDiff;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });
}
