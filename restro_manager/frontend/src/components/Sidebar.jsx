import { useAuth } from '../utils/auth'

const NAV_CONFIG = {
  admin: [
    { section: 'Overview' },
    { id: 'dashboard',    icon: '📊', label: 'Dashboard' },
    { id: 'analytics',   icon: '📈', label: 'Analytics' },
    { section: 'Management' },
    { id: 'staff',       icon: '👥', label: 'Staff' },
    { id: 'attendance',  icon: '🕒', label: 'Attendance Log' },
    { id: 'menu',        icon: '🍴', label: 'Menu' },
    { id: 'tables',      icon: '🪑', label: 'Tables' },
    { id: 'table-mgmt',  icon: '🛠️', label: 'Table Management' },
    { section: 'Operations' },
    { id: 'orders',      icon: '📋', label: 'All Orders' },
    { id: 'reservations',icon: '📅', label: 'Reservations' },
    { section: 'Account' },
    { id: 'account',     icon: '⚙️', label: 'Account' },
  ],
  waiter: [
    { section: 'Service' },
    { id: 'dashboard',   icon: '🏠', label: 'Dashboard' },
    { id: 'take-order',  icon: '➕', label: 'New Order' },
    { section: 'Tracking' },
    { id: 'my-orders',   icon: '📋', label: 'My Orders' },
    { id: 'my-bills',    icon: '🧾', label: 'Bills' },
  ],
  chef: [
    { section: 'Kitchen' },
    { id: 'dashboard',   icon: '🍳', label: 'Kitchen Queue' },
    { id: 'history',     icon: '✅', label: 'Order History' },
  ],
}

const ROLE_COLORS = {
  admin:   { dot: 'var(--gold)',      bg: 'var(--goldbg)', border: 'var(--goldbdr)', active: 'var(--goldbg)', activeTxt: 'var(--gold)',      pill: 'var(--gold)',      rb: { bg: 'var(--goldbg)', color: 'var(--gold)' } },
  waiter:  { dot: 'var(--sapphire)', bg: 'var(--sapbg)',  border: 'var(--sapddr)',  active: 'var(--sapbg)',  activeTxt: 'var(--sapphire)',  pill: 'var(--sapphire)', rb: { bg: 'var(--sapbg)',  color: 'var(--sapphire)' } },
  chef:    { dot: 'var(--emerald)',  bg: 'var(--emrbg)',  border: 'var(--emrddr)',  active: 'var(--emrbg)',  activeTxt: 'var(--emerald)',   pill: 'var(--emerald)',  rb: { bg: 'var(--emrbg)',  color: 'var(--emerald)' } },
}

export default function Sidebar({ page, setPage, collapsed, setCollapsed, badges = {} }) {
  const { user, logout } = useAuth()
  if (!user) return null
  const rc = ROLE_COLORS[user.role] || ROLE_COLORS.admin
  const navItems = NAV_CONFIG[user.role] || []

  return (
    <div className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sb-brand" onClick={() => setCollapsed(!collapsed)}>
        <div className="sb-logo-icon">R</div>
        {!collapsed && (
          <div style={{ overflow: 'hidden' }}>
            <div className="sb-logo-name">RestroManager</div>
            <div className="sb-logo-sub">Hotel Management</div>
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="sb-role-pill" style={{ background: rc.bg, border: `1px solid ${rc.border}`, margin: '10px 10px 4px' }}>
          <div className="sb-role-dot" style={{ background: rc.dot }} />
          <div style={{ overflow: 'hidden' }}>
            <div className="sb-role-name" style={{ color: rc.dot }}>{user.name}</div>
            <div className="sb-role-tag">{user.role}</div>
          </div>
        </div>
      )}

      <div className="sb-nav">
        {navItems.map((n, i) => {
          if (n.section) return !collapsed ? <div key={i} className="sb-section">{n.section}</div> : null
          const isActive = page === n.id
          const badge = badges[n.id]
          return (
            <div
              key={n.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              style={isActive ? { background: rc.active, color: rc.activeTxt } : {}}
              onClick={() => setPage(n.id)}
              title={collapsed ? n.label : ''}
            >
              <span className="nav-item-icon">{n.icon}</span>
              {!collapsed && <span>{n.label}</span>}
              {!collapsed && badge > 0 && (
                <span className="nav-badge" style={{ background: rc.dot, color: '#080b12' }}>{badge}</span>
              )}
            </div>
          )
        })}
      </div>

      <div className="sb-footer">
        {!collapsed && user.role !== 'admin' && (
          <div className="sb-status-pill" style={{ background: user.status === 'free' ? 'var(--emrbg)' : 'var(--goldbg)', border: `1px solid ${user.status === 'free' ? 'var(--emrddr)' : 'var(--goldbdr)'}` }}>
            <span className={`dot ${user.status === 'free' ? 'd-em' : 'd-gold'}`} />
            <span style={{ color: user.status === 'free' ? 'var(--emerald)' : 'var(--gold)', fontWeight: 600, fontSize: 12 }}>
              {user.status === 'free' ? 'Available' : user.status === 'preparing' ? 'Preparing' : 'Busy'}
            </span>
          </div>
        )}
        <button className="logout-btn" onClick={logout}>
          {collapsed ? '↩' : '↩ Sign Out'}
        </button>
      </div>
    </div>
  )
}
