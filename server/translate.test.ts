import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { translateToJapanese } from './translate';

describe('translateToJapanese', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('空配列を渡したらfetchせず空配列を返す', async () => {
    const result = await translateToJapanese([], { apiKey: 'key' });
    expect(result).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('翻訳結果を入力と同じ順序で返す', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve([{ translations: [{ text: 'こんにちは' }] }, { translations: [{ text: 'さようなら' }] }]),
    } as Response);

    const result = await translateToJapanese(['Hello', 'Goodbye'], { apiKey: 'key' });
    expect(result).toEqual(['こんにちは', 'さようなら']);
  });

  it('regionを指定したらOcp-Apim-Subscription-Regionヘッダーを付ける', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([{ translations: [{ text: 'こんにちは' }] }]),
    } as Response);

    await translateToJapanese(['Hello'], { apiKey: 'key', region: 'japaneast' });

    const [, requestInit] = vi.mocked(fetch).mock.calls[0] ?? [];
    const headers = requestInit?.headers as Record<string, string>;
    expect(headers['Ocp-Apim-Subscription-Region']).toBe('japaneast');
  });

  it('APIが失敗したら該当分をnullで埋め、例外を投げない', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 401,
      text: () => Promise.resolve('invalid key'),
    } as Response);

    const result = await translateToJapanese(['Hello', 'Goodbye'], { apiKey: 'bad-key' });
    expect(result).toEqual([null, null]);
  });

  it('文字数上限を超える件数はバッチを分けて複数回リクエストする', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([{ translations: [{ text: '訳' }] }]),
    } as Response);

    // 1件5万文字ちょうどの文字列を2件渡すと、1リクエスト5万文字上限のため2回に分かれるはず
    const longText = 'a'.repeat(50_000);
    await translateToJapanese([longText, longText], { apiKey: 'key' });

    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
