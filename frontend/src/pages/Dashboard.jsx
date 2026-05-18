import { useState, useEffect } from 'react'
import { Users, Phone, TrendingUp, DollarSign, CheckCircle, XCircle, Clock, Zap } from 'lucide-react'
import { getDashboardStats, getAllCalls } from '../services/api'
import StatsCard from '../components/StatsCard'
import TranscriptModal from '../components/TranscriptModal'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { format } from 'date-fns'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [calls, setCalls] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedLog, setSelectedLog] = useState(null)

  useEffect(() => {
    const load = async () => {
      try {
        const [s, c] = await Promise.all([getDashboardStats(), getAllCalls()])
        setStats(s.data)
        setCalls(c.data.calls || [])
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
    const interval = setInterval(load, 30000)
    return () => clearInterval(interval)
  }, [])

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <div className="spinner" style={{ width: 32, height: 32 }} />
    </div>
  )

  const pieData = stats ? [
    { name: 'Converted', value: stats.converted || 0, color: '#22c55e' },
    { name: 'Failed', value: stats.failed || 0, color: '#ef4444' },
    { name: 'Pending', value: stats.pending || 0, color: '#6c63ff' },
    { name: 'Contacted', value: stats.contacted || 0, color: '#3b82f6' },
  ].filter(d => d.value > 0) : []

  // Build simple call volume chart from last 7 calls
  const chartData = calls.slice(0, 14).reverse().map((c, i) => ({
    name: `Call ${i + 1}`,
    duration: c.duration || 0,
    outcome: c.outcome
  }))

  const formatDuration = (s) => {
    if (!s) return '0s'
    if (s < 60) return `${s}s`
    return `${Math.floor(s / 60)}m ${s % 60}s`
  }

  return (
    <div className="page">
      <div className="page-header flex-between">
        <div>
          <h1>Dashboard</h1>
          <p>Real-time overview of your AI sales operations</p>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <div className="live-dot" />
          Auto-refreshes every 30s
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid-4">
        <StatsCard title="Total Leads" value={stats?.total_leads || 0} icon={Users} color="accent" subtitle="In your pipeline" />
        <StatsCard title="Total Calls" value={stats?.total_calls || 0} icon={Phone} color="blue" subtitle={`Avg ${formatDuration(stats?.avg_call_duration_seconds)} per call`} />
        <StatsCard title="Converted" value={stats?.converted || 0} icon={CheckCircle} color="green" subtitle={`${stats?.total_leads ? Math.round((stats.converted / stats.total_leads) * 100) : 0}% conversion rate`} />
        <StatsCard title="Successful Calls" value={stats?.successful_calls || 0} icon={TrendingUp} color="yellow" subtitle="Calls with positive outcome" />
      </div>

      <div className="grid-2 mt-24">
        {/* Call Duration Chart */}
        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 20 }}>Recent Call Durations</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="durationGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6c63ff" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6c63ff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#8888aa' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#8888aa' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                  formatter={(v) => [formatDuration(v), 'Duration']}
                />
                <Area type="monotone" dataKey="duration" stroke="#6c63ff" fill="url(#durationGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: '40px 0' }}>
              <p>No call data yet</p>
            </div>
          )}
        </div>

        {/* Lead Status Pie */}
        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 20 }}>Lead Status Breakdown</h3>
          {pieData.length > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
              <ResponsiveContainer width="50%" height={180}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" strokeWidth={0}>
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {pieData.map((d, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 2, background: d.color }} />
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{d.name}</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginLeft: 4 }}>{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '40px 0' }}>
              <p>No leads yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Calls Table */}
      <div className="card mt-24">
        <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 20 }}>Recent Calls</h3>
        {calls.length === 0 ? (
          <div className="empty-state"><Phone size={32} /><p>No calls yet. Add leads and start calling!</p></div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Lead', 'Outcome', 'Duration', 'Final Price', 'Profit', 'Sentiment', 'Time', 'Transcript'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '8px 12px', fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {calls.slice(0, 10).map((call, i) => {
                const outcomeColor = { converted: 'green', failed: 'red', follow_up_needed: 'yellow', completed: 'blue', initiated: 'gray' }[call.outcome] || 'gray'
                const sentColor = { positive: 'green', negative: 'red', neutral: 'gray' }[call.sentiment] || 'gray'
                return (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border)22', transition: 'background 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '12px', fontSize: 13, color: 'var(--text-primary)' }}>
                      {call.leads?.name || call.lead_id?.slice(0, 8) + '...'}
                      {call.leads?.company && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{call.leads.company}</div>}
                    </td>
                    <td style={{ padding: '12px' }}><span className={`badge badge-${outcomeColor}`}>{call.outcome || '—'}</span></td>
                    <td style={{ padding: '12px', fontSize: 13, color: 'var(--text-secondary)' }}>{formatDuration(call.duration)}</td>
                    <td style={{ padding: '12px', fontSize: 13, color: call.final_price ? 'var(--green)' : 'var(--text-muted)', fontWeight: call.final_price ? 600 : 400 }}>
                      {call.final_price ? `$${call.final_price}` : '—'}
                    </td>
                    <td style={{ padding: '12px', fontSize: 13, color: call.profit > 0 ? 'var(--accent)' : 'var(--text-muted)', fontWeight: call.profit ? 600 : 400 }}>
                      {call.profit ? `+$${call.profit}` : '—'}
                    </td>
                    <td style={{ padding: '12px' }}>
                      {call.sentiment ? <span className={`badge badge-${sentColor}`}>{call.sentiment}</span> : <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>—</span>}
                    </td>
                    <td style={{ padding: '12px', fontSize: 12, color: 'var(--text-muted)' }}>
                      {call.created_at ? format(new Date(call.created_at), 'MMM d, h:mm a') : '—'}
                    </td>
                    <td style={{ padding: '12px' }}>
                      {call.transcript ? (
                        <button className="btn btn-outline" style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={() => setSelectedLog(call)}>
                          View
                        </button>
                      ) : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>}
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