import { useState, useEffect } from 'react'
import { Plus, Phone, Trash2, Edit2, Search, X, Check } from 'lucide-react'
import { getLeads, createLead, deleteLead, updateLead, initiateCall } from '../services/api'

const STATUS_COLORS = {
  pending: 'gray', contacted: 'blue',
  converted: 'green', failed: 'red', follow_up: 'yellow'
}

export default function Leads() {
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editLead, setEditLead] = useState(null)
  const [callingId, setCallingId] = useState(null)
  const [form, setForm] = useState({ name: '', phone: '', company: '', email: '', notes: '' })
  const [personality, setPersonality] = useState('consultative')

  const load = async () => {
    try {
      const res = await getLeads()
      setLeads(res.data.leads || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const handleSubmit = async () => {
    if (!form.name || !form.phone) return alert('Name and phone are required')
    try {
      if (editLead) {
        await updateLead(editLead.id, form)
      } else {
        await createLead(form)
      }
      setForm({ name: '', phone: '', company: '', email: '', notes: '' })
      setShowForm(false)
      setEditLead(null)
      load()
    } catch (e) { alert('Error saving lead') }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this lead?')) return
    try { await deleteLead(id); load() }
    catch { alert('Error deleting lead') }
  }

  const handleCall = async (lead) => {
    setCallingId(lead.id)
    try {
      const res = await initiateCall({ lead_id: lead.id, personality })
      alert(`✅ Call initiated to ${lead.name}!\nCall SID: ${res.data.call_sid}`)
      load()
    } catch (e) {
      alert(`❌ Call failed: ${e.response?.data?.detail || e.message}`)
    } finally { setCallingId(null) }
  }

  const openEdit = (lead) => {
    setEditLead(lead)
    setForm({ name: lead.name, phone: lead.phone, company: lead.company || '', email: lead.email || '', notes: lead.notes || '' })
    setShowForm(true)
  }

  const filtered = leads.filter(l =>
    l.name?.toLowerCase().includes(search.toLowerCase()) ||
    l.phone?.includes(search) ||
    l.company?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="page">
      <div className="page-header flex-between">
        <div>
          <h1>Leads</h1>
          <p>Manage your sales leads and initiate AI calls</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setShowForm(true); setEditLead(null); setForm({ name: '', phone: '', company: '', email: '', notes: '' }) }}>
          <Plus size={16} /> Add Lead
        </button>
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 340 }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search leads..." style={{ paddingLeft: 36 }} />
        </div>
        <select value={personality} onChange={e => setPersonality(e.target.value)} style={{ width: 'auto', minWidth: 160 }}>
          <option value="consultative">Consultative</option>
          <option value="aggressive">Aggressive</option>
          <option value="soft">Soft Sell</option>
        </select>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>AI Personality for calls</span>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="card mt-16" style={{ marginBottom: 24 }}>
          <div className="flex-between" style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 15, fontWeight: 600 }}>{editLead ? 'Edit Lead' : 'Add New Lead'}</h3>
            <button onClick={() => { setShowForm(false); setEditLead(null) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
              <X size={18} />
            </button>
          </div>
          <div className="grid-2" style={{ marginBottom: 12 }}>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Name *</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Rahul Sharma" />
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Phone * (with country code)</label>
              <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+919876543210" />
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Company</label>
              <input value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} placeholder="TechStartup Pvt Ltd" />
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Email</label>
              <input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="rahul@company.com" />
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Notes</label>
            <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Met at startup event, interested in automation..." rows={2} />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-primary" onClick={handleSubmit}><Check size={15} /> {editLead ? 'Save Changes' : 'Add Lead'}</button>
            <button className="btn btn-outline" onClick={() => { setShowForm(false); setEditLead(null) }}>Cancel</button>
          </div>
        </div>
      )}

      {/* Leads Table */}
      <div className="card">
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><Phone size={32} /><p>{search ? 'No leads match your search' : 'No leads yet. Add your first lead!'}</p></div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Name', 'Phone', 'Company', 'Email', 'Status', 'Notes', 'Actions'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '8px 12px', fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(lead => (
                <tr key={lead.id} style={{ borderBottom: '1px solid var(--border)22' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '12px', fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>{lead.name}</td>
                  <td style={{ padding: '12px', fontSize: 13, color: 'var(--text-secondary)', fontFamily: 'monospace' }}>{lead.phone}</td>
                  <td style={{ padding: '12px', fontSize: 13, color: 'var(--text-secondary)' }}>{lead.company || '—'}</td>
                  <td style={{ padding: '12px', fontSize: 13, color: 'var(--text-secondary)' }}>{lead.email || '—'}</td>
                  <td style={{ padding: '12px' }}>
                    <span className={`badge badge-${STATUS_COLORS[lead.status] || 'gray'}`}>{lead.status}</span>
                  </td>
                  <td style={{ padding: '12px', fontSize: 12, color: 'var(--text-muted)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lead.notes || '—'}</td>
                  <td style={{ padding: '12px' }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn btn-success"
                        style={{ padding: '5px 10px', fontSize: 12 }}
                        onClick={() => handleCall(lead)}
                        disabled={callingId === lead.id}
                      >
                        {callingId === lead.id ? <div className="spinner" style={{ width: 12, height: 12 }} /> : <Phone size={13} />}
                        {callingId === lead.id ? 'Calling...' : 'Call'}
                      </button>
                      <button className="btn btn-outline" style={{ padding: '5px 8px' }} onClick={() => openEdit(lead)}>
                        <Edit2 size={13} />
                      </button>
                      <button className="btn btn-danger" style={{ padding: '5px 8px' }} onClick={() => handleDelete(lead.id)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}