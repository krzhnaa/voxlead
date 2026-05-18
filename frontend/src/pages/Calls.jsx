import { useState, useEffect } from 'react'
import { Phone, RefreshCw } from 'lucide-react'
import { getAllCalls } from '../services/api'
import TranscriptModal from '../components/TranscriptModal'
import { format } from 'date-fns'

const STATUS_COLOR = {
  converted: 'green', failed: 'red',
  follow_up_needed: 'yellow', completed: 'blue',
  initiated: 'gray', 'no-answer': 'red', busy: 'yellow'
}

export default function Calls() {
  const [calls, setCalls] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedLog, setSelectedLog] = useState(null)
  const [filter, setFilter] = useState('all')

  const load = async () => {
    setLoading(true)
    try {
      const res = await getAllCalls()
      setCalls(res.data.calls || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const filtered = filter === 'all' ? calls : calls.filter(c => c.outcome === filter)

  const formatDuration = (s) => {
    if (!s) return '—'
    if (s < 60) return `${s}s`
    return `${Math.floor(s / 60)}m ${s % 60}s`
  }

  const totalProfit = calls.reduce((sum, c) => sum + (c.profit || 0), 0)
  const converted = calls.filter(c => c.outcome === 'converted').length
  const avgDuration = calls.length ? Math.round(calls.reduce((s, c) => s + (c.duration || 0), 0) / calls.length) : 0

  return (
    <div className="page">
      <div className="page-header flex-between">
        <div>
          <h1>Call History</h1>
          <p>All AI sales calls with transcripts and analytics</p>
        </div>
        <button className="btn btn-outline" onClick={load}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* Summary Row */}
      <div className="grid-3" style={{ marginBottom: 24 }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Total Calls</p>
          <p style={{ fontSize: 28, fontWeight: 700 }}>{calls.length}</p>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Total Profit Above Floor</p>
          <p style={{ fontSize: 28, fontWeight: 700, color: 'var(--green)' }}>${totalProfit.toFixed(0)}</p>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Avg Call Duration</p>
          <p style={{ fontSize: 28, fontWeight: 700, color: 'var(--accent)' }}>{formatDuration(avgDuration)}</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {['all', 'converted', 'failed', 'follow_up_needed', 'completed'].map(f => (
          <button key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: '6px 14px', borderRadius: 20, fontSize: 13,
              cursor: 'pointer', border: '1px solid',
              background: filter === f ? 'var(--accent)' : 'transparent',
              borderColor: filter === f ? 'var(--accent)' : 'var(--border)',
              color: filter === f ? 'white' : 'var(--text-secondary)',
              transition: 'all 0.15s'
            }}>
            {f === 'all' ? 'All' : f.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
          </button>
        ))}
      </div>

      {/* Calls Table */}
      <div className="card">
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><Phone size={32} /><p>No calls found</p></div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Lead', 'Phone', 'Outcome', 'Duration', 'Stage', 'Final Price', 'Profit', 'Sentiment', 'Date', 'Actions'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '8px 12px', fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((call, i) => {
                const oc = STATUS_COLOR[call.outcome] || 'gray'
                const sc = { positive: 'green', negative: 'red', neutral: 'gray' }[call.sentiment] || 'gray'
                return (
                  <tr key={i}
                    style={{ borderBottom: '1px solid var(--border)22' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '12px', fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>
                      {call.leads?.name || '—'}
                      {call.leads?.company && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{call.leads.company}</div>}
                    </td>
                    <td style={{ padding: '12px', fontSize: 12, color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                      {call.leads?.phone || '—'}
                    </td>
                    <td style={{ padding: '12px' }}><span className={`badge badge-${oc}`}>{call.outcome || '—'}</span></td>
                    <td style={{ padding: '12px', fontSize: 13, color: 'var(--text-secondary)' }}>{formatDuration(call.duration)}</td>
                    <td style={{ padding: '12px', fontSize: 12, color: 'var(--text-muted)' }}>{call.call_stage || '—'}</td>
                    <td style={{ padding: '12px', fontSize: 13, color: call.final_price ? 'var(--green)' : 'var(--text-muted)', fontWeight: call.final_price ? 600 : 400 }}>
                      {call.final_price ? `$${call.final_price}` : '—'}
                    </td>
                    <td style={{ padding: '12px', fontSize: 13, color: call.profit ? 'var(--accent)' : 'var(--text-muted)', fontWeight: call.profit ? 600 : 400 }}>
                      {call.profit ? `+$${call.profit}` : '—'}
                    </td>
                    <td style={{ padding: '12px' }}>
                      {call.sentiment ? <span className={`badge badge-${sc}`}>{call.sentiment}</span> : '—'}
                    </td>
                    <td style={{ padding: '12px', fontSize: 12, color: 'var(--text-muted)' }}>
                      {call.created_at ? format(new Date(call.created_at), 'MMM d, h:mm a') : '—'}
                    </td>
                    <td style={{ padding: '12px' }}>
                      {call.transcript ? (
                        <button className="btn btn-outline" style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={() => setSelectedLog(call)}>
                          Transcript
                        </button>
                      ) : <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>—</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {selectedLog && <TranscriptModal log={selectedLog} onClose={() => setSelectedLog(null)} />}
    </div>
  )
}