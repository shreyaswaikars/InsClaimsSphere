const router = require('express').Router();
const { getDb } = require('../services/mongo');

// GET /api/decisions?outcome=&risk_band=&fraud_flagged=&human_review=&page=&limit=
router.get('/', async (req, res) => {
  try {
    const db = getDb();
    const { outcome, risk_band, fraud_flagged, human_review, page = 1, limit = 20 } = req.query;

    const matchStage = {};
    if (outcome) matchStage.outcome = outcome;
    if (fraud_flagged !== undefined) matchStage.fraud_flagged = fraud_flagged === 'true';
    if (human_review !== undefined) matchStage.requires_human_review = human_review === 'true';

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Join risk_assessments to get risk_band per claim
    const pipeline = [
      { $match: matchStage },
      { $sort: { created_at: -1 } },
      { $skip: skip },
      { $limit: parseInt(limit) },
      { $lookup: { from: 'risk_assessments', localField: 'claim_id', foreignField: 'claim_id', as: 'risk' } },
      { $addFields: { riskInfo: { $arrayElemAt: ['$risk', 0] } } },
      { $addFields: { risk_band: '$riskInfo.risk_band', risk_score: '$riskInfo.risk_score' } },
      { $project: { _id: 0, risk: 0, riskInfo: 0 } },
    ];
    if (risk_band) pipeline.splice(1, 0, { $lookup: { from: 'risk_assessments', localField: 'claim_id', foreignField: 'claim_id', as: '_risk' } },
      { $addFields: { _rb: { $arrayElemAt: ['$_risk.risk_band', 0] } } },
      { $match: { _rb: risk_band } },
      { $project: { _risk: 0, _rb: 0 } });

    const [decisions, total] = await Promise.all([
      db.collection('decision_log').aggregate(pipeline).toArray(),
      db.collection('decision_log').countDocuments(matchStage),
    ]);

    res.json({ decisions, total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    console.error('[decisions/list]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/decisions/stats
router.get('/stats', async (req, res) => {
  try {
    const db = getDb();
    const [outcomeStats, riskStats, avgConf] = await Promise.all([
      db.collection('decision_log').aggregate([
        { $group: { _id: '$outcome', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]).toArray(),
      db.collection('risk_assessments').aggregate([
        { $group: { _id: '$risk_band', count: { $sum: 1 } } }
      ]).toArray(),
      db.collection('decision_log').aggregate([
        { $group: { _id: null, avg: { $avg: '$confidence_score' }, total: { $sum: 1 } } }
      ]).toArray(),
    ]);
    res.json({
      byOutcome: outcomeStats.map(r => ({ outcome: r._id, count: r.count })),
      byRiskBand: riskStats.map(r => ({ risk_band: r._id, count: r.count })),
      avgConfidence: avgConf[0]?.avg || 0,
      total: avgConf[0]?.total || 0,
    });
  } catch (err) {
    console.error('[decisions/stats]', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
