const router = require('express').Router();
const { getDb } = require('../services/mongo');

const CLAIM_STATUS_LABELS = { A: 'Active', D: 'Declined' };

// GET /api/dashboard/summary
router.get('/summary', async (req, res) => {
  try {
    const db = getDb();

    const [totalClaims, approvedClaims, fraudClaims, activeClaims,
           outcomeSummary, riskLeaderboard, recentDecisions] = await Promise.all([
      db.collection('claims').countDocuments(),
      db.collection('decision_log').countDocuments({ outcome: { $in: ['approved', 'auto_approve'] } }),
      db.collection('decision_log').countDocuments({ fraud_flagged: true }),
      db.collection('claims').countDocuments({ status: 'A' }),

      // Outcome breakdown from decision_log
      db.collection('decision_log').aggregate([
        { $group: { _id: '$outcome', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]).toArray(),

      // Top 5 risk leaderboard
      db.collection('risk_assessments').aggregate([
        { $match: { risk_band: 'high' } },
        { $sort: { risk_score: -1 } },
        { $limit: 5 },
        { $lookup: { from: 'claims', localField: 'claim_id', foreignField: 'claim_id', as: 'claim' } },
        { $addFields: { claim: { $arrayElemAt: ['$claim', 0] } } },
        { $project: { _id: 0, claim_id: 1, customer_id: 1, risk_score: 1, risk_band: 1,
            'claim.claim_amount': 1, 'claim.incident_type': 1, 'claim.incident_severity': 1 } }
      ]).toArray(),

      // Recent 10 decisions
      db.collection('decision_log').find({}, {
        projection: { _id: 0, decision_id: 1, claim_id: 1, customer_id: 1, outcome: 1,
          confidence_score: 1, risk_score: 1, fraud_flagged: 1,
          requires_human_review: 1, created_at: 1 }
      }).sort({ created_at: -1 }).limit(10).toArray(),
    ]);

    // Claims by status breakdown (map single-letter codes to labels)
    const statusBreakdown = await db.collection('claims').aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]).toArray();

    // Risk band breakdown
    const riskBreakdown = await db.collection('risk_assessments').aggregate([
      { $group: { _id: '$risk_band', count: { $sum: 1 } } }
    ]).toArray();

    const totalDecisions = await db.collection('decision_log').countDocuments();
    const approvalRate = totalDecisions > 0 ? ((approvedClaims / totalDecisions) * 100).toFixed(1) : 0;

    const avgConfidence = await db.collection('decision_log').aggregate([
      { $group: { _id: null, avg: { $avg: '$confidence_score' } } }
    ]).toArray();

    // Build outcome summary as compliance-style summary (PASS=approved, FAIL=fraud+rejected)
    const outcomeMap = {};
    outcomeSummary.forEach(r => { outcomeMap[r._id] = r.count; });

    res.json({
      kpis: {
        totalClaims,
        activeClaims,
        fraudFlagged: fraudClaims,
        approvalRate: parseFloat(approvalRate),
        avgConfidence: avgConfidence[0]?.avg ? parseFloat((avgConfidence[0].avg * 100).toFixed(1)) : 0,
        totalDecisions,
      },
      statusBreakdown: statusBreakdown.map(s => ({
        name: CLAIM_STATUS_LABELS[s._id] || s._id || 'Unknown',
        value: s.count,
      })),
      outcomeSummary: outcomeSummary.map(r => ({ name: r._id, value: r.count })),
      riskBreakdown: riskBreakdown.map(r => ({ name: r._id, value: r.count })),
      riskLeaderboard,
      recentDecisions,
    });
  } catch (err) {
    console.error('[dashboard/summary]', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
