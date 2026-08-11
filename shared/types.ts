export type NewsCategory = 'release' | 'dev' | 'security';

export interface Article {
  id: string;
  title: string;
  url: string;
  source: string;
  category: NewsCategory;
  publishedAt: string;
  summary?: string;
  /** Azure Translatorでタイトルを日本語訳したもの。翻訳が未設定/失敗した場合は無い */
  titleJa?: string;
  matchedKeywords: string[];
}

export interface NewsDigest {
  updatedAt: string | null;
  articles: Article[];
}
