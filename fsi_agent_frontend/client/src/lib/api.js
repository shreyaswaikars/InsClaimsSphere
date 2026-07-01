import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export const dashboard = {
  summary: () => api.get('/dashboard/summary').then(r => r.data),
};

export const claims = {
  list: (params) => api.get('/claims', { params }).then(r => r.data),
  get: (id) => api.get(`/claims/${id}`).then(r => r.data),
  decision: (id) => api.get(`/claims/${id}/decision`).then(r => r.data),
  process: (id) => api.post(`/claims/${id}/process`).then(r => r.data),
  jobStatus: (id) => api.get(`/claims/${id}/job-status`).then(r => r.data),
};

export const customers = {
  list: (params) => api.get('/customers', { params }).then(r => r.data),
  get: (id) => api.get(`/customers/${id}`).then(r => r.data),
  memory: (id) => api.get(`/customers/${id}/memory`).then(r => r.data),
  decisions: (id) => api.get(`/customers/${id}/decisions`).then(r => r.data),
};

export const fraud = {
  analytics: () => api.get('/fraud/analytics').then(r => r.data),
  leaderboard: (limit) => api.get('/fraud/leaderboard', { params: { limit } }).then(r => r.data),
  cases: () => api.get('/fraud/cases').then(r => r.data),
  byIncidentType: () => api.get('/fraud/by-incident-type').then(r => r.data),
};

export const compliance = {
  summary: () => api.get('/compliance/summary').then(r => r.data),
  rules: () => api.get('/compliance/rules').then(r => r.data),
  auditLogs: (params) => api.get('/compliance/audit-logs', { params }).then(r => r.data),
};

export const decisions = {
  list: (params) => api.get('/decisions', { params }).then(r => r.data),
  stats: () => api.get('/decisions/stats').then(r => r.data),
};
