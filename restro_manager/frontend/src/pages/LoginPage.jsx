import { useState } from 'react'
import { useAuth } from '../utils/auth'

const ROLE_INFO = {
  admin:   { icon: '👑', sc: 's-admin',   features: ['Full system control', 'Staff & menu management', 'Analytics & reports', 'Reservation management'] },
  waiter:  { icon: '🍽️', sc: 's-waiter',  features: ['Take customer orders', 'Track order status live', 'Receive bills from cashier', 'Manage table service'] },
  chef:    { icon: '👨‍🍳', sc: 's-chef',    features: ['View incoming orders', 'Update preparation status', 'Kitchen queue management', 'Personal order history'] },
}

const DEMOS = {
  admin:   { u: 'muthuselvik234@gmail.com', p: 'admin123' },
  waiter:  { u: 'waiter1', p: 'w123' },
  chef:    { u: 'chef1',   p: 'c123' },
}

export default function LoginPage() {
  const { login } = useAuth()
  const isAdminMode = (() => {
    try { return new URLSearchParams(window.location.search).get('admin') === '1' } catch { return false }
  })()
  const visibleRoles = isAdminMode
    ? ['admin']
    : Object.keys(ROLE_INFO).filter(r => r !== 'admin')

  const initialRole = isAdminMode ? 'admin' : 'waiter'
  const [role, setRole] = useState(initialRole)
  const [identifier, setIdentifier] = useState(DEMOS[initialRole].u)
  const [password, setPassword] = useState(DEMOS[initialRole].p)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  const pickRole = r => {
    setRole(r); setIdentifier(DEMOS[r].u); setPassword(DEMOS[r].p); setErr('')
  }

  const go = async () => {
    setErr(''); setLoading(true)
    try {
      await login(identifier, password, role)
    } catch (e) {
      setErr(e.response?.data?.detail || e.message || 'Invalid credentials.')
    } finally {
      setLoading(false)
    }
  }

  const info = ROLE_INFO[role]
  const featureIcons = ['📋', '🔄', '💡', '📊']

  return (
    <div className="login-page">
      <div className="login-left">
        <div style={{ maxWidth: 480 }}>
          <div className="login-hero-title">
            Welcome to<br /><span>RestroManager</span>
          </div>
          <div className="login-hero-sub">
            A complete hotel & restaurant management platform. Streamline orders, coordinate kitchen, generate bills and track revenue — all in one place.
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {info.features.map((f, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 13, color: 'var(--t2)' }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--s2)', border: '1px solid var(--br)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>
                  {featureIcons[i]}
                </div>
                <span>{f}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="login-right">
        <div style={{ width: '100%', maxWidth: 360 }}>
          <div style={{ fontFamily: 'Playfair Display, serif', fontSize: 22, fontWeight: 700, color: 'var(--t1)', marginBottom: 4 }}>Sign In</div>
          <div style={{ fontSize: 12, color: 'var(--t2)', marginBottom: 24 }}>{isAdminMode ? 'Admin login' : 'Select your role to continue'}</div>

          <div className="role-grid">
            {Object.entries(ROLE_INFO).filter(([r]) => visibleRoles.includes(r)).map(([r, info]) => (
              <div key={r} className={`role-opt ${role === r ? info.sc : ''}`} onClick={() => pickRole(r)}>
                <span className="role-opt-icon">{info.icon}</span>
                <div className="role-opt-name">{r}</div>
              </div>
            ))}
          </div>

          <div className="form-group">
            <label className="form-label">{role === 'admin' ? 'Email' : 'Username'}</label>
            <input className="inp" value={identifier} onChange={e => setIdentifier(e.target.value)} onKeyDown={e => e.key === 'Enter' && go()} placeholder={role === 'admin' ? 'Enter email' : 'Enter username'} autoComplete={role === 'admin' ? 'email' : 'username'} />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input className="inp" type="password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && go()} placeholder="Enter password" />
          </div>

          {err && (
            <div style={{ background: 'var(--rubybg)', border: '1px solid var(--rubyddr)', color: 'var(--ruby)', padding: '8px 12px', borderRadius: 'var(--r)', fontSize: 12, marginBottom: 12 }}>
              {err}
            </div>
          )}

          <button className="btn btn-gold btn-lg btn-full" onClick={go} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In →'}
          </button>

          <div style={{ marginTop: 12, textAlign: 'center', fontSize: 11, color: 'var(--t3)', background: 'var(--s2)', borderRadius: 'var(--r)', padding: 8 }}>
            Demo: <span style={{ fontFamily: 'DM Mono, monospace', color: 'var(--t2)' }}>{DEMOS[role].u}</span> / <span style={{ fontFamily: 'DM Mono, monospace', color: 'var(--t2)' }}>{DEMOS[role].p}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
