import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Users, Phone,
  Megaphone, Settings, Zap
} from 'lucide-react'

const links = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/leads', icon: Users, label: 'Leads' },
  { to: '/calls', icon: Phone, label: 'Calls' },
  { to: '/campaigns', icon: Megaphone, label: 'Campaigns' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function Navbar() {
  return (
    <nav style={{
      width: 220,
      minHeight: '100vh',
      background: 'var(--bg-secondary)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      padding: '24px 0',
      position: 'fixed',
      left: 0, top: 0, bottom: 0,
      zIndex: 100
    }}>
      {/* Logo */}
      <div style={{ padding: '0 20px 28px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36,
            background: 'var(--accent)',
            borderRadius: 10,
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Zap size={18} color="white" fill="white" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-primary)' }}>VoxLead</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>AI Sales Bot</div>
          </div>
        </div>
      </div>

      {/* Links */}
      <div style={{ padding: '16px 12px', flex: 1 }}>
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 8,
              marginBottom: 4,
              textDecoration: 'none',
              fontSize: 14,
              fontWeight: 500,
              transition: 'all 0.15s',
              background: isActive ? 'var(--accent-dim)' : 'transparent',
              color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
              borderLeft: isActive ? '3px solid var(--accent)' : '3px solid transparent'
            })}
          >
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </div>

      {/* Footer */}
      <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)' }}>
        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>VoxLead v1.0.0</div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>FlowZint Hackathon 2026</div>
      </div>
    </nav>
  )
}