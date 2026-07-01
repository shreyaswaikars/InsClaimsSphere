const router = require('express').Router();
const { getDb } = require('../services/mongo');

// GET /api/compliance/summary
router.get('/summary', async (req, res) => {
  try {
    const db = getDb();
    const [outcomeSummary, topOutcomes, ruleBreakdown] = await Promise.all([
      // Outcome breakdown across all decisions
      db.collection('decision_log').aggregate([
        { $group: { _id: '$outcome', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]).toArray(),

      // Audit log action breakdown
      db.collection('audit_logs').aggregate([
        { $group: { _id: '$action', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]).toArray(),

      // Top violated rules from compliance_rules joined against decisions flagged for fraud/escalated
      db.collection('compliance_rules')
        .find({ active: true }, { projection: { _id: 0, rule_code: 1, category: 1, severity: 1 } })
        .toArray(),
    ]);

    const summary = {};
    outcomeSummary.forEach(r => { summary[r._id] = r.count; });

    res.json({
      summary,
      actionBreakdown: topOutcomes.map(r => ({ action: r._id, count: r.count })),
      ruleBreakdown: ruleBreakdown.map(r => ({ rule: r.rule_code, count: 0, ...r })),
    });
  } catch (err) {
    console.error('[compliance/summary]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/compliance/rules
router.get('/rules', async (req, res) => {
  try {
    const db = getDb();
    const rules = await db.collection('compliance_rules')
      .find({}, { projection: { _id: 0 } })
      .sort({ severity: 1 })
      .toArray();
    res.json(rules);
  } catch (err) {
    console.error('[compliance/rules]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/compliance/audit-logs?outcome=&action=&page=&limit=
router.get('/audit-logs', async (req, res) => {
  try {
    const db = getDb();
    const { outcome, action, claim_id, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (outcome) filter.outcome = outcome;
    if (action) filter.action = action;
    if (claim_id) filter.claim_id = claim_id;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [logs, total] = await Promise.all([
      db.collection('audit_logs')
        .find(filter, { projection: { _id: 0 } })
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .toArray(),
      db.collection('audit_logs').countDocuments(filter),
    ]);
    res.json({ logs, total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    console.error('[compliance/audit-logs]', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
