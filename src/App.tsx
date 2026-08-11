import { useEffect, useState } from 'react';
import type { NewsDigest } from '@shared/types';
import { CATEGORY_ORDER, groupByCategory } from '@/lib/rank';
import { CategorySection } from '@/components/CategorySection';

type Status = 'loading' | 'ready' | 'error';

function formatUpdatedAt(iso: string | null): string {
  if (!iso) return 'まだ収集されていません';
  return `最終更新: ${new Intl.DateTimeFormat('ja-JP', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso))}`;
}

export function App() {
  const [digest, setDigest] = useState<NewsDigest | null>(null);
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    let cancelled = false;

    fetch('/api/news')
      .then((res) => {
        if (!res.ok) throw new Error(`unexpected status ${res.status}`);
        return res.json() as Promise<NewsDigest>;
      })
      .then((data) => {
        if (cancelled) return;
        setDigest(data);
        setStatus('ready');
      })
      .catch(() => {
        if (cancelled) return;
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const groups = digest ? groupByCategory(digest.articles) : null;

  return (
    <div className="page">
      <header className="header">
        <h1>Loki Huginn</h1>
        <p className="updated-at">{status === 'ready' ? formatUpdatedAt(digest?.updatedAt ?? null) : ''}</p>
      </header>

      {status === 'loading' && <p className="empty-state">読み込み中...</p>}
      {status === 'error' && <p className="error-state">ニュースの取得に失敗したよ。時間をおいて開き直してみてね。</p>}
      {status === 'ready' && digest?.articles.length === 0 && (
        <p className="empty-state">まだニュースが収集されていません。次回の自動収集をお待ちください。</p>
      )}

      {status === 'ready' &&
        groups &&
        CATEGORY_ORDER.map((category) => <CategorySection key={category} category={category} articles={groups[category]} />)}
    </div>
  );
}
