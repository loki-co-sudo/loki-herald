import { list } from '@vercel/blob';
import type { NewsDigest } from '../shared/types.js';

const EMPTY_DIGEST: NewsDigest = { updatedAt: null, articles: [] };

// フロントエンドが読みに来る窓口。Blob上の news/latest.json をそのまま中継する。
// まだ /api/collect-news が一度も実行されていない場合は空のダイジェストを返す。
export default {
  async fetch(): Promise<Response> {
    const { blobs } = await list({ prefix: 'news/latest.json', limit: 1 });
    const blob = blobs[0];

    if (!blob) {
      return Response.json(EMPTY_DIGEST);
    }

    const data = (await fetch(blob.url, { cache: 'no-store' }).then((res) => res.json())) as NewsDigest;

    return Response.json(data, {
      headers: { 'Cache-Control': 'public, max-age=300' },
    });
  },
};
