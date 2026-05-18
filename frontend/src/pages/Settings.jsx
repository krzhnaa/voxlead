import { useState, useEffect } from 'react'
import { Save, Eye, EyeOff, CheckCircle, XCircle } from 'lucide-react'

export default function Settings() {
  const [show, setShow] = useState({})
  const [saved, setSaved] = useState(false)

  const toggle = (key) => setShow(p => ({ ...p, [key]: !p[key] }))

  const handleSave = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const fields = [
    { key: 'groq', label: 'Groq API Key', placeholder: 'gsk_...' },
    { key: 'deepgram', label: 'Deepgram API Key', placeholder: 'Token...' },
    { key: 'elevenlabs', label: 'ElevenLabs API Key', placeholder: 'sk_...' },
    { key: 'voice_id', label: 'ElevenLabs Voice ID', placeholder: 'xxxxxxxxxxxxxx' },
    { key: 'twilio_sid', label: 'Twilio Account SID', placeholder: 'ACxxxxxxxx...' },
    { key: 'twilio_token', label: 'Twilio Auth Token', placeholder: 'Token...' },
    { key: 'twilio_number', label: 'Twilio Phone Number', placeholder: '+1XXXXXXXXXX' },
  ]

  return (
    <div className="page">
      <div className="page-header">
        <h1>Settings</h1>
        <p>Configure your API keys and bot settings</p>
      </div>

      <div style={{ maxWidth: 640 }}>
        {/* API Keys */}
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>API Configuration</h3>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>
            Edit these directly in your <code style={{ background: 'var(--bg-hover)', padding: '1px 6px', borderRadius: 4, fontSize: 12 }}>backend/.env</code> file and restart the server.
          </p>
          {fields.map(f => (
            <div key={f.key} style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>{f.label}</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={show[f.key] ? 'text' : 'password'}
                  placeholder={f.placeholder}
                  readOnly
                  defaultValue="••••••••••••••••••••••"
                  style={{ paddingRight: 40 }}
                />
                <button onClick={() => toggle(f.key)} style={{
                  position: 'absolute', right: 10, top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--text-muted)'
                }}>
                  {show[f.key] ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Product Config */}
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>Default Product Pricing</h3>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
            These are the prices Alex uses when no product is specified for a call.
          </p>
          <div className="grid-3" style={{ marginBottom: 16 }}>
            {[
              { label: 'Start Price ($)', placeholder: '1500', hint: 'Alex opens at this' },
              { label: 'Target Price ($)', placeholder: '1200', hint: 'Ideal close price' },
              { label: 'Minimum Price ($)', placeholder: '1000', hint: 'Never go below' },
            ].map(f => (
              <div key={f.label}>
                <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>{f.label}</label>
                <input type="number" placeholder={f.placeholder} />
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{f.hint}</p>
              </div>
            ))}
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Product Description</label>
            <textarea rows={3} placeholder="Describe your product here. Alex uses this to explain it to customers on calls..." />
          </div>
        </div>

        {/* System Status */}
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>System Status</h3>
          <StatusCheck label="Backend API" url={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/health`} />
          <StatusCheck label="ElevenLabs TTS" url={`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/calls/tts?text=test&lead_id=check`} />
          <div style={{ marginTop: 20 }}>
            <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>ngrok Public URL</label>
            <input placeholder="https://xxxx.ngrok-free.app" />
            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
              Update this in <code style={{ background: 'var(--bg-hover)', padding: '1px 5px', borderRadius: 4 }}>backend/.env</code> as NGROK_URL, then restart backend.
            </p>
          </div>
        </div>

        <button className="btn btn-primary" onClick={handleSave}>
          <Save size={15} /> {saved ? '✓ Noted!' : 'Save Settings'}
        </button>
      </div>
    </div>
  )
}

function StatusCheck({ label, url }) {
  const [status, setStatus] = useState('checking')

  useEffect(() => {
    fetch(url)
      .then(r => r.ok ? setStatus('online') : setStatus('offline'))
      .catch(() => setStatus('offline'))
  }, [url])

  return (
    <div style={{
      display: 'flex', alignItems: 'center',
      justifyContent: 'space-between',
      padding: '10px 0',
      borderBottom: '1px solid var(--border)22'
    }}>
      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {status === 'checking' && <div className="spinner" style={{ width: 14, height: 14 }} />}
        {status === 'online' && <CheckCircle size={14} color="var(--green)" />}
        {status === 'offline' && <XCircle size={14} color="var(--red)" />}
        <span className={`badge badge-${status === 'online' ? 'green' : status === 'offline' ? 'red' : 'yellow'}`}>
          {status}
        </span>
      </div>
    </div>
  )
}