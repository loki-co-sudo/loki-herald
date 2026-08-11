import { put } from '@vercel/blob';
import { collectArticles, type CollectOptions } from '../server/collect.js';

function resolveTranslatorConfig(): CollectOptions['translator'] {
  const apiKey = process.env.AZURE_TRANSLATOR_KEY;
  if (!apiKey) return undefined;

  const region = process.env.AZURE_TRANSLATOR_REGION;
  return region ? { apiKey, region } : { apiKey };
}

// Vercel Cron(vercel.json)が毎日1回このエンドポイントをGETで叩く。
// CRON_SECRETが設定されている場合、Vercelは自動で `Authorization: Bearer <値>` を付与する。
export default {
  async fetch(request: Request): Promise<Response> {
    const secret = process.env.CRON_SECRET;
    if (secret) {
      const authHeader = request.headers.get('authorization');
      if (authHeader !== `Bearer ${secret}`) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
      }
    }

    const translator = resolveTranslatorConfig();
    const digest = await collectArticles(translator ? { translator } : {});

    await put('news/latest.json', JSON.stringify(digest), {
      access: 'public',
      contentType: 'application/json',
      allowOverwrite: true,
    });

    return Response.json({ ok: true, count: digest.articles.length, updatedAt: digest.updatedAt });
  },
};
