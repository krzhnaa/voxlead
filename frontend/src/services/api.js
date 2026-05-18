import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: BASE,
  headers: { 'Content-Type': 'application/json' }
})

// ── LEADS ──────────────────────────────────────────
export const getLeads = () => api.get('/leads/')
export const getLead = (id) => api.get(`/leads/${id}`)
export const createLead = (data) => api.post('/leads/', data)
export const updateLead = (id, data) => api.put(`/leads/${id}`, data)
export const deleteLead = (id) => api.delete(`/leads/${id}`)
export const getLeadsByStatus = (status) => api.get(`/leads/status/${status}`)

// ── CALLS ──────────────────────────────────────────
export const initiateCall = (data) => api.post('/calls/initiate', data)
export const getCallLogs = (leadId) => api.get(`/calls/logs/${leadId}`)
export const getLiveCalls = () => api.get('/calls/live')

// ── DASHBOARD ──────────────────────────────────────
export const getDashboardStats = () => api.get('/dashboard/stats')
export const getAllCalls = () => api.get('/dashboard/calls')

// ── CAMPAIGNS ──────────────────────────────────────
export const getCampaigns = () => api.get('/campaigns/')
export const createCampaign = (data) => api.post('/campaigns/', data)
export const addLeadsToCampaign = (id, leadIds) =>
  api.post(`/campaigns/${id}/leads`, { lead_ids: leadIds })
export const launchCampaign = (id) => api.post(`/campaigns/${id}/launch`)
export const getCampaignStats = (id) => api.get(`/campaigns/${id}/stats`)

export default api