/**
 * iTunes / App Store Search API (official, no key required).
 * @see https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/
 */
import fetch from 'node-fetch';

const SEARCH_URL = 'https://itunes.apple.com/search';

/**
 * Search App Store for apps by keyword. Returns top apps (by relevance/popularity).
 * @param {string} term - Search keyword
 * @param {string} country - Two-letter country code (default: US)
 * @param {number} limit - Max results 1-200 (default: 50)
 */
export async function searchApps(term, country = 'US', limit = 50) {
  const params = new URLSearchParams({
    term: term.trim(),
    media: 'software',
    entity: 'software',
    country: country,
    limit: Math.min(200, Math.max(1, limit)),
  });

  const res = await fetch(`${SEARCH_URL}?${params}`);
  if (!res.ok) throw new Error(`iTunes Search failed: ${res.status}`);

  const data = await res.json();
  const apps = (data.results || []).map((r) => ({
    id: String(r.trackId),
    bundleId: r.bundleId,
    name: r.trackName,
    developer: r.artistName,
    icon: r.artworkUrl100?.replace('100x100', '512x512') || r.artworkUrl100,
    price: r.price,
    formattedPrice: r.formattedPrice,
    averageRating: r.averageUserRating,
    ratingCount: r.userRatingCount,
    genres: r.genres || [],
    primaryGenre: r.primaryGenreName,
    storeUrl: r.trackViewUrl,
    description: r.description,
  }));

  return { keyword: term, country, apps, resultCount: apps.length };
}
