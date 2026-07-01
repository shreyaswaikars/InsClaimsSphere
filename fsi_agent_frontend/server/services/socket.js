const { getDb } = require('./mongo');

function initChangeStream(io) {
  const db = getDb();

  // Watch new claims
  const claimStream = db.collection('claims').watch([
    { $match: { operationType: 'insert' } }
  ]);
  claimStream.on('change', change => {
    const doc = change.fullDocument;
    io.emit('new_claim', {
      claim_id: doc.claim_id,
      customer_id: doc.customer_id,
      claim_amount: doc.claim_amount,
      incident_type: doc.incident_type,
      incident_severity: doc.incident_severity,
      status: doc.status,
      timestamp: new Date().toISOString(),
    });
    console.log('[WS] new_claim emitted:', doc.claim_id);
  });
  claimStream.on('error', err => console.error('[WS] claims stream error:', err.message));

  // Watch new decisions
  const decisionStream = db.collection('decision_log').watch([
    { $match: { operationType: 'insert' } }
  ]);
  decisionStream.on('change', change => {
    const doc = change.fullDocument;
    io.emit('new_decision', {
      decision_id: doc.decision_id,
      claim_id: doc.claim_id,
      customer_id: doc.customer_id,
      outcome: doc.outcome,
      confidence_score: doc.confidence_score,
      risk_band: doc.risk_band,
      fraud_flagged: doc.fraud_flagged,
      compliance_status: doc.compliance_status,
      created_at: doc.created_at,
    });
    console.log('[WS] new_decision emitted:', doc.decision_id);
  });
  decisionStream.on('error', err => console.error('[WS] decision stream error:', err.message));

  console.log('[WS] Change streams active');
}

module.exports = { initChangeStream };
