/**
 * Apple Search Ads API integration.
 * Requires APPLE_ADS_* env vars. Used for keyword popularity/difficulty when configured.
 * @see https://developer.apple.com/documentation/apple_search_ads
 */
import fetch from 'node-fetch';
import jwt from 'jsonwebtoken';

const TOKEN_URL = 'https://appleid.apple.com/auth/oauth2/token';
const API_BASE = 'https://api.searchads.apple.com/api/v5';

let cachedToken = null;
let tokenExpiry = 0;

function getPrivateKey() {
  const key = process.env.APPLE_ADS_PRIVATE_KEY;
  if (!key) return null;
  return key.replace(/\\n/g, '\n');
}

export function isConfigured() {
  return !!(
    process.env.APPLE_ADS_CLIENT_ID &&
    process.env.APPLE_ADS_TEAM_ID &&
    process.env.APPLE_ADS_KEY_ID &&
    getPrivateKey()
  );
}

/**
 * Get OAuth2 access token (client credentials).
 */
export async function getAccessToken() {
  if (cachedToken && Date.now() < tokenExpiry) return cachedToken;

  const clientId = process.env.APPLE_ADS_CLIENT_ID;
  const teamId = process.env.APPLE_ADS_TEAM_ID;
  const keyId = process.env.APPLE_ADS_KEY_ID;
  const privateKey = getPrivateKey();

  if (!clientId || !teamId || !keyId || !privateKey) {
    throw new Error('Apple Search Ads API is not configured. Set APPLE_ADS_* in .env');
  }

  const now = Math.floor(Date.now() / 1000);
  const secret = jwt.sign(
    {
      iss: teamId,
      iat: now,
      exp: now + 180,
      aud: 'https://appleid.apple.com',
      sub: clientId,
    },
    privateKey,
    { algorithm: 'ES256', keyid: keyId }
  );

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: clientId,
    client_secret: secret,
    scope: 'searchadsorg',
  });

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Apple Ads token failed: ${res.status} ${text}`);
  }

  const data = await res.json();
  cachedToken = data.access_token;
  tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
  return cachedToken;
}

/**
 * Fetch keyword popularity/difficulty for a term.
 * Apple Search Ads exposes Search Popularity (1-5) and CPA estimates in the Ads UI
 * and in campaign-level reports; there is no public "keyword lookup by term" endpoint
 * without an existing campaign. When configured, we return a placeholder and you can
 * extend this to pull from your campaign reports (e.g. Impression Share Report) if you have campaignId.
 */
export async function getKeywordMetrics(keyword) {
  if (!isConfigured()) {
    return {
      keyword,
      popularity: null,
      difficulty: null,
      source: 'none',
      message: 'Apple Search Ads API not configured. Add APPLE_ADS_* to .env for popularity/difficulty.',
    };
  }

  try {
    await getAccessToken();
    return {
      keyword,
      popularity: null,
      difficulty: null,
      source: 'apple_ads',
      message: 'Keyword popularity/difficulty are available in the Apple Search Ads dashboard. The API requires a campaign context for report data.',
    };
  } catch (err) {
    return {
      keyword,
      popularity: null,
      difficulty: null,
      source: 'error',
      message: err.message || 'Failed to fetch keyword metrics',
    };
  }
}
