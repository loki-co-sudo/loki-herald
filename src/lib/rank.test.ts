import { describe, expect, it } from 'vitest';
import { groupByCategory, sortByPriority } from './rank';
import type { Article } from '@shared/types';

function makeArticle(overrides: Partial<Article>): Article {
  return {
    id: 'id',
    title: 't',
    url: 'https://example.com',
    source: 's',
    category: 'dev',
    publishedAt: '2026-08-10T00:00:00.000Z',
    matchedKeywords: [],
    ...overrides,
  };
}

describe('groupByCategory', () => {
  it('カテゴリごとに振り分ける', () => {
    const groups = groupByCategory([
      makeArticle({ id: 'a', category: 'release' }),
      makeArticle({ id: 'b', category: 'security' }),
      makeArticle({ id: 'c', category: 'dev' }),
    ]);
    expect(groups.release).toHaveLength(1);
    expect(groups.security).toHaveLength(1);
    expect(groups.dev).toHaveLength(1);
  });
});

describe('sortByPriority', () => {
  it('キーワードにマッチした記事を先頭にする', () => {
    const noMatch = makeArticle({ id: 'no-match', publishedAt: '2026-08-11T00:00:00.000Z' });
    const matched = makeArticle({
      id: 'matched',
      publishedAt: '2026-08-01T00:00:00.000Z',
      matchedKeywords: ['Claude'],
    });
    expect(sortByPriority([noMatch, matched])).toEqual([matched, noMatch]);
  });

  it('同じ優先度の中では新しい順にする', () => {
    const older = makeArticle({ id: 'old', publishedAt: '2026-08-01T00:00:00.000Z' });
    const newer = makeArticle({ id: 'new', publishedAt: '2026-08-10T00:00:00.000Z' });
    expect(sortByPriority([older, newer])).toEqual([newer, older]);
  });
});
