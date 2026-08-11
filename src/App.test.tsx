import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import type { NewsDigest } from '@shared/types';

const digest: NewsDigest = {
  updatedAt: '2026-08-11T00:00:00.000Z',
  articles: [
    {
      id: 'a',
      title: 'Claudeの新機能',
      url: 'https://example.com/a',
      source: 'Anthropic',
      category: 'release',
      publishedAt: '2026-08-11T00:00:00.000Z',
      matchedKeywords: ['Claude'],
    },
  ],
};

describe('App', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(digest),
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('取得した記事タイトルを表示する', async () => {
    render(<App />);
    expect(await screen.findByText('Claudeの新機能')).toBeInTheDocument();
  });

  it('カテゴリ見出しを表示する', async () => {
    render(<App />);
    expect(await screen.findByText(/モデル・製品リリース/)).toBeInTheDocument();
  });

  it('APIが失敗したらエラーメッセージを出す', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    render(<App />);
    expect(await screen.findByText(/取得に失敗/)).toBeInTheDocument();
  });
});
