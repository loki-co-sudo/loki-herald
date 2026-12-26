import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const parseURL = vi.hoisted(() => vi.fn());
vi.mock('rss-parser', () => ({
  default: class {
    parseURL = parseURL;
  },
}));

import { collectArticles } from './collect';

describe('collectArticles', () => {
  beforeEach(() => {
    parseURL.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('全フィードが失敗したら例外を投げる(空の結果で上書きさせない)', async () => {
    parseURL.mockRejectedValue(new Error('network down'));
    await expect(collectArticles()).rejects.toThrow('すべてのフィード');
  });

  it('一部のフィードだけの失敗なら、残りの記事を返す', async () => {
    parseURL.mockRejectedValue(new Error('network down')).mockResolvedValueOnce({
      items: [{ title: 'A', link: 'https://example.com/a', isoDate: new Date().toISOString() }],
    });
    const digest = await collectArticles();
    expect(digest.articles.map((article) => article.title)).toEqual(['A']);
  });

  it('Hacker Newsの定型的な概要は保存しない', async () => {
    parseURL.mockResolvedValue({
      items: [
        {
          title: 'A',
          link: 'https://example.com/a',
          isoDate: new Date().toISOString(),
          contentSnippet: 'Article URL: https://example.com/a\nPoints: 1',
        },
      ],
    });
    const digest = await collectArticles();
    expect(digest.articles[0]).not.toHaveProperty('summary');
  });
});
