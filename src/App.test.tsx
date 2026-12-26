import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

const multiCategoryDigest: NewsDigest = {
  updatedAt: '2026-08-11T00:00:00.000Z',
  articles: [
    ...digest.articles,
    {
      id: 'b',
      title: 'ランサムウェア被害が拡大',
      url: 'https://example.com/b',
      source: 'BleepingComputer',
      category: 'security',
      publishedAt: '2026-08-11T00:00:00.000Z',
      matchedKeywords: [],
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

  it('概要がある記事は概要も表示する', async () => {
    const withSummary = { ...digest, articles: digest.articles.map((a) => ({ ...a, summary: '新機能の概要文' })) };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(withSummary) }));
    render(<App />);
    expect(await screen.findByText('新機能の概要文')).toBeInTheDocument();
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

  it('タブを切り替えると別カテゴリの記事だけが表示される', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(multiCategoryDigest) }),
    );
    const user = userEvent.setup();
    render(<App />);

    // 既定タブ(release)ではセキュリティの記事は見えない
    await screen.findByText('Claudeの新機能');
    expect(screen.queryByText('ランサムウェア被害が拡大')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /セキュリティ/ }));

    expect(await screen.findByText('ランサムウェア被害が拡大')).toBeInTheDocument();
    expect(screen.queryByText('Claudeの新機能')).not.toBeInTheDocument();
  });
});
