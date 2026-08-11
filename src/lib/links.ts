function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  // iPadOSはSafari上で"MacIntel"を名乗るため、タッチ対応も併せて見る
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/**
 * iPhoneでは、リンクをChromeアプリへ直接渡す専用スキーム(googlechrome(s)://)に変換する。
 * Chrome for iOSがこのスキームを処理する仕組みを使っていて、Chromeが入っていない端末では
 * リンクが反応しなくなる(iOS標準のSafariに開く手立てが無いため)。ユーザー確定の挙動
 * (2026-08-12、iPhone+Chrome利用者向け)。iOS以外ではそのままのURLを返す。
 */
export function toPreferredBrowserUrl(url: string): string {
  if (!isIOS()) return url;
  if (url.startsWith('https://')) return `googlechromes://${url.slice('https://'.length)}`;
  if (url.startsWith('http://')) return `googlechrome://${url.slice('http://'.length)}`;
  return url;
}
