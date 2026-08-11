import type { Article, NewsCategory } from '@shared/types';
import { CATEGORY_LABELS, sortByPriority } from '@/lib/rank';
import { ArticleCard } from './ArticleCard';

export function CategorySection({ category, articles }: { category: NewsCategory; articles: Article[] }) {
  const sorted = sortByPriority(articles);

  return (
    <section className="category">
      <h2>{CATEGORY_LABELS[category]}</h2>
      {sorted.length === 0 ? (
        <p className="empty-state">このジャンルにはまだ記事がないよ</p>
      ) : (
        <ul className="article-list">
          {sorted.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </ul>
      )}
    </section>
  );
}
