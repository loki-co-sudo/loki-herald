const ENDPOINT = 'https://api.cognitive.microsofttranslator.com/translate';

// Azure Translator Text API v3 の1リクエストあたりの上限(公式ドキュメント値)
const MAX_ARRAY_ELEMENTS = 1000;
const MAX_REQUEST_CHARS = 50_000;

export interface AzureTranslatorConfig {
  apiKey: string;
  /** リソースを "Global" 以外のリージョンで作成した場合のみ必要 */
  region?: string;
}

interface AzureTranslateResponseItem {
  translations: Array<{ text: string }>;
}

function chunkByCharBudget(texts: readonly string[]): string[][] {
  const chunks: string[][] = [];
  let current: string[] = [];
  let currentChars = 0;

  for (const text of texts) {
    const wouldOverflow = current.length >= MAX_ARRAY_ELEMENTS || currentChars + text.length > MAX_REQUEST_CHARS;
    if (current.length > 0 && wouldOverflow) {
      chunks.push(current);
      current = [];
      currentChars = 0;
    }
    current.push(text);
    currentChars += text.length;
  }
  if (current.length > 0) chunks.push(current);

  return chunks;
}

async function translateBatch(texts: readonly string[], config: AzureTranslatorConfig): Promise<string[]> {
  const headers: Record<string, string> = {
    'Ocp-Apim-Subscription-Key': config.apiKey,
    'Content-Type': 'application/json; charset=UTF-8',
  };
  if (config.region) {
    headers['Ocp-Apim-Subscription-Region'] = config.region;
  }

  const response = await fetch(`${ENDPOINT}?api-version=3.0&to=ja`, {
    method: 'POST',
    headers,
    body: JSON.stringify(texts.map((text) => ({ Text: text }))),
  });

  if (!response.ok) {
    throw new Error(`Azure Translator returned ${response.status}: ${await response.text()}`);
  }

  const data = (await response.json()) as AzureTranslateResponseItem[];
  return data.map((item) => item.translations[0]?.text ?? '');
}

/**
 * 英語のテキスト群を日本語へ一括翻訳する。
 * バッチ(リクエスト)単位で失敗しても、そのバッチ分だけ null で埋めて処理を続ける
 * (呼び出し側は null を「翻訳できなかったので原文を使う」の合図として扱う)。
 */
export async function translateToJapanese(
  texts: readonly string[],
  config: AzureTranslatorConfig,
): Promise<(string | null)[]> {
  if (texts.length === 0) return [];

  const batches = chunkByCharBudget(texts);
  const results: (string | null)[] = [];

  for (const batch of batches) {
    try {
      results.push(...(await translateBatch(batch, config)));
    } catch (error) {
      console.error('[translateToJapanese] Azure Translatorの呼び出しに失敗:', error);
      results.push(...batch.map(() => null));
    }
  }

  return results;
}
