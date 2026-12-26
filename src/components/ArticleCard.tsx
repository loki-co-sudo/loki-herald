import type { Article } from '@shared/types';
import { toPreferredBrowserUrl } from '@/lib/links';

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('ja-JP', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function ArticleCard({ article }: { article: Article }) {
  const isPriority = article.matchedKeywords.length > 0;
  const heading = article.titleJa ?? article.title;

  return (
    <li className={`article-card${isPriority ? ' priority' : ''}`}>
      <a href={toPreferredBrowserUrl(article.url)} target="_blank" rel="noreferrer">
        {heading}
      </a>
      {article.titleJa && <p className="original-title">{article.title}</p>}
      {article.summary && <p className="article-summary">{article.summary}</p>}
      <div className="article-meta">
        <span>{article.source}</span>
        <span>{formatDate(article.publishedAt)}</span>
        {article.matchedKeywords.map((keyword) => (
          <span key={keyword} className="keyword-tag">
            {keyword}
          </span>
        ))}
      </div>
    </li>
  );
}
