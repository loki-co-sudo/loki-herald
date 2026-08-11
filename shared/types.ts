export type NewsCategory = 'release' | 'dev' | 'security';

export interface Article {
  id: string;
  title: string;
  url: string;
  source: string;
  category: NewsCategory;
  publishedAt: string;
  summary?: string;
  matchedKeywords: string[];
}

export interface NewsDigest {
  updatedAt: string | null;
  articles: Article[];
}
