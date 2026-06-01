import axios from 'axios';
const BASE = '/api';

export const api = {
  getCards:        ()           => axios.get(`${BASE}/cards`),
  getCard:         (id)         => axios.get(`${BASE}/cards/${id}`),
  createCard:      (data)       => axios.post(`${BASE}/cards`, data),
  updateCard:      (id, data)   => axios.put(`${BASE}/cards/${id}`, data),
  deleteCard:      (id)         => axios.delete(`${BASE}/cards/${id}`),
  moveCard:        (id, col)    => axios.post(`${BASE}/cards/${id}/move`, { column_name: col }),
  logMetric:       (id, key, value, step) => axios.post(`${BASE}/cards/${id}/log-metric`, { key, value, step }),
  getColumns:      ()           => axios.get(`${BASE}/columns`),
  getWipLimits:    ()           => axios.get(`${BASE}/wip-limits`),
  setWipLimits:    (data)       => axios.put(`${BASE}/wip-limits`, data),
  getSummary:      ()           => axios.get(`${BASE}/metrics/summary`),
  getCycleTime:    ()           => axios.get(`${BASE}/metrics/cycle-time`),
  getThroughput:   ()           => axios.get(`${BASE}/metrics/throughput`),
  getViolations:   ()           => axios.get(`${BASE}/metrics/wip-violations`),
  getMlflowRuns:   ()           => axios.get(`${BASE}/metrics/mlflow-runs`),
  getReproducibility: ()        => axios.get(`${BASE}/metrics/reproducibility`),
};
