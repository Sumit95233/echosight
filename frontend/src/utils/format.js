const SLUG_NOISE = new Set([
  'dp', 'gp', 'product', 'products', 'item', 'items', 'p', 'buy', 'shop', 'ref',
  'html', 'htm', 'en', 'us', 'in', 'itm', 'search', 'category',
]);

/**
 * Turn long shopping/tracking URLs (like Flipkart or Amazon links) into clean,
 * human-readable titles while preserving short topics/filenames untouched.
 */
export function formatSourceLabel(rawLabel) {
  const text = String(rawLabel || '').trim();
  if (!text) return 'Untitled Report';
  if (!/^https?:\/\//i.test(text)) return text;

  try {
    const parsed = new URL(text);
    const host = parsed.hostname.replace(/^www\./i, '');
    const parts = decodeURIComponent(parsed.pathname).split('/').filter(Boolean);

    const candidates = [];
    for (const seg of parts) {
      const words = seg
        .split(/[-_+.]+/)
        .filter((w) => w && !SLUG_NOISE.has(w.toLowerCase()) && !/^\d+$/.test(w) && w.length > 1);
      // Skip opaque product/tracking IDs (long alphanumeric hashes)
      if (words.length === 1 && words[0].length >= 8 && /\d/.test(words[0])) continue;
      if (words.length > 0) {
        candidates.push(words.slice(0, 7).join(' '));
      }
    }

    if (candidates.length > 0) {
      const best = candidates.sort((a, b) => b.length - a.length)[0];
      const title = best.replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bIphone\b/g, 'iPhone').replace(/\bIpad\b/g, 'iPad').replace(/\bMacbook\b/g, 'MacBook').replace(/\bAirpods\b/g, 'AirPods');
      return `${title} (${host})`;
    }
    return host;
  } catch {
    return text.length > 68 ? `${text.slice(0, 65)}...` : text;
  }
}
