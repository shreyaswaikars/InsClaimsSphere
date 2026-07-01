const router = require('express').Router();
const { getDb } = require('../services/mongo');
const { runOrchestrator, getJobStatus } = require('../services/python-bridge');

// GET /api/claims?status=&page=&limit=
router.get('/', async (req, res) => {
  try {
    const db = getDb();
    const { status, incident_type, fraud_flag, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (incident_type) filter.incident_type = incident_type;
    if (fraud_flag !== undefined) filter.fraud_flag = fraud_flag === 'true';

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [claims, total] = await Promise.all([
      db.collection('claims').aggregate([
        { $match: filter },
        { $sort: { _id: -1 } },
        { $skip: skip },
        { $limit: parseInt(limit) },
        { $lookup: { from: 'decision_log', localField: 'claim_id', foreignField: 'claim_id', as: 'decisions' } },
        { $lookup: { from: 'risk_assessments', localField: 'claim_id', foreignField: 'claim_id', as: 'risk' } },
        { $addFields: {
            latestDecision: { $arrayElemAt: [{ $sortArray: { input: '$decisions', sortBy: { created_at: -1 } } }, 0] },
            riskAssessment: { $arrayElemAt: ['$risk', 0] }
        }},
        { $project: { _id: 0, claim_id: 1, customer_id: 1, policy_id: 1, claim_amount: 1,
            incident_type: 1, incident_severity: 1, status: 1, fraud_flag: 1, police_report: 1,
            'latestDecision.outcome': 1, 'latestDecision.confidence_score': 1, 'latestDecision.risk_band': 1,
            'riskAssessment.risk_score': 1, 'riskAssessment.risk_band': 1 } }
      ]).toArray(),
      db.collection('claims').countDocuments(filter),
    ]);

    res.json({ claims, total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    console.error('[claims/list]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/claims/:id
router.get('/:id', async (req, res) => {
  try {
    const db = getDb();
    const claimId = req.params.id;
    const pipeline = [
      { $match: { claim_id: claimId } },
      { $lookup: { from: 'policies', localField: 'policy_id', foreignField: 'policy_id', as: 'policy' } },
      { $lookup: { from: 'claim_documents', localField: 'claim_id', foreignField: 'claim_id', as: 'documents' } },
      { $lookup: { from: 'fraud_cases', localField: 'claim_id', foreignField: 'claim_id', as: 'fraud_case' } },
      { $lookup: { from: 'risk_assessments', localField: 'claim_id', foreignField: 'claim_id', as: 'risk_assessment' } },
      { $lookup: { from: 'investigation_notes', localField: 'claim_id', foreignField: 'claim_id', as: 'investigation_notes' } },
      { $lookup: { from: 'customer_profiles', localField: 'customer_id', foreignField: 'customer_id', as: 'customer' } },
      { $addFields: {
          policy: { $arrayElemAt: ['$policy', 0] },
          fraud_case: { $arrayElemAt: ['$fraud_case', 0] },
          risk_assessment: { $arrayElemAt: ['$risk_assessment', 0] },
          customer: { $arrayElemAt: ['$customer', 0] },
          doc_count: { $size: '$documents' },
          doc_types_submitted: '$documents.document_type',
      }},
      { $project: { _id: 0 } }
    ];
    const [claim] = await db.collection('claims').aggregate(pipeline).toArray();
    if (!claim) return res.status(404).json({ error: 'Claim not found' });
    res.json(claim);
  } catch (err) {
    console.error('[claims/detail]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/claims/:id/decision
router.get('/:id/decision', async (req, res) => {
  try {
    const db = getDb();
    const decision = await db.collection('decision_log')
      .find({ claim_id: req.params.id }, { projection: { _id: 0 } })
      .sort({ created_at: -1 }).limit(1).toArray();

    const handoffs = await db.collection('agent_handoffs')
      .find({ claim_id: req.params.id }, { projection: { _id: 0 } })
      .sort({ timestamp: 1 }).toArray();

    res.json({ decision: decision[0] || null, handoffs });
  } catch (err) {
    console.error('[claims/decision]', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/claims/:id/process
router.post('/:id/process', async (req, res) => {
  try {
    const db = getDb();
    const claimId = req.params.id;
    const claim = await db.collection('claims').findOne({ claim_id: claimId }, { projection: { customer_id: 1 } });
    if (!claim) return res.status(404).json({ error: 'Claim not found' });

    const result = runOrchestrator(claim.customer_id, claimId);
    res.json({ ...result, claimId, customerId: claim.customer_id });
  } catch (err) {
    console.error('[claims/process]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/claims/:id/job-status
router.get('/:id/job-status', (req, res) => {
  const job = getJobStatus(req.params.id);
  if (!job) return res.json({ status: 'not_started' });
  res.json(job);
});

module.exports = router;
