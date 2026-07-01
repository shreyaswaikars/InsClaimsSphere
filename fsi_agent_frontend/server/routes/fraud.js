const router = require('express').Router();
const { getDb } = require('../services/mongo');

// GET /api/fraud/analytics
router.get('/analytics', async (req, res) => {
  try {
    const db = getDb();
    const analytics = await db.collection('claims').aggregate([
      { $group: {
          _id: '$customer_id',
          total_claims: { $sum: 1 },
          fraud_claims: { $sum: { $cond: [{ $eq: ['$fraud_flag', true] }, 1, 0] } },
          avg_claim_amount: { $avg: '$claim_amount' },
          max_claim_amount: { $max: '$claim_amount' },
          incident_types: { $addToSet: '$incident_type' },
          severities: { $addToSet: '$incident_severity' },
      }},
      { $addFields: {
          fraud_rate: {
            $round: [{ $divide: ['$fraud_claims', { $max: ['$total_claims', 1] }] }, 2]
          }
      }},
      { $match: { fraud_claims: { $gt: 0 } } },
      { $sort: { fraud_rate: -1 } },
      { $limit: 50 },
      { $project: { _id: 0, customer_id: '$_id', total_claims: 1, fraud_claims: 1,
          avg_claim_amount: 1, max_claim_amount: 1, incident_types: 1, fraud_rate: 1 } }
    ]).toArray();

    res.json(analytics);
  } catch (err) {
    console.error('[fraud/analytics]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/fraud/leaderboard
router.get('/leaderboard', async (req, res) => {
  try {
    const db = getDb();
    const limit = parseInt(req.query.limit) || 10;
    const leaderboard = await db.collection('risk_assessments').aggregate([
      { $match: { risk_band: 'high' } },
      { $sort: { risk_score: -1 } },
      { $limit: limit },
      { $lookup: { from: 'claims', localField: 'claim_id', foreignField: 'claim_id', as: 'claim' } },
      { $addFields: { claim: { $arrayElemAt: ['$claim', 0] } } },
      { $project: { _id: 0, claim_id: 1, customer_id: 1, risk_score: 1, risk_band: 1,
          risk_factors: 1, llm_narrative: 1,
          'claim.claim_amount': 1, 'claim.incident_type': 1, 'claim.incident_severity': 1, 'claim.fraud_flag': 1 } }
    ]).toArray();

    res.json(leaderboard);
  } catch (err) {
    console.error('[fraud/leaderboard]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/fraud/cases
router.get('/cases', async (req, res) => {
  try {
    const db = getDb();
    const cases = await db.collection('fraud_cases').aggregate([
      { $lookup: { from: 'claims', localField: 'claim_id', foreignField: 'claim_id', as: 'claim' } },
      { $addFields: { claim: { $arrayElemAt: ['$claim', 0] } } },
      { $project: { _id: 0, embedding: 0 } },
      { $sort: { risk_score: -1 } },
      { $limit: 50 }
    ]).toArray();
    res.json(cases);
  } catch (err) {
    console.error('[fraud/cases]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/fraud/by-incident-type
router.get('/by-incident-type', async (req, res) => {
  try {
    const db = getDb();
    const data = await db.collection('claims').aggregate([
      { $group: {
          _id: '$incident_type',
          total: { $sum: 1 },
          fraud: { $sum: { $cond: [{ $eq: ['$fraud_flag', true] }, 1, 0] } }
      }},
      { $addFields: {
          fraud_rate: { $round: [{ $divide: ['$fraud', { $max: ['$total', 1] }] }, 2] }
      }},
      { $project: { _id: 0, incident_type: '$_id', total: 1, fraud: 1, fraud_rate: 1 } },
      { $sort: { fraud_rate: -1 } }
    ]).toArray();
    res.json(data);
  } catch (err) {
    console.error('[fraud/by-incident-type]', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
