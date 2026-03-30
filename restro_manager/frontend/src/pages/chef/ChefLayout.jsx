import { useState, useEffect, useRef } from 'react'
import Sidebar from '../../components/Sidebar'
import { Topbar, ToastContainer, useToast, StatusBadge, EmptyState } from '../../components/shared'
import { useAuth } from '../../utils/auth'
import { kitchenAPI, usersAPI, attendanceAPI } from '../../utils/api'
import { fmtCurrency, orderId, fmtDateTime } from '../../utils/helpers'

/* ─── AttendanceWidget ────────────────────── */
function AttendanceWidget({ toast, onStatusChange }) {
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(false)

  const loadStatus = async () => {
    try {
      const res = await attendanceAPI.status()
      setStatus(res.data)
      if (onStatusChange) onStatusChange(true)
    } catch {
      setStatus(null)
      if (onStatusChange) onStatusChange(false)
    }
  }

  useEffect(() => { loadStatus() }, [])

  const handleAction = async (action) => {
    setLoading(true)
    try {
      if (action === 'in') {
        const res = await attendanceAPI.clockIn()
        setStatus(res.data)
        if (onStatusChange) onStatusChange(true)
        toast('Clocked in successfully!', 'success', '🕒')
      } else {
        await attendanceAPI.clockOut()
        setStatus(null)
        if (onStatusChange) onStatusChange(false)
        toast('Clocked out successfully!', 'success', '🏠')
      }
    } catch (e) {
      toast(e.response?.data?.detail || 'Action failed', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="attendance-widget" style={{ 
      background: 'var(--s2)', padding: '10px 14px', borderRadius: 12, border: '1px solid var(--br)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 15, marginBottom: 14
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ fontSize: 18 }}>{status ? '🏢' : '🏠'}</div>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--t2)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Attendance</div>
          <div style={{ fontSize: 13, fontWeight: 600, color: status ? 'var(--emerald)' : 'var(--ruby)' }}>
            {status ? `Clocked In: ${fmtDateTime(status.clock_in)}` : 'Logged Out / Not at Work'}
          </div>
        </div>
      </div>
      <button 
        className={`btn ${status ? 'btn-ruby' : 'btn-em'} btn-sm`} 
        onClick={() => handleAction(status ? 'out' : 'in')}
        disabled={loading}
        style={{ minWidth: 100 }}
      >
        {loading ? '...' : status ? 'Clock Out' : 'Clock In'}
      </button>
    </div>
  )
}

/* ─── KitchenQueue (per-item) ──────────────────────────── */
function KitchenQueue({ user, toast, onRefresh }) {
  const { refreshUser } = useAuth()
  const [queue, setQueue] = useState([])        // pending + preparing items
  const [chefs, setChefs] = useState([])
  const [loading, setLoading] = useState(false)

  const load = async () => {
    const [q, c] = await Promise.all([
      kitchenAPI.queue().catch(() => ({ data: [] })),
      usersAPI.chefs().catch(() => ({ data: [] })),
    ])
    setQueue(q.data)
    setChefs(c.data)
  }
  useEffect(() => { load() }, [])
  useEffect(() => { const i = setInterval(load, 4000); return () => clearInterval(i) }, [])

  const pendingItems  = queue.filter(i => i.status === 'pending')
  const preparingItems = queue.filter(i => i.status === 'preparing')
  const myItems       = preparingItems.filter(i => i.chef_id === user.id)
  const othersItems   = preparingItems.filter(i => i.chef_id !== user.id)

  const chefStatus = chefs.find(c => c.id === user.id)?.status || user.status

  const toggleBreak = async () => {
    if (loading) return
    if (myItems.length > 0) { toast('Finish your current items before taking a break', 'warn', '⚠'); return }
    const next = chefStatus === 'break' ? 'free' : 'break'
    setLoading(true)
    try {
      await usersAPI.setMyStatus(next)
      await refreshUser()
      toast(next === 'break' ? 'You are now on break' : 'Break ended. You are available.', 'info')
      load(); onRefresh()
    } catch (e) { toast(e.response?.data?.detail || 'Failed', 'error') }
    finally { setLoading(false) }
  }

  const claim = async (itemId) => {
    setLoading(true)
    try {
      await kitchenAPI.claim(itemId)
      await refreshUser()
      toast('Item claimed! Start preparing.', 'info', '🍳')
      load(); onRefresh()
    } catch (e) { toast(e.response?.data?.detail || 'Failed to claim', 'error') }
    finally { setLoading(false) }
  }

  const markReady = async (itemId) => {
    setLoading(true)
    try {
      await kitchenAPI.markReady(itemId)
      await refreshUser()
      toast('Item marked ready!', 'success', '✓')
      load(); onRefresh()
    } catch (e) { toast(e.response?.data?.detail || 'Failed', 'error') }
    finally { setLoading(false) }
  }

  return (
    <div className="content">
      {/* Stats */}
      <div className="pgrid pgrid-3">
        <div className="stat-card">
          <div className="stat-label">My Status</div>
          <div className="stat-value" style={{ color: chefStatus === 'free' ? 'var(--emerald)' : chefStatus === 'break' ? 'var(--t2)' : 'var(--gold)' }}>
            {chefStatus === 'free' ? 'Free' : chefStatus === 'break' ? 'On Break' : 'Preparing'}
          </div>
          <div style={{ marginTop: 10 }}>
            <button className={`btn btn-sm ${chefStatus === 'break' ? 'btn-em' : 'btn-ghost'}`}
              onClick={toggleBreak} disabled={loading || myItems.length > 0}>
              {chefStatus === 'break' ? 'End Break' : 'Take Break'}
            </button>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Items</div>
          <div className="stat-value" style={{ color: 'var(--ruby)' }}>{pendingItems.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">My Items</div>
          <div className="stat-value" style={{ color: 'var(--gold)' }}>{myItems.length}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        {/* Left: Pending Queue */}
        <div>
          <div className="card">
            <div className="card-title" style={{ color: 'var(--ruby)' }}>
              Items Waiting
              {pendingItems.length > 0 && <span className="badge b-ruby">{pendingItems.length} waiting</span>}
            </div>
            {pendingItems.length === 0
              ? <EmptyState icon="✅" text="Kitchen is clear! No pending items." />
              : pendingItems.map(item => (
                <div className="order-card" key={item.id} style={{ borderColor: 'var(--rubyddr)' }}>
                  <div className="order-card-head">
                    <span className="order-card-id">
                      {orderId(item.order_id)} · Table {item.table_no}
                    </span>
                    <StatusBadge status="pending" />
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--t3)', marginBottom: 4 }}>
                    Waiter: {item.waiter?.name} · {new Date(item.order_created_at).toLocaleTimeString()}
                  </div>
                  {item.order_note && (
                    <div style={{ fontSize: 10, color: 'var(--gold)', marginBottom: 6, padding: '3px 6px', background: 'var(--goldbg)', borderRadius: 4 }}>
                      Note: {item.order_note}
                    </div>
                  )}
                  <div className="order-item-row" style={{ marginBottom: 8 }}>
                    <span style={{ fontWeight: 700, color: 'var(--t1)', fontSize: 13 }}>{item.name}</span>
                    <span style={{ color: 'var(--gold)', fontWeight: 700 }}>×{item.quantity}</span>
                    <span style={{ color: 'var(--t3)', fontFamily: 'DM Mono,monospace', fontSize: 11 }}>₹{item.price * item.quantity}</span>
                  </div>
                  <div style={{ marginTop: 8 }}>
                    {chefStatus === 'free'
                      ? <button className="btn btn-gold btn-full" onClick={() => claim(item.id)} disabled={loading}>
                          ▶ Claim &amp; Start
                        </button>
                      : <div style={{ fontSize: 11, color: 'var(--t3)', textAlign: 'center', padding: '6px', background: 'var(--s3)', borderRadius: 'var(--r)' }}>
                          {chefStatus === 'break' ? 'You are on break' : 'Finish your items first'}
                        </div>
                    }
                  </div>
                </div>
              ))
            }
          </div>

          {/* All Chefs Panel */}
          <div className="card">
            <div className="card-title">All Chefs</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {chefs.map(c => (
                <div key={c.id} className="chef-card" style={{ borderColor: c.id === user.id ? 'var(--emrddr)' : 'var(--br)' }}>
                  <div className="chef-avatar" style={{ background: c.status === 'free' ? 'var(--emerald)' : 'var(--gold)', color: '#080b12' }}>
                    {c.avatar || c.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="chef-name">{c.name}</div>
                  <StatusBadge status={c.status === 'free' ? 'free' : c.status === 'break' ? 'break' : 'busy'} />
                  {c.id === user.id && <div style={{ fontSize: 10, color: 'var(--emerald)', marginTop: 4 }}>← You</div>}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: My items + others */}
        <div>
          {/* My items being prepared */}
          {myItems.length > 0 && (
            <div className="card" style={{ borderColor: 'var(--goldbdr)', marginBottom: 14 }}>
              <div className="card-title" style={{ color: 'var(--gold)' }}>
                My Items
                <span className="badge b-gold"><span className="dot d-gold" />Preparing</span>
              </div>
              {myItems.map(item => (
                <div key={item.id} className="order-card" style={{ borderColor: 'var(--goldbdr)', marginBottom: 8 }}>
                  <div className="order-card-head">
                    <span className="order-card-id">{orderId(item.order_id)} · Table {item.table_no}</span>
                    <StatusBadge status="preparing" />
                  </div>
                  {item.order_note && (
                    <div style={{ fontSize: 10, color: 'var(--gold)', marginBottom: 4, padding: '3px 6px', background: 'var(--goldbg)', borderRadius: 4 }}>
                      Note: {item.order_note}
                    </div>
                  )}
                  <div className="order-item-row" style={{ marginBottom: 10 }}>
                    <span style={{ fontWeight: 700, color: 'var(--t1)', fontSize: 13 }}>{item.name}</span>
                    <span style={{ color: 'var(--gold)', fontWeight: 700 }}>×{item.quantity}</span>
                    <span style={{ color: 'var(--t3)', fontFamily: 'DM Mono,monospace', fontSize: 11 }}>₹{item.price * item.quantity}</span>
                  </div>
                  <button className="btn btn-em btn-full" onClick={() => markReady(item.id)} disabled={loading}>
                    ✓ Mark Item Ready
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Items other chefs are preparing */}
          <div className="card">
            <div className="card-title">Other Chefs Working</div>
            {othersItems.length === 0
              ? <EmptyState icon="🍳" text="No other chefs have items in progress" />
              : othersItems.map(item => {
                const chef = chefs.find(c => c.id === item.chef_id)
                return (
                  <div className="order-card" key={item.id} style={{ borderColor: 'var(--goldbdr)', marginBottom: 8 }}>
                    <div className="order-card-head">
                      <span className="order-card-id">{orderId(item.order_id)} · T{item.table_no}</span>
                      <StatusBadge status="preparing" />
                    </div>
                    <div className="order-item-row">
                      <span style={{ fontWeight: 600, color: 'var(--t1)' }}>{item.name}</span>
                      <span style={{ color: 'var(--gold)', fontWeight: 700 }}>×{item.quantity}</span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--t3)', marginTop: 4 }}>
                      Chef: {chef?.name || 'Unknown'}
                    </div>
                  </div>
                )
              })
            }
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── ChefHistory (per-item) ───────────────────────────── */
function ChefHistory({ user }) {
  const [history, setHistory] = useState([])
  useEffect(() => {
    kitchenAPI.completed().then(r => setHistory(r.data)).catch(() => {})
  }, [])
  const totalItems = history.reduce((s, i) => s + i.quantity, 0)
  const revenue = history.reduce((s, i) => s + i.price * i.quantity, 0)
  return (
    <div className="content">
      <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--t1)', marginBottom: 14, fontFamily: 'Playfair Display,serif' }}>My Completed Items</div>
      <div className="pgrid pgrid-3">
        <div className="stat-card"><div className="stat-label">Items Completed</div><div className="stat-value">{history.length}</div></div>
        <div className="stat-card"><div className="stat-label">Qty Cooked</div><div className="stat-value" style={{ color: 'var(--emerald)' }}>{totalItems}</div></div>
        <div className="stat-card"><div className="stat-label">Revenue</div><div className="stat-value" style={{ color: 'var(--gold)', fontSize: 20 }}>{fmtCurrency(revenue)}</div></div>
      </div>
      {history.length === 0
        ? <div className="card"><EmptyState icon="✅" text="No completed items yet" /></div>
        : history.map(item => (
          <div className="order-card" key={item.id} style={{ borderColor: 'var(--emrddr)', marginBottom: 8 }}>
            <div className="order-card-head">
              <span className="order-card-id">{orderId(item.order_id)} · Table {item.table_no}</span>
              <StatusBadge status="ready" />
            </div>
            <div className="order-item-row">
              <span style={{ fontWeight: 600, color: 'var(--t1)' }}>{item.name}</span>
              <span style={{ color: 'var(--gold)', fontWeight: 700 }}>×{item.quantity}</span>
              <span style={{ color: 'var(--t3)', fontFamily: 'DM Mono,monospace' }}>{fmtCurrency(item.price * item.quantity)}</span>
            </div>
            <div style={{ fontSize: 10, color: 'var(--t3)', marginTop: 4, fontFamily: 'DM Mono,monospace' }}>
              {item.completed_at ? new Date(item.completed_at).toLocaleString() : ''}
            </div>
          </div>
        ))
      }
    </div>
  )
}

/* ─── ChefLayout ───────────────────────────────────────── */
export default function ChefLayout() {
  const { user } = useAuth()
  const [page, setPage] = useState('dashboard')
  const [collapsed, setCollapsed] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [pendingCount, setPendingCount] = useState(0)
  const [clockedIn, setClockedIn] = useState(false)
  const { toasts, add: toast, remove } = useToast()
  const notifRef = useRef(null)

  const onRefresh = () =>
    kitchenAPI.queue()
      .then(r => setPendingCount(r.data.filter(i => i.status === 'pending').length))
      .catch(() => {})

  useEffect(() => { onRefresh(); const i = setInterval(onRefresh, 5000); return () => clearInterval(i) }, [])

  useEffect(() => {
    const handler = e => { if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const notifications = Array.from({ length: Math.min(pendingCount, 3) }, () => ({
    title: 'New item waiting in queue',
    desc: 'Click Kitchen Queue to claim and start preparing',
    color: 'var(--ruby)'
  }))

  return (
    <div className="app">
      <Sidebar page={page} setPage={setPage} collapsed={collapsed} setCollapsed={setCollapsed} badges={{ dashboard: pendingCount }} />
      <div className="main-area" style={{ position: 'relative' }}>
        <ToastContainer toasts={toasts} remove={remove} />
        <div ref={notifRef}>
          <Topbar title={page === 'history' ? 'My History' : 'Kitchen Queue'} user={user} pendingCount={pendingCount} notifications={notifications} onNotifClick={() => setNotifOpen(!notifOpen)} notifOpen={notifOpen} />
        </div>
        <div style={{ padding: '0 20px' }}>
          <AttendanceWidget toast={toast} onStatusChange={setClockedIn} />
        </div>
        {clockedIn ? (
          page === 'dashboard'
            ? <KitchenQueue user={user} toast={toast} onRefresh={onRefresh} />
            : <ChefHistory user={user} />
        ) : (
          <div className="content">
            <EmptyState icon="🕒" text="Please clock in to view your kitchen queue and history" />
          </div>
        )}
      </div>
    </div>
  )
}
