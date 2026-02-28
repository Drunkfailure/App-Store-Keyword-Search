import { Router } from 'express';
import { searchApps } from '../services/itunes.js';
import { scrapeAppPage } from '../services/scraper.js';

const router = Router();

/**
 * GET /api/apps/search?keyword=...&country=US&limit=50
 * Search App Store for top apps by keyword (iTunes Search API).
 */
router.get('/search', async (req, res) => {
  try {
    const keyword = (req.query.keyword || '').trim();
    if (!keyword) {
      return res.status(400).json({ error: 'Query param "keyword" is required' });
    }
    const country = (req.query.country || 'US').toUpperCase().slice(0, 2);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const data = await searchApps(keyword, country, limit);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/apps/:appId/keywords?country=us
 * Scrape app store page and return extracted "keywords" (subtitle, description, category words).
 */
router.get('/:appId/keywords', async (req, res) => {
  try {
    const appId = req.params.appId?.trim();
    if (!appId) return res.status(400).json({ error: 'App ID is required' });
    const country = (req.query.country || 'us').toLowerCase().slice(0, 2);
    const data = await scrapeAppPage(appId, country);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
