const { classify } = require('../services/classifier.service');

async function classifyText(req, res, next) {
  try {
    const { text } = req.body || {};

    if (!text || typeof text !== 'string' || text.trim() === '') {
      return res.status(400).json({ error: 'Field "text" is required.' });
    }

    const result = await classify(text.trim());

    res.json({
      input: text,
      category: result.category,
      confidence: result.confidence,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { classifyText };
