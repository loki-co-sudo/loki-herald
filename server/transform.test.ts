import { describe, expect, it } from 'vitest';
import { dedupeArticles, filterRecent, hashId, matchKeywords, sortByPublishedDateDesc, toArticle } from './transform';
import type { Article } from '../shared/types';

describe('hashId', () => {
  it('同じURLからは同じIDを生成する', () => {
    expect(hashId('https://example.com/a')).toBe(hashId('https://example.com/a'));
  });

  it('異なるURLからは異なるIDを生成する', () => {
    expect(hashId('https://example.com/a')).not.toBe(hashId('https://example.com/b'));
  });
});

describe('matchKeywords', () => {
  it('大文字小文字を無視してキーワードを検出する', () => {
    expect(matchKeywords('New chatgpt update released')).toContain('ChatGPT');
  });

  it('複数のキーワードにマッチする', () => {
    const matched = matchKeywords('Claude and ChatGPT compared');
    expect(matched).toEqual(expect.arrayContaining(['Claude', 'ChatGPT']));
  });

  it('マッチしなければ空配列を返す', () => {
    expect(matchKeywords('A story about gardening')).toEqual([]);
  });
});

describe('toArticle', () => {
  it('title か link が無ければ null を返す', () => {
    expect(toArticle({ title: 'no link' }, 'src', 'dev')).toBeNull();
    expect(toArticle({ link: 'https://example.com' }, 'src', 'dev')).toBeNull();
  });

  it('isoDate が無ければ pubDate、それも無ければ now を使う', () => {
    const now = new Date('2026-08-11T00:00:00.000Z');
    const article = toArticle({ title: 't', link: 'https://example.com/x' }, 'src', 'dev', now);
    expect(article?.publishedAt).toBe(now.toISOString());
  });

  it('contentSnippet が無ければ summary を含めない(exactOptionalPropertyTypes対応)', () => {
    const article = toArticle({ title: 't', link: 'https://example.com/x' }, 'src', 'dev');
    expect(article).not.toHaveProperty('summary');
  });

  it('タイトルと概要からキーワードを検出してタグ付けする', () => {
    const article = toArticle(
      { title: 'Claude release', link: 'https://example.com/y', contentSnippet: 'about ChatGPT too' },
      'src',
      'release',
    );
    expect(article?.matchedKeywords).toEqual(expect.arrayContaining(['Claude', 'ChatGPT']));
  });
});

function makeArticle(overrides: Partial<Article>): Article {
  return {
    id: 'id-1',
    title: 't',
    url: 'https://example.com',
    source: 's',
    category: 'dev',
    publishedAt: '2026-08-10T00:00:00.000Z',
    matchedKeywords: [],
    ...overrides,
  };
}

describe('dedupeArticles', () => {
  it('同じidの記事を1件にまとめる', () => {
    const result = dedupeArticles([makeArticle({ id: 'a' }), makeArticle({ id: 'a' }), makeArticle({ id: 'b' })]);
    expect(result).toHaveLength(2);
  });
});

describe('sortByPublishedDateDesc', () => {
  it('新しい記事を先頭にする', () => {
    const older = makeArticle({ id: 'old', publishedAt: '2026-08-01T00:00:00.000Z' });
    const newer = makeArticle({ id: 'new', publishedAt: '2026-08-10T00:00:00.000Z' });
    expect(sortByPublishedDateDesc([older, newer])).toEqual([newer, older]);
  });
});

describe('filterRecent', () => {
  const now = new Date('2026-08-11T00:00:00.000Z');

  it('windowHours以内の記事は残す', () => {
    const recent = makeArticle({ id: 'recent', publishedAt: '2026-08-10T12:00:00.000Z' });
    expect(filterRecent([recent], now, 48)).toEqual([recent]);
  });

  it('windowHoursより古い記事は除外する(フィードが返す過去アーカイブ対策)', () => {
    const old = makeArticle({ id: 'old', publishedAt: '2026-01-01T00:00:00.000Z' });
    expect(filterRecent([old], now, 48)).toEqual([]);
  });
});
