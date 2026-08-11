import type { NewsCategory } from '../shared/types.js';

export interface FeedSource {
  name: string;
  url: string;
  category: NewsCategory;
}

/**
 * release: モデル・製品のリリース情報(一次情報のブログ)
 * dev:     開発手法・実践ネタ・技術者コミュニティの話題
 * security: 情報セキュリティ全般。AI関連に絞らず、フィードの内容をそのまま全部拾う
 *           (ADR的な決定: ユーザー要望により意図的にAIキーワードでの絞り込みをしない)
 */
export const FEED_SOURCES: readonly FeedSource[] = [
  { name: 'OpenAI News', url: 'https://openai.com/news/rss.xml', category: 'release' },
  { name: 'Google DeepMind', url: 'https://deepmind.google/blog/rss.xml', category: 'release' },
  { name: 'Hugging Face Blog', url: 'https://huggingface.co/blog/feed.xml', category: 'release' },

  { name: "Simon Willison's Weblog", url: 'https://simonwillison.net/atom/everything/', category: 'dev' },
  { name: 'Hacker News (AI)', url: 'https://hnrss.org/newest?q=AI', category: 'dev' },
  { name: 'TechCrunch AI', url: 'https://techcrunch.com/category/artificial-intelligence/feed/', category: 'dev' },

  { name: 'The Hacker News', url: 'https://feeds.feedburner.com/TheHackersNews', category: 'security' },
  { name: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/feed/', category: 'security' },
  { name: 'Dark Reading', url: 'https://www.darkreading.com/rss.xml', category: 'security' },
  { name: 'SecurityWeek', url: 'https://www.securityweek.com/feed/', category: 'security' },
];
