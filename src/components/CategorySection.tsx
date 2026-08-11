import type { Article, NewsCategory } from '@shared/types';
import { sortByPriority } from '@/lib/rank';
import { ArticleCard } from './ArticleCard';

const CATEGORY_LABELS: Record<NewsCategory, string> = {
  release: '📢 モデル・製品リリース',
  dev: '🛠️ 開発トレンド',
  security: '🔒 情報セキュリティ',
};

export function CategorySection({ category, articles }: { category: NewsCategory; articles: Article[] }) {
  if (articles.length === 0) return null;

  const sorted = sortByPriority(articles);

  return (
    <section className="category">
      <h2>{CATEGORY_LABELS[category]}</h2>
      <ul className="article-list">
        {sorted.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </ul>
    </section>
  );
}
