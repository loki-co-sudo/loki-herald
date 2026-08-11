import { afterEach, describe, expect, it, vi } from 'vitest';
import { toPreferredBrowserUrl } from './links';

function stubUserAgent(userAgent: string, platform = ''): void {
  vi.stubGlobal('navigator', { userAgent, platform, maxTouchPoints: 0 });
}

describe('toPreferredBrowserUrl', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('iPhoneではhttps://をgooglechromes://に変換する', () => {
    stubUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)');
    expect(toPreferredBrowserUrl('https://example.com/a')).toBe('googlechromes://example.com/a');
  });

  it('iPhoneではhttp://をgooglechrome://に変換する', () => {
    stubUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)');
    expect(toPreferredBrowserUrl('http://example.com/a')).toBe('googlechrome://example.com/a');
  });

  it('Androidでは変換しない', () => {
    stubUserAgent('Mozilla/5.0 (Linux; Android 15)');
    expect(toPreferredBrowserUrl('https://example.com/a')).toBe('https://example.com/a');
  });

  it('デスクトップでは変換しない', () => {
    stubUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64)');
    expect(toPreferredBrowserUrl('https://example.com/a')).toBe('https://example.com/a');
  });
});
