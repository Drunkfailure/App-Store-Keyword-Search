/**
 * Scrape App Store app page for visible text we can use as "keywords"
 * (subtitle, description, category). App Store does not expose the app's
 * hidden keyword metadata; we extract from what's visible.
 */
import fetch from 'node-fetch';
import * as cheerio from 'cheerio';

const APP_STORE_BASE = 'https://apps.apple.com';

/**
 * Fetch app page HTML and extract subtitle, description, category, and other text.
 * @param {string} appId - iTunes track ID (e.g. 123456789)
 * @param {string} country - e.g. 'us'
 */
export async function scrapeAppPage(appId, country = 'us') {
  const url = `${APP_STORE_BASE}/${country}/app/id${appId}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept:
        'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!res.ok) throw new Error(`Failed to fetch app page: ${res.status} ${url}`);

  const html = await res.text();
  const $ = cheerio.load(html);

  const name = $('h1.product-header__title').text().trim() || $('h1').first().text().trim();
  const subtitle = $('h2.product-header__subtitle').text().trim() || $('h2').first().text().trim();
  const description =
    $('div.section__description .we-truncate').first().text().trim() ||
    $('[data-test-id="description"]').text().trim() ||
    $('.product-description').text().trim() ||
    $('div[class*="description"]').first().text().trim();
  const category = $('a[href*="/genre/"]').first().text().trim() || $('a[href*="genre"]').first().text().trim();
  const developer = $('h2.product-header__identity a').first().text().trim() || $('a[href*="developer"]').first().text().trim();

  // Build a combined text blob and extract meaningful words (simple tokenization)
  const fullText = [name, subtitle, description, category, developer].filter(Boolean).join(' ');
  const words = extractKeywordCandidates(fullText);

  return {
    appId,
    name: name || undefined,
    subtitle: subtitle || undefined,
    description: description ? description.slice(0, 500) : undefined,
    category: category || undefined,
    developer: developer || undefined,
    extractedKeywords: words,
    storeUrl: url,
  };
}

/**
 * Simple keyword extraction: lowercase, split on non-alphanumeric, remove short/stop words.
 */
function extractKeywordCandidates(text) {
  const stop = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of',
    'with', 'by', 'from', 'as', 'is', 'it', 'its', 'this', 'that', 'your', 'you',
    'we', 'our', 'they', 'them', 'be', 'are', 'was', 'were', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should',
  ]);
  const tokens = text
    .toLowerCase()
    .replace(/[^\w\s'-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stop.has(w) && !/^\d+$/.test(w));
  const seen = new Set();
  const unique = [];
  for (const t of tokens) {
    if (!seen.has(t)) {
      seen.add(t);
      unique.push(t);
    }
  }
  return unique.slice(0, 80);
}
