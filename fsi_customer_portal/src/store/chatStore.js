import { create } from 'zustand';
import { portal, claims } from '../lib/api.js';

export const STEPS = {
  GREETING: 'GREETING',
  CUSTOMER_ID_INPUT: 'CUSTOMER_ID_INPUT',
  CUSTOMER_VERIFY: 'CUSTOMER_VERIFY',
  POLICY_SELECT: 'POLICY_SELECT',
  INCIDENT_TYPE: 'INCIDENT_TYPE',
  INCIDENT_DETAILS: 'INCIDENT_DETAILS',
  DOCUMENT_UPLOAD: 'DOCUMENT_UPLOAD',
  REVIEW: 'REVIEW',
  SUBMITTING: 'SUBMITTING',
  PROCESSING: 'PROCESSING',
  RESULT: 'RESULT',
  ERROR: 'ERROR',
};

const REQUIRED_DOCS = {
  Health:   ['claim_form', 'medical_report', 'id_document'],
  Property: ['claim_form', 'repair_estimate', 'photos', 'police_report'],
  Motor:    ['claim_form', 'repair_estimate', 'police_report'],
  Travel:   ['claim_form', 'id_document'],
  Life:     ['claim_form', 'id_document'],
  Mobile:   ['claim_form', 'id_document'],
};

let _msgId = 0;
const uid = () => `msg_${++_msgId}`;

function botMsg(content, extra = {}) {
  return { id: uid(), role: 'bot', type: 'text', content, ...extra };
}
function cardMsg(cardType, cardData) {
  return { id: uid(), role: 'bot', type: 'card', content: '', cardType, cardData };
}
function userMsg(content) {
  return { id: uid(), role: 'user', type: 'text', content };
}

export const useChatStore = create((set, get) => ({
  messages: [],
  step: STEPS.GREETING,
  customerId: '',
  customer: null,
  selectedPolicy: null,
  incidentType: '',
  incidentSeverity: '',
  claimAmount: '',
  description: '',
  policeReport: false,
  requiredDocs: [],
  pendingFiles: {},
  uploadedDocs: [],
  claimId: null,
  processingStatus: 0,
  decision: null,
  isTyping: false,
  inputMode: 'disabled',

  _addMsg(msg) {
    set(s => ({ messages: [...s.messages, msg] }));
  },

  _botDelay(msg, delay = 400) {
    set({ isTyping: true });
    return new Promise(resolve => setTimeout(() => {
      set(s => ({ isTyping: false, messages: [...s.messages, msg] }));
      resolve();
    }, delay));
  },

  async init() {
    if (get().step !== STEPS.GREETING) return;
    const { _botDelay } = get();
    await _botDelay(botMsg("Hello! I'm your InsClaimsSphere assistant. I'm here to help you file a new insurance claim."), 300);
    await _botDelay(botMsg("To get started, please enter your Customer ID (e.g. A00003822):"), 600);
    set({ step: STEPS.CUSTOMER_ID_INPUT, inputMode: 'text' });
  },

  async submitCustomerId(id) {
    const { _botDelay, _addMsg } = get();
    const trimmed = id.trim();
    if (!trimmed) return;
    _addMsg(userMsg(trimmed));
    set({ customerId: trimmed, inputMode: 'disabled', step: STEPS.CUSTOMER_VERIFY });
    await _botDelay(botMsg("Let me look that up for you..."), 300);
    try {
      const customer = await portal.getCustomer(trimmed);
      set({ customer });
      if (!customer.policies || customer.policies.length === 0) {
        await _botDelay(botMsg("I found your profile, but you don't have any active policies on file. Please contact support for assistance."), 400);
        set({ step: STEPS.ERROR });
        return;
      }
      await _botDelay(cardMsg('customer_verify', { customer }), 400);
    } catch (err) {
      if (err.response?.status === 404) {
        await _botDelay(botMsg("I couldn't find that Customer ID. Please double-check and try again."), 300);
        set({ step: STEPS.CUSTOMER_ID_INPUT, inputMode: 'text' });
      } else {
        await _botDelay(botMsg("Something went wrong looking up your account. Please try again later."), 300);
        set({ step: STEPS.ERROR });
      }
    }
  },

  async confirmCustomer() {
    const { customer, _botDelay } = get();
    const displayName = customer.name || `Customer ${customer.customer_id}`;
    await _botDelay(botMsg(`Great! Welcome, ${displayName}.`), 300);
    if (customer.policies.length === 1) {
      set({ selectedPolicy: customer.policies[0] });
      await _botDelay(botMsg(`I'll use your ${customer.policies[0].insurance_type} policy for this claim.`), 400);
      await _botDelay(cardMsg('incident_type', {}), 300);
      set({ step: STEPS.INCIDENT_TYPE });
    } else {
      await _botDelay(botMsg("Which policy would you like to file this claim under?"), 400);
      await _botDelay(cardMsg('policy_select', { policies: customer.policies }), 300);
      set({ step: STEPS.POLICY_SELECT });
    }
  },

  async selectPolicy(policy) {
    const { _botDelay } = get();
    set({ selectedPolicy: policy });
    await _botDelay(botMsg(`Got it — ${policy.insurance_type} policy selected.`), 300);
    await _botDelay(cardMsg('incident_type', {}), 300);
    set({ step: STEPS.INCIDENT_TYPE });
  },

  async selectIncidentType(type) {
    const { _botDelay } = get();
    set({ incidentType: type });
    await _botDelay(userMsg(type), 0);
    await _botDelay(botMsg(`You're filing a ${type} claim. Please provide some details about the incident:`), 400);
    await _botDelay(cardMsg('incident_details', {}), 300);
    set({ step: STEPS.INCIDENT_DETAILS });
  },

  async submitDetails({ severity, amount, description, policeReport }) {
    const { incidentType, _botDelay } = get();
    set({ incidentSeverity: severity, claimAmount: amount, description, policeReport });
    const docs = REQUIRED_DOCS[incidentType] || ['claim_form', 'id_document'];
    set({ requiredDocs: docs, pendingFiles: {} });
    await _botDelay(botMsg("Thank you. Now I'll need a few supporting documents."), 400);
    await _botDelay(cardMsg('document_upload', { requiredDocs: docs }), 300);
    set({ step: STEPS.DOCUMENT_UPLOAD });
  },

  setFile(docType, file) {
    set(s => ({ pendingFiles: { ...s.pendingFiles, [docType]: file } }));
  },

  async proceedToReview() {
    const { _botDelay, customerId, selectedPolicy, incidentType, incidentSeverity, claimAmount, description, policeReport, pendingFiles } = get();
    await _botDelay(botMsg("Here's a summary of your claim. Please review before submitting:"), 400);
    await _botDelay(cardMsg('claim_review', {
      customerId, policy: selectedPolicy, incidentType, incidentSeverity,
      claimAmount, description, policeReport, pendingFiles,
    }), 300);
    set({ step: STEPS.REVIEW });
  },

  async confirmSubmit() {
    const { _botDelay, customerId, selectedPolicy, incidentType, incidentSeverity, claimAmount, description, policeReport, pendingFiles } = get();
    set({ step: STEPS.SUBMITTING, processingStatus: 0 });
    await _botDelay(cardMsg('processing', { step: 0 }), 300);

    try {
      // Step 1: create claim
      const { claim_id } = await portal.createClaim({
        customer_id: customerId,
        policy_id: selectedPolicy.policy_id,
        incident_type: incidentType,
        incident_severity: incidentSeverity,
        claim_amount: parseFloat(claimAmount) || 0,
        description,
        police_report: policeReport ? 1 : 0,
      });
      set({ claimId: claim_id, processingStatus: 1 });
      get()._updateProcessingCard(1);

      // Step 2: upload documents
      for (const [docType, file] of Object.entries(pendingFiles)) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('document_type', docType);
        fd.append('file_name', file.name);
        await portal.uploadDocument(claim_id, fd);
      }

      // Step 3: trigger AI
      await claims.process(claim_id, { customer_id: customerId });
      set({ step: STEPS.PROCESSING, processingStatus: 2 });
      get()._updateProcessingCard(2);

      // Step 4: poll until done
      get()._pollDecision(claim_id);
    } catch (err) {
      console.error('[portal] submit error', err);
      await _botDelay(botMsg("Something went wrong while submitting your claim. Please try again or contact support."), 300);
      set({ step: STEPS.ERROR });
    }
  },

  _updateProcessingCard(stepIdx) {
    set(s => {
      const msgs = [...s.messages];
      let idx = -1;
      for (let i = msgs.length - 1; i >= 0; i--) { if (msgs[i].cardType === 'processing') { idx = i; break; } }
      if (idx !== -1) msgs[idx] = { ...msgs[idx], cardData: { step: stepIdx } };
      return { messages: msgs };
    });
  },

  async _pollDecision(claimId) {
    const poll = async () => {
      try {
        const job = await claims.jobStatus(claimId);
        if (job.status === 'completed' || job.status === 'failed') {
          get()._updateProcessingCard(3);
          await new Promise(r => setTimeout(r, 500));
          try {
            const dec = await claims.decision(claimId);
            set({ decision: dec, step: STEPS.RESULT });
            get()._addMsg(cardMsg('decision_result', { decision: dec }));
          } catch {
            get()._addMsg(botMsg("Your claim has been submitted and is under review. A specialist will follow up with you shortly."));
            set({ step: STEPS.RESULT });
          }
        } else {
          setTimeout(poll, 2000);
        }
      } catch {
        setTimeout(poll, 3000);
      }
    };
    setTimeout(poll, 2000);
  },

  goBack() {
    const { step } = get();
    if (step === STEPS.REVIEW) {
      set(s => {
        const msgs = s.messages.filter(m => m.cardType !== 'claim_review');
        return { messages: msgs, step: STEPS.DOCUMENT_UPLOAD };
      });
    }
  },

  restart() {
    set({
      messages: [],
      step: STEPS.GREETING,
      customerId: '',
      customer: null,
      selectedPolicy: null,
      incidentType: '',
      incidentSeverity: '',
      claimAmount: '',
      description: '',
      policeReport: false,
      requiredDocs: [],
      pendingFiles: {},
      uploadedDocs: [],
      claimId: null,
      processingStatus: 0,
      decision: null,
      isTyping: false,
      inputMode: 'disabled',
    });
    setTimeout(() => get().init(), 100);
  },
}));
