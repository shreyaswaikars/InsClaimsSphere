const router = require('express').Router();
const { getDb } = require('../services/mongo');

// GET /api/customers?page=&limit=
router.get('/', async (req, res) => {
  try {
    const db = getDb();
    const { page = 1, limit = 20, search } = req.query;
    const filter = search ? { customer_id: { $regex: search, $options: 'i' } } : {};
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [customers, total] = await Promise.all([
      db.collection('customer_profiles').aggregate([
        { $match: filter },
        { $skip: skip },
        { $limit: parseInt(limit) },
        { $lookup: { from: 'policies', localField: 'customer_id', foreignField: 'customer_id', as: 'policies' } },
        { $lookup: { from: 'claims', localField: 'customer_id', foreignField: 'customer_id', as: 'claims' } },
        { $addFields: {
            total_claims: { $size: '$claims' },
            active_policies: {
              $size: { $filter: { input: '$policies', as: 'p', cond: { $eq: ['$$p.status', 'active'] } } }
            },
            avg_claim_amount: { $avg: '$claims.claim_amount' },
            fraud_claims: {
              $size: { $filter: { input: '$claims', as: 'c', cond: { $eq: ['$$c.fraud_flag', true] } } }
            }
        }},
        { $project: { _id: 0, claims: 0, policies: 0 } }
      ]).toArray(),
      db.collection('customer_profiles').countDocuments(filter),
    ]);

    res.json({ customers, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error('[customers/list]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/customers/:id
router.get('/:id', async (req, res) => {
  try {
    const db = getDb();
    const customerId = req.params.id;
    const pipeline = [
      { $match: { customer_id: customerId } },
      { $lookup: { from: 'policies', localField: 'customer_id', foreignField: 'customer_id', as: 'policies' } },
      { $lookup: { from: 'claims', localField: 'customer_id', foreignField: 'customer_id', as: 'claims' } },
      { $lookup: {
          from: 'customer_interactions',
          let: { cid: '$customer_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$customer_id', '$$cid'] } } },
            { $sort: { created_at: -1 } },
            { $limit: 5 }
          ],
          as: 'recent_interactions'
      }},
      { $lookup: { from: 'risk_assessments', localField: 'customer_id', foreignField: 'customer_id', as: 'risk_assessments' } },
      { $addFields: {
          total_claims: { $size: '$claims' },
          active_policies: {
            $size: { $filter: { input: '$policies', as: 'p', cond: { $eq: ['$$p.status', 'active'] } } }
          },
          avg_claim_amount: { $avg: '$claims.claim_amount' },
          fraud_claims: {
            $size: { $filter: { input: '$claims', as: 'c', cond: { $eq: ['$$c.fraud_flag', true] } } }
          }
      }},
      { $project: { _id: 0 } }
    ];
    const [customer] = await db.collection('customer_profiles').aggregate(pipeline).toArray();
    if (!customer) return res.status(404).json({ error: 'Customer not found' });
    res.json(customer);
  } catch (err) {
    console.error('[customers/detail]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/customers/:id/memory
router.get('/:id/memory', async (req, res) => {
  try {
    const db = getDb();
    const memories = await db.collection('agent_memory')
      .find({ customer_id: req.params.id }, { projection: { _id: 0, embedding: 0 } })
      .sort({ created_at: -1 })
      .limit(10)
      .toArray();
    res.json(memories);
  } catch (err) {
    console.error('[customers/memory]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/customers/:id/decisions
router.get('/:id/decisions', async (req, res) => {
  try {
    const db = getDb();
    const decisions = await db.collection('decision_log')
      .find({ customer_id: req.params.id }, { projection: { _id: 0 } })
      .sort({ created_at: -1 })
      .limit(20)
      .toArray();
    res.json(decisions);
  } catch (err) {
    console.error('[customers/decisions]', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
