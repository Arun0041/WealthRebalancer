import express from 'express';
import ModelFund from '../models/ModelFund.js';

const router = express.Router();

// GET /api/model-funds
router.get('/', async (_req, res) => {
  try {
    const funds = await ModelFund.find({}).sort({ fund_id: 1 });
    res.json(funds);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/model-funds — update allocations (must sum to 100)
router.put('/', async (req, res) => {
  try {
    const updates = req.body;
    if (!Array.isArray(updates) || updates.length === 0)
      return res.status(400).json({ error: 'Body must be a non-empty array' });

    const total = updates.reduce((sum, u) => sum + (parseFloat(u.allocation_pct) || 0), 0);
    if (Math.round(total) !== 100)
      return res.status(400).json({ error: `Allocations must sum to 100%. Current: ${total.toFixed(1)}%` });

    await Promise.all(
      updates.map(u =>
        ModelFund.findOneAndUpdate(
          { fund_id: u.fund_id },
          { allocation_pct: parseFloat(u.allocation_pct) },
          { new: true }
        )
      )
    );

    const updated = await ModelFund.find({}).sort({ fund_id: 1 });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;