const express = require('express');
const router = express.Router();
const { analyzeChannel, KNOWN_BENCHMARKS } = require('../services/safetyAnalyzer');

// GET /api/safety/benchmarks - Returns popular benchmark audits
router.get('/benchmarks', (req, res) => {
  res.json({
    success: true,
    channels: Object.values(KNOWN_BENCHMARKS)
  });
});

// POST /api/safety/analyze - Analyzes a YouTube channel or query
router.post('/analyze', async (req, res) => {
  try {
    const { query } = req.body;
    if (!query || typeof query !== 'string' || !query.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a channel name, @handle, or YouTube URL to analyze.'
      });
    }

    const audit = await analyzeChannel(query.trim());
    return res.json({
      success: true,
      channel: audit
    });
  } catch (err) {
    console.error('Safety analyze error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to analyze channel safety. Please try again.'
    });
  }
});

module.exports = router;
