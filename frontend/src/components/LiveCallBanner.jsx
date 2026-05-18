import { useState, useEffect } from 'react'
import { Phone, X } from 'lucide-react'
import { getLiveCalls } from '../services/api'

export default function LiveCallBanner() {
  const [liveCalls, setLiveCalls] = useState([])

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getLiveCalls()
        setLiveCalls(res.data.live_calls || [])
      } catch {}
    }
    fetch()
    const interval = setInterval(fetch, 5000)
    return () => clearInterval(interval)
  }, [])

  if (liveCalls.length === 0) return null

  return (
    <div style={{
      position: 'fixed', top: 16, right: 16, zIndex: 200,
      display: 'flex', flexDirection: 'column', gap: 8
    }}>
      {liveCalls.map(call => (
        <div key={call.call_sid} style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--green)55',
          borderRadius: 12,
          padding: '12px 16px',
          display: 'flex', alignItems: 'center', gap: 12,
          boxShadow: '0 4px 20px rgba(34,197,94,0.15)',
          minWidth: 280, maxWidth: 340
        }}>
          <div style={{
            width: 36, height: 36,
            background: 'var(--green-dim)',
            borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0
          }}>
            <Phone size={16} color="var(--green)" />
          </div>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div className="live-dot" />
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--green)' }}>LIVE CALL</span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-primary)', marginTop: 2 }}>
              {call.lead_id?.slice(0, 8)}...
            </p>
            {call.current_price && (
              <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
                Current price: ${call.current_price} · {call.messages_exchanged} exchanges
              </p>
            )}
            {call.last_customer_message && (
              <p style={{
                fontSize: 11, color: 'var(--text-secondary)',
                marginTop: 4, fontStyle: 'italic',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
              }}>
                "{call.last_customer_message}"
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}