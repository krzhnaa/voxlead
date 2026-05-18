import { X, User, Bot, TrendingUp, AlertCircle, CheckCircle, Clock } from 'lucide-react'

export default function TranscriptModal({ log, onClose }) {
  if (!log) return null

  const lines = (log.transcript || '').split('\n').filter(Boolean)
  const summary = (() => {
    try { return typeof log.summary === 'string' ? JSON.parse(log.summary) : log.summary }
    catch { return null }
  })()

  const outcomeColor = {
    converted: 'green', failed: 'red',
    follow_up_needed: 'yellow', completed: 'blue'
  }[log.outcome] || 'gray'

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 999,
      background: 'rgba(0,0,0,0.8)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24
    }} onClick={onClose}>
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 16,
        width: '100%', maxWidth: 820,
        maxHeight: '90vh',
        overflow: 'hidden',
        display: 'flex', flexDirection: 'column'
      }} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between'
        }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 600 }}>Call Transcript</h2>
            <div style={{ display: 'flex', gap: 12, marginTop: 6, alignItems: 'center' }}>
              <span className={`badge badge-${outcomeColor}`}>
                {log.outcome?.toUpperCase()}
              </span>
              {log.duration && (
                <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={12} /> {Math.floor(log.duration / 60)}m {log.duration % 60}s
                </span>
              )}
              {log.final_price && (
                <span style={{ fontSize: 12, color: 'var(--green)', fontWeight: 600 }}>
                  Closed at ${log.final_price}
                </span>
              )}
              {log.profit && (
                <span style={{ fontSize: 12, color: 'var(--accent)' }}>
                  +${log.profit} profit above floor
                </span>
              )}
            </div>
          </div>
          <button onClick={onClose} style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-secondary)', padding: 4
          }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Transcript */}
          <div style={{
            flex: 1, padding: '20px 24px',
            overflowY: 'auto',
            borderRight: summary ? '1px solid var(--border)' : 'none'
          }}>
            <h3 style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16, textTransform: 'uppercase', letterSpacing: 1 }}>
              Conversation
            </h3>
            {lines.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No transcript available.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {lines.map((line, i) => {
                  const isAlex = line.startsWith('ALEX') || line.startsWith('ASSISTANT')
                  const text = line.replace(/^(ALEX \(AI\)|ASSISTANT|CUSTOMER):\s*/, '')
                  return (
                    <div key={i} style={{
                      display: 'flex', gap: 10,
                      flexDirection: isAlex ? 'row' : 'row-reverse'
                    }}>
                      <div style={{
                        width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
                        background: isAlex ? 'var(--accent-dim)' : 'var(--bg-hover)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}>
                        {isAlex
                          ? <Bot size={14} color="var(--accent)" />
                          : <User size={14} color="var(--text-secondary)" />
                        }
                      </div>
                      <div style={{
                        background: isAlex ? 'var(--accent-dim)' : 'var(--bg-hover)',
                        border: `1px solid ${isAlex ? 'var(--accent)33' : 'var(--border)'}`,
                        borderRadius: isAlex ? '4px 12px 12px 12px' : '12px 4px 12px 12px',
                        padding: '10px 14px',
                        maxWidth: '75%',
                        fontSize: 13,
                        lineHeight: 1.5,
                        color: 'var(--text-primary)'
                      }}>
                        <div style={{ fontSize: 10, color: isAlex ? 'var(--accent)' : 'var(--text-muted)', marginBottom: 4, fontWeight: 600 }}>
                          {isAlex ? 'ALEX (AI)' : 'CUSTOMER'}
                        </div>
                        {text}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* AI Summary Panel */}
          {summary && (
            <div style={{ width: 260, padding: '20px', overflowY: 'auto', flexShrink: 0 }}>
              <h3 style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16, textTransform: 'uppercase', letterSpacing: 1 }}>
                AI Analysis
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Scores */}
                <div className="card" style={{ padding: 14 }}>
                  <ScoreBar label="Close Rate" value={summary.close_rate_score} color="var(--green)" />
                  <ScoreBar label="Call Quality" value={summary.call_quality_score} color="var(--accent)" />
                  <ScoreBar label="Interest Level" value={summary.customer_interest_level} color="var(--yellow)" />
                </div>

                {/* Summary */}
                {summary.summary_paragraph && (
                  <div>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>Summary</p>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{summary.summary_paragraph}</p>
                  </div>
                )}

                {/* Objection */}
                {summary.main_objection && (
                  <div>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>Main Objection</p>
                    <div style={{ background: 'var(--red-dim)', border: '1px solid var(--red)33', borderRadius: 8, padding: '8px 12px' }}>
                      <p style={{ fontSize: 12, color: 'var(--red)' }}>{summary.main_objection}</p>
                    </div>
                    {summary.how_objection_handled && (
                      <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6, lineHeight: 1.5 }}>
                        Handled: {summary.how_objection_handled}
                      </p>
                    )}
                  </div>
                )}

                {/* Follow up */}
                {summary.recommended_followup && (
                  <div>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>Next Step</p>
                    <div style={{ background: 'var(--accent-dim)', border: '1px solid var(--accent)33', borderRadius: 8, padding: '8px 12px' }}>
                      <p style={{ fontSize: 12, color: 'var(--accent)' }}>{summary.recommended_followup}</p>
                    </div>
                  </div>
                )}

                {/* Key insight */}
                {summary.key_insight && (
                  <div>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>Key Insight</p>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6, fontStyle: 'italic' }}>
                      "{summary.key_insight}"
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function ScoreBar({ label, value, color }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</span>
        <span style={{ fontSize: 11, color, fontWeight: 600 }}>{value}/10</span>
      </div>
      <div style={{ height: 4, background: 'var(--border)', borderRadius: 2 }}>
        <div style={{
          height: '100%', borderRadius: 2,
          width: `${(value / 10) * 100}%`,
          background: color,
          transition: 'width 0.6s ease'
        }} />
      </div>
    </div>
  )
}