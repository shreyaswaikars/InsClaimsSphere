import axios from 'axios';

const http = axios.create({ baseURL: '/api' });

export const portal = {
  getCustomer: (id) => http.get(`/portal/customers/${id}`).then(r => r.data),
  createClaim: (body) => http.post('/portal/claims', body).then(r => r.data),
  uploadDocument: (claimId, formData) =>
    http.post(`/portal/claims/${claimId}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(r => r.data),
};

export const claims = {
  process: (claimId, body) => http.post(`/claims/${claimId}/process`, body).then(r => r.data),
  jobStatus: (claimId) => http.get(`/claims/${claimId}/job-status`).then(r => r.data),
  decision: (claimId) => http.get(`/claims/${claimId}/decision`).then(r => r.data),
};
