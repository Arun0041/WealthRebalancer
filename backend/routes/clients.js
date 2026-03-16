import express from 'express';
import Client from '../models/Client.js';
import ClientHolding from '../models/ClientHolding.js';
import ModelFund from '../models/ModelFund.js';
import RebalanceSession from '../models/RebalanceSession.js';
import RebalanceItem from '../models/RebalanceItem.js';

const router = express.Router();

// GET /api/clients — list all clients
router.get('/', async (_req, res) => {
  try {
    const clients = await Client.find({}).select('client_id client_name total_invested');
    res.json(clients);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/clients/:id — single client
router.get('/:id', async (req, res) => {
  try {
    const client = await Client.findOne({ client_id: req.params.id });
    if (!client) return res.status(404).json({ error: 'Client not found' });
    res.json(client);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/clients/:id/holdings — all holdings for a client
router.get('/:id/holdings', async (req, res) => {
  try {
    const holdings = await ClientHolding.find({ client_id: req.params.id });
    const totalValue = holdings.reduce((sum, h) => sum + h.current_value, 0);
    res.json({ holdings, totalValue });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/clients/:id/rebalance — compute full rebalancing analysis
router.get('/:id/rebalance', async (req, res) => {
  try {
    const holdings   = await ClientHolding.find({ client_id: req.params.id });
    const modelFunds = await ModelFund.find({});

    const totalValue = holdings.reduce((sum, h) => sum + h.current_value, 0);

    const holdingMap  = Object.fromEntries(holdings.map(h => [h.fund_id, h]));
    const modelFundIds = new Set(modelFunds.map(f => f.fund_id));

    const results = [];

    // 1) Model funds
    for (const mf of modelFunds) {
      const holding      = holdingMap[mf.fund_id];
      const currentValue = holding ? holding.current_value : 0;
      const currentPct   = totalValue > 0 ? (currentValue / totalValue) * 100 : 0;
      const targetPct    = mf.allocation_pct;
      const drift        = targetPct - currentPct;
      const amountDiff   = (drift / 100) * totalValue;

      let action = 'HOLD';
      if (Math.abs(amountDiff) >= 1) action = amountDiff > 0 ? 'BUY' : 'SELL';

      const postRebalanceValue = currentValue + amountDiff;
      const postRebalancePct   = (postRebalanceValue / totalValue) * 100;

      results.push({
        fund_id:            mf.fund_id,
        fund_name:          mf.fund_name,
        asset_class:        mf.asset_class,
        is_model_fund:      true,
        current_value:      currentValue,
        current_pct:        parseFloat(currentPct.toFixed(2)),
        target_pct:         targetPct,
        drift:              parseFloat(drift.toFixed(2)),
        action,
        amount:             parseFloat(Math.abs(amountDiff).toFixed(2)),
        post_rebalance_pct: parseFloat(postRebalancePct.toFixed(2)),
      });
    }

    // 2) Off-plan holdings
    for (const h of holdings) {
      if (!modelFundIds.has(h.fund_id)) {
        const currentPct = totalValue > 0 ? (h.current_value / totalValue) * 100 : 0;
        results.push({
          fund_id:            h.fund_id,
          fund_name:          h.fund_name,
          asset_class:        null,
          is_model_fund:      false,
          current_value:      h.current_value,
          current_pct:        parseFloat(currentPct.toFixed(2)),
          target_pct:         null,
          drift:              null,
          action:             'REVIEW',
          amount:             h.current_value,
          post_rebalance_pct: null,
        });
      }
    }

    const totalToBuy   = results.filter(r => r.action === 'BUY').reduce((s, r) => s + r.amount, 0);
    const totalToSell  = results.filter(r => r.action === 'SELL').reduce((s, r) => s + r.amount, 0);
    const netCashNeeded = totalToBuy - totalToSell;

    res.json({
      client_id:            req.params.id,
      total_portfolio_value: totalValue,
      total_to_buy:          parseFloat(totalToBuy.toFixed(2)),
      total_to_sell:         parseFloat(totalToSell.toFixed(2)),
      net_cash_needed:       parseFloat(netCashNeeded.toFixed(2)),
      funds:                 results,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/clients/:id/rebalance/save
router.post('/:id/rebalance/save', async (req, res) => {
  try {
    const { total_portfolio_value, total_to_buy, total_to_sell, net_cash_needed, funds } = req.body;

    const session = await RebalanceSession.create({
      client_id:       req.params.id,
      portfolio_value: total_portfolio_value,
      total_to_buy,
      total_to_sell,
      net_cash_needed,
      status:          'PENDING',
    });

    await RebalanceItem.insertMany(
      funds.map(f => ({
        session_id:         session._id,
        fund_id:            f.fund_id,
        fund_name:          f.fund_name,
        action:             f.action,
        amount:             f.amount,
        current_pct:        f.current_pct,
        target_pct:         f.target_pct,
        post_rebalance_pct: f.post_rebalance_pct,
        is_model_fund:      f.is_model_fund,
      }))
    );

    res.status(201).json({ message: 'Rebalancing saved', session_id: session._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/clients/:id/history
router.get('/:id/history', async (req, res) => {
  try {
    const sessions = await RebalanceSession.find({ client_id: req.params.id }).sort({ createdAt: -1 });
    const result   = await Promise.all(
      sessions.map(async s => {
        const items = await RebalanceItem.find({ session_id: s._id });
        return { ...s.toObject(), items };
      })
    );
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/clients/:id/history/:sessionId/status
router.patch('/:id/history/:sessionId/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['PENDING', 'APPLIED', 'DISMISSED'].includes(status))
      return res.status(400).json({ error: 'Invalid status' });

    const session = await RebalanceSession.findByIdAndUpdate(
      req.params.sessionId,
      { status },
      { new: true }
    );
    if (!session) return res.status(404).json({ error: 'Session not found' });
    res.json(session);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;