import { Router } from 'express';
import { getKeywordMetrics } from '../services/appleAds.js';

const router = Router();

/**
 * GET /api/keywords/:keyword
 * Returns popularity/difficulty for a keyword (from Apple Search Ads when configured).
 */
router.get('/:keyword', async (req, res) => {
  try {
    const keyword = decodeURIComponent(req.params.keyword?.trim() || '');
    if (!keyword) {
      return res.status(400).json({ error: 'Keyword is required' });
    }
    const data = await getKeywordMetrics(keyword);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
