import { useState, useEffect } from 'react'
import { Plus, Play, BarChart2, Users, X, Check } from 'lucide-react'
import { getCampaigns, createCampaign, getLeads, addLeadsToCampaign, launchCampaign, getCampaignStats } from '../services/api'

export default function Campaigns() {
  const [campaigns, setCampaigns] = useState([])
  const [leads, setLeads] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [selectedCampaign, setSelectedCampaign] = useState(null)
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [launching, setLaunching] = useState(null)
  const [selectedLeads, setSelectedLeads] = useState([])
  const [form, setForm] = useState({ name: '', personality: 'consultative', schedule_start: '09:00', schedule_end: '18:00' })

  const load = async () => {
    try {
      const [c, l] = await Promise.all([getCampaigns(), getLeads()])
      setCampaigns(c.data.campaigns || [])
      setLeads(l.data.leads || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const handleCreate = async () => {
    if (!form.name) return alert('Campaign name is required')
    try {
      const res = await createCampaign(form)
      const campaign = res.data.campaign
      if (selectedLeads.length > 0) {
        await addLeadsToCampaign(campaign.id, selectedLeads)
      }
      setShowForm(false)
      setForm({ name: '', personality: 'consultative', schedule_start: '09:00', schedule_end: '18:00' })
      setSelectedLeads([])
      load()
    } catch (e) { alert('Error creating campaign') }
  }

  const handleLaunch = async (id) => {
    if (!confirm('Launch this campaign? This will start calling all pending leads.')) return
    setLaunching(id)
    try {
      const res = await launchCampaign(id)
      alert(`✅ Campaign launched!\n${res.data.message}`)
      load()
    } catch (e) {
      alert(`❌ Launch failed: ${e.response?.data?.detail || e.message}`)
    } finally { setLaunching(null) }
  }

  const handleViewStats = async (id) => {
    setSelectedCampaign(id)
    try {
      const res = await getCampaignStats(id)
      setStats(res.data)
    } catch (e) { console.error(e) }
  }

  const toggleLead = (id) => {
    setSelectedLeads(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])
  }

  return (
    <div className="page">
      <div className="page-header flex-between">
        <div>
          <h1>Campaigns</h1>
          <p>Create and launch bulk AI calling campaigns</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={16} /> New Campaign
        </button>
      </div>

      {/* Create Campaign Form */}
      {showForm && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="flex-between" style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 15, fontWeight: 600 }}>New Campaign</h3>
            <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
              <X size={18} />
            </button>
          </div>
          <div className="grid-2" style={{ marginBottom: 16 }}>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Campaign Name *</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="May 2026 Outreach" />
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>AI Personality</label>
              <select value={form.personality} onChange={e => setForm({ ...form, personality: e.target.value })}>
                <option value="consultative">Consultative</option>
                <option value="aggressive">Aggressive</option>
                <option value="soft">Soft Sell</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Call Start Time</label>
              <input type="time" value={form.schedule_start} onChange={e => setForm({ ...form, schedule_start: e.target.value })} />
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Call End Time</label>
              <input type="time" value={form.schedule_end} onChange={e => setForm({ ...form, schedule_end: e.target.value })} />
            </div>
          </div>

          {/* Lead Selector */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 10 }}>
              Select Leads ({selectedLeads.length} selected)
            </label>
            <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8, padding: 8 }}>
              {leads.map(lead => (
                <div key={lead.id}
                  onClick={() => toggleLead(lead.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 10px', borderRadius: 6, cursor: 'pointer',
                    background: selectedLeads.includes(lead.id) ? 'var(--accent-dim)' : 'transparent',
                    transition: 'background 0.15s'
                  }}>
                  <div style={{
                    width: 16, height: 16, borderRadius: 4,
                    border: `2px solid ${selectedLeads.includes(lead.id) ? 'var(--accent)' : 'var(--border)'}`,
                    background: selectedLeads.includes(lead.id) ? 'var(--accent)' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                  }}>
                    {selectedLeads.includes(lead.id) && <Check size={10} color="white" />}
                  </div>
                  <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>{lead.name}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{lead.phone}</span>
                  {lead.company && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>· {lead.company}</span>}
                </div>
              ))}
              {leads.length === 0 && <p style={{ fontSize: 13, color: 'var(--text-muted)', padding: 8 }}>No leads available. Add leads first.</p>}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-primary" onClick={handleCreate}><Check size={15} /> Create Campaign</button>
            <button className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Campaigns List */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
      ) : campaigns.length === 0 ? (
        <div className="card empty-state"><BarChart2 size={32} /><p>No campaigns yet. Create your first!</p></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {campaigns.map(c => (
            <div key={c.id} className="card">
              <div className="flex-between">
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 600 }}>{c.name}</h3>
                  <div style={{ display: 'flex', gap: 12, marginTop: 6 }}>
                    <span className={`badge ${c.status === 'running' ? 'badge-green' : c.status === 'draft' ? 'badge-gray' : 'badge-blue'}`}>
                      {c.status}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Personality: {c.personality}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.schedule_start} – {c.schedule_end}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-outline" style={{ fontSize: 13 }} onClick={() => handleViewStats(c.id)}>
                    <BarChart2 size={14} /> Stats
                  </button>
                  <button
                    className="btn btn-primary"
                    style={{ fontSize: 13 }}
                    onClick={() => handleLaunch(c.id)}
                    disabled={launching === c.id}
                  >
                    {launching === c.id ? <div className="spinner" style={{ width: 14, height: 14 }} /> : <Play size={14} />}
                    {launching === c.id ? 'Launching...' : 'Launch'}
                  </button>
                </div>
              </div>

              {/* Stats panel for this campaign */}
              {selectedCampaign === c.id && stats && (
                <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
                  <div className="grid-4">
                    {[
                      { label: 'Total Leads', value: stats.total, color: 'var(--text-primary)' },
                      { label: 'Converted', value: stats.converted, color: 'var(--green)' },
                      { label: 'Failed', value: stats.failed, color: 'var(--red)' },
                      { label: 'Conversion Rate', value: `${stats.conversion_rate}%`, color: 'var(--accent)' },
                    ].map(s => (
                      <div key={s.label} style={{ textAlign: 'center', padding: '12px', background: 'var(--bg-secondary)', borderRadius: 8 }}>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>{s.label}</p>
                        <p style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</p>
                      </div>
                    ))}
                  </div>
                  {stats.total_profit_above_floor > 0 && (
                    <div style={{ marginTop: 12, padding: '12px 16px', background: 'var(--green-dim)', borderRadius: 8, border: '1px solid var(--green)33' }}>
                      <p style={{ fontSize: 13, color: 'var(--green)', fontWeight: 600 }}>
                        💰 Total profit above minimum price: ${stats.total_profit_above_floor}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}