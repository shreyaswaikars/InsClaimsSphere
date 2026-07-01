const router = require('express').Router();
const multer = require('multer');
const { getDb } = require('../services/mongo');
const { randomUUID } = require('crypto');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// GET /api/portal/customers/:id
router.get('/customers/:id', async (req, res) => {
  try {
    const db = getDb();
    const customer = await db.collection('customer_profiles').findOne(
      { customer_id: req.params.id },
      { projection: { _id: 0, customer_id: 1, name: 1, age: 1 } }
    );
    if (!customer) return res.status(404).json({ error: 'Customer not found' });

    const policies = await db.collection('policies')
      .find({ customer_id: req.params.id, status: 'active' })
      .project({ _id: 0, policy_id: 1, insurance_type: 1, status: 1, coverage_amount: 1 })
      .toArray();

    res.json({ ...customer, policies });
  } catch (err) {
    console.error('[portal/customers]', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/portal/claims
router.post('/claims', async (req, res) => {
  try {
    const db = getDb();
    const { customer_id, policy_id, incident_type, incident_severity, claim_amount, description, police_report } = req.body;
    if (!customer_id || !policy_id || !incident_type) {
      return res.status(400).json({ error: 'customer_id, policy_id, incident_type are required' });
    }
    const claim_id = randomUUID();
    const created_at = new Date();
    await db.collection('claims').insertOne({
      claim_id,
      customer_id,
      policy_id,
      incident_type,
      incident_severity: incident_severity || 'Minor Loss',
      claim_amount: parseFloat(claim_amount) || 0,
      description: description || '',
      police_report: Boolean(police_report),
      status: 'A',
      fraud_flag: false,
      created_at,
    });
    res.json({ claim_id, created_at });
  } catch (err) {
    console.error('[portal/claims/create]', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/portal/claims/:id/documents
router.post('/claims/:id/documents', upload.single('file'), async (req, res) => {
  try {
    const db = getDb();
    const { document_type, file_name } = req.body;
    const created_at = new Date();
    await db.collection('claim_documents').insertOne({
      claim_id: req.params.id,
      document_type: document_type || 'other',
      file_name: file_name || req.file?.originalname || 'document',
      created_at,
    });
    res.json({ ok: true, document_type, file_name });
  } catch (err) {
    console.error('[portal/documents]', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
