export default function StatsCard({ title, value, subtitle, icon: Icon, color = 'accent', trend }) {
  const colors = {
    accent: 'var(--accent)',
    green: 'var(--green)',
    red: 'var(--red)',
    yellow: 'var(--yellow)',
    blue: 'var(--blue)',
  }
  const dims = {
    accent: 'var(--accent-dim)',
    green: 'var(--green-dim)',
    red: 'var(--red-dim)',
    yellow: 'var(--yellow-dim)',
    blue: 'var(--blue-dim)',
  }

  return (
    <div className="card" style={{ position: 'relative', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', top: 0, right: 0,
        width: 80, height: 80,
        background: dims[color],
        borderRadius: '0 12px 0 80px'
      }} />
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>{title}</p>
          <p style={{ fontSize: 32, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>
            {value}
          </p>
          {subtitle && (
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>{subtitle}</p>
          )}
          {trend !== undefined && (
            <p style={{
              fontSize: 12, marginTop: 6,
              color: trend >= 0 ? 'var(--green)' : 'var(--red)'
            }}>
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% vs last week
            </p>
          )}
        </div>
        {Icon && (
          <div style={{
            width: 44, height: 44,
            background: dims[color],
            borderRadius: 10,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1
          }}>
            <Icon size={20} color={colors[color]} />
          </div>
        )}
      </div>
    </div>
  )
}