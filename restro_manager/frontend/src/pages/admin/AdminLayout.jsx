import { useState, useEffect, useRef } from 'react'
import Sidebar from '../../components/Sidebar'
import { Topbar, ToastContainer, useToast, StatusBadge, Avatar, EmptyState, Modal, ReceiptModal } from '../../components/shared'
import { useAuth } from '../../utils/auth'
import { usersAPI, menuAPI, ordersAPI, reservationsAPI, attendanceAPI, tablesAPI } from '../../utils/api'
import TableManagement from './TableManagement'
import { fmtCurrency, fmtDateTime, orderId, initials } from '../../utils/helpers'

/* ─── AttendanceLogs ──────────────────────── */
function AttendanceLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(false)
  const load = () => { setLoading(true); attendanceAPI.logs().then(r => setLogs(r.data)).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [])

  return (
    <div className="content">
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
        <div style={{ fontSize:15, fontWeight:700, color:'var(--t1)', fontFamily:'Playfair Display,serif' }}>Attendance History</div>
        <button className="btn btn-ghost btn-xs" onClick={load}>🔄 Refresh</button>
      </div>
      <div className="card">
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Staff Member</th>
                <th>Role</th>
                <th>Clock In</th>
                <th>Clock Out</th>
                <th>Duration</th>
              </tr>
            </thead>
            <tbody>
              {loading && logs.length === 0 ? <tr><td colSpan={5}><div style={{ textAlign:'center', padding:20 }}>Loading logs...</div></td></tr> :
                logs.length === 0 ? <tr><td colSpan={5}><EmptyState icon="🕒" text="No attendance logs found" /></td></tr> :
                logs.map(log => {
                  const duration = log.clock_out 
                    ? Math.round((new Date(log.clock_out) - new Date(log.clock_in)) / 60000)
                    : null
                  return (
                    <tr key={log.id}>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <Avatar initials={log.user?.avatar || log.user?.name[0]} color={log.user?.role==='chef'?'em':'sap'} size={28} />
                          <div>
                            <div style={{ fontWeight:600, color:'var(--t1)' }}>{log.user?.name}</div>
                            <div style={{ fontSize:10, color:'var(--t3)' }}>@{log.user?.username}</div>
                          </div>
                        </div>
                      </td>
                      <td><span className={`badge ${log.user?.role==='chef'?'b-em':'b-sap'}`}>{log.user?.role}</span></td>
                      <td className="mono" style={{ fontSize:11 }}>{fmtDateTime(log.clock_in)}</td>
                      <td className="mono" style={{ fontSize:11 }}>{log.clock_out ? fmtDateTime(log.clock_out) : <span style={{ color:'var(--emerald)', fontWeight:700 }}>Active Now</span>}</td>
                      <td>{duration !== null ? <span style={{ fontSize:11, color:'var(--t2)' }}>{Math.floor(duration/60)}h {duration%60}m</span> : '—'}</td>
                    </tr>
                  )
                })
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

/* ─── AdminDashboard ──────────────────────── */
function AdminDashboard({ orders, users, clockedInIds }) {
  const allChefs = users.filter(u => u.role === 'chef')
  const allWaiters = users.filter(u => u.role === 'waiter')
  const allHousekeeping = users.filter(u => u.role === 'housekeeping')
  const chefs = allChefs.filter(c => clockedInIds.has(c.id))
  const waiters = allWaiters.filter(u => clockedInIds.has(u.id))
  const activeHousekeeping = allHousekeeping.filter(h => clockedInIds.has(h.id))
  const revenue = orders.filter(o => o.status === 'paid').reduce((s, o) => s + (o.bill?.grand_total || 0), 0)
  const activeOrders = orders.filter(o => ['pending','preparing','ready'].includes(o.status))
  const statusCounts = {}
  orders.forEach(o => { statusCounts[o.status] = (statusCounts[o.status] || 0) + 1 })

  return (
    <div className="content">
      <div className="pgrid pgrid-4">
        {[
          ['📋', 'var(--goldbg)', 'Total Orders', orders.length, `${activeOrders.length} active`, 'var(--t1)'],
          ['👨‍🍳', 'var(--emrbg)', 'Free Chefs', chefs.filter(c => c.status === 'free').length, `${chefs.length} total`, 'var(--emerald)'],
          ['🍽️', 'var(--sapbg)', 'Active Tables', activeOrders.length, 'open orders', 'var(--sapphire)'],
          ['💰', 'var(--cyanbg)', 'Total Revenue', fmtCurrency(revenue), `${orders.filter(o=>o.status==='paid').length} paid`, 'var(--cyan)'],
        ].map(([icon, bg, label, val, sub, color], i) => (
          <div className="stat-card" key={i}>
            <div className="stat-icon" style={{ background: bg }}>{icon}</div>
            <div className="stat-label">{label}</div>
            <div className="stat-value" style={{ color: i > 0 ? color : undefined, fontSize: i === 3 ? 20 : undefined }}>{val}</div>
            <div className="stat-sub">{sub}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
        <div className="card">
          <div className="card-title">Order Pipeline</div>
          {[['pending','var(--t2)'],['preparing','var(--gold)'],['ready','var(--sapphire)'],['billed','var(--violet)'],['paid','var(--emerald)']].map(([s, c]) => (
            <div className="progress-row" key={s}>
              <div style={{ minWidth: 80 }}><StatusBadge status={s} /></div>
              <div className="progress-bar"><div className="progress-fill" style={{ width: `${orders.length ? Math.round(((statusCounts[s]||0)/orders.length)*100) : 0}%`, background: c }} /></div>
              <div className="progress-val">{statusCounts[s] || 0}</div>
            </div>
          ))}
        </div>
        <div className="card">
          <div className="card-title">Chef Status</div>
          {chefs.map(c => (
            <div key={c.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'9px 0', borderBottom:'1px solid var(--br)' }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <Avatar initials={c.avatar || c.name[0]} color={c.status==='free'?'em':'gold'} size={30} />
                <div>
                  <div style={{ fontSize:12, fontWeight:600, color:'var(--t1)' }}>{c.name}</div>
                  <div style={{ fontSize:10, color:'var(--t3)', fontFamily:'DM Mono,monospace' }}>{c.username}</div>
                </div>
              </div>
              <StatusBadge status={c.status === 'free' ? 'free' : 'busy'} />
            </div>
          ))}
        </div>
        <div className="card">
          <div className="card-title">Waiter Status</div>
          {waiters.map(w => (
            <div key={w.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'9px 0', borderBottom:'1px solid var(--br)' }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <Avatar initials={w.avatar || w.name[0]} color='sap' size={30} />
                <div>
                  <div style={{ fontSize:12, fontWeight:600, color:'var(--t1)' }}>{w.name}</div>
                  <div style={{ fontSize:10, color:'var(--t3)' }}>{orders.filter(o=>o.waiter_id===w.id&&!['paid','cancelled'].includes(o.status)).length} active</div>
                </div>
              </div>
              <StatusBadge status={w.status === 'free' ? 'free' : 'busy'} />
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 18 }}>
        {[
          {
            label: 'Waiters',
            total: allWaiters.length,
            active: waiters.length,
            color: 'var(--sap)'
          },
          {
            label: 'Chefs',
            total: allChefs.length,
            active: chefs.length,
            color: 'var(--em)'
          },
          {
            label: 'Housekeeping',
            total: allHousekeeping.length,
            active: activeHousekeeping.length,
            color: 'var(--gold)'
          }
        ].map(card => (
          <div key={card.label} className="card" style={{ flex: '1 1 200px', padding: '14px 16px' }}>
            <div style={{ fontSize: 12, color: 'var(--t3)' }}>{card.label}</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: card.color }}>{card.total}</div>
            <div style={{ fontSize: 11, color: 'var(--t2)', marginTop: 2 }}>Active now: {card.active}</div>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="card-title">Recent Orders</div>
        <div className="tbl-wrap">
          <table>
            <thead><tr><th>Order</th><th>Table</th><th>Waiter</th><th>Items</th><th>Subtotal</th><th>Grand Total</th><th>Status</th><th>Time</th></tr></thead>
            <tbody>
              {orders.length === 0 ? <tr><td colSpan={8}><EmptyState icon="📋" text="No orders yet" /></td></tr> :
                orders.slice().reverse().slice(0, 12).map(o => {
                  const w = o.waiter
                  return (
                    <tr key={o.id}>
                      <td><span className="mono" style={{ color:'var(--gold)', fontWeight:700 }}>{orderId(o.id)}</span></td>
                      <td>Table {o.table_no}</td>
                      <td>{w?.name || '—'}</td>
                      <td><span className="badge b-gray">{o.items?.length || 0} items</span></td>
                      <td>{fmtCurrency(o.subtotal)}</td>
                      <td style={{ color:'var(--cyan)', fontWeight:700 }}>{o.bill ? fmtCurrency(o.bill.grand_total) : '—'}</td>
                      <td><StatusBadge status={o.status} /></td>
                      <td style={{ fontSize:10, color:'var(--t3)', fontFamily:'DM Mono,monospace' }}>{new Date(o.created_at).toLocaleTimeString()}</td>
                    </tr>
                  )
                })
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

/* ─── Analytics ──────────────────────────── */
function Analytics({ orders, menu }) {
  const [range, setRange] = useState('month')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const getBounds = () => {
    const now = new Date()
    switch (range) {
      case 'today': {
        const from = new Date(now)
        from.setHours(0, 0, 0, 0)
        const to = new Date(now)
        to.setHours(23, 59, 59, 999)
        return { from, to }
      }
      case 'week': {
        const from = new Date(now)
        from.setDate(from.getDate() - 6)
        from.setHours(0, 0, 0, 0)
        const to = new Date(now)
        to.setHours(23, 59, 59, 999)
        return { from, to }
      }
      case 'month': {
        const from = new Date(now.getFullYear(), now.getMonth(), 1)
        const to = new Date(now)
        to.setHours(23, 59, 59, 999)
        return { from, to }
      }
      case 'custom': {
        const from = customFrom ? new Date(customFrom) : new Date(0)
        const to = customTo ? new Date(customTo) : new Date()
        to.setHours(23, 59, 59, 999)
        return { from, to }
      }
      default:
        return { from: new Date(0), to: new Date() }
    }
  }
  const bounds = getBounds()
  const filtered = orders.filter(o => {
    if (!o.created_at) return false
    const created = new Date(o.created_at)
    return created >= bounds.from && created <= bounds.to
  })
  const paid = filtered.filter(o => o.status === 'paid')
  const revenue = paid.reduce((s, o) => s + (o.bill?.grand_total || 0), 0)
  const avgOrder = paid.length ? Math.round(revenue / paid.length) : 0
  const itemCounts = {}
  paid.forEach(o => o.items?.forEach(i => { itemCounts[i.name] = (itemCounts[i.name] || 0) + i.quantity }))
  const top5 = Object.entries(itemCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const maxQty = top5[0]?.[1] || 1
  const catRevenue = {}
  paid.forEach(o => o.items?.forEach(i => {
    const m = menu.find(x => x.id === i.menu_item_id)
    if (m) catRevenue[m.category] = (catRevenue[m.category] || 0) + (i.price * i.quantity)
  }))
  const catEntries = Object.entries(catRevenue).sort((a, b) => b[1] - a[1])
  const maxCatRev = catEntries[0]?.[1] || 1
  const payM = { cash: 0, card: 0, upi: 0 }
  paid.forEach(o => { if (o.bill?.payment_method) payM[o.bill.payment_method] = (payM[o.bill.payment_method] || 0) + 1 })
  const rangeLabel = { today: 'Today', week: 'Last 7 Days', month: 'This Month', custom: 'Custom Range' }

  return (
    <div className="content">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
        {['today', 'week', 'month', 'custom'].map(r => (
          <button
            key={r}
            className={`btn btn-xs ${range === r ? 'btn-gold' : 'btn-ghost'}`}
            onClick={() => setRange(r)}
          >
            {rangeLabel[r]}
          </button>
        ))}
      </div>
      {range === 'custom' && (
        <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
          <label style={{ fontSize: 12, color: 'var(--t3)' }}>
            From
            <input
              type="date"
              value={customFrom}
              onChange={e => setCustomFrom(e.target.value)}
              className="form-input"
              style={{ marginTop: 4 }}
            />
          </label>
          <label style={{ fontSize: 12, color: 'var(--t3)' }}>
            To
            <input
              type="date"
              value={customTo}
              onChange={e => setCustomTo(e.target.value)}
              className="form-input"
              style={{ marginTop: 4 }}
            />
          </label>
        </div>
      )}
      <div className="pgrid pgrid-4">
        {[
          ['Total Revenue', fmtCurrency(revenue), 'var(--gold)'],
          ['Avg Order Value', fmtCurrency(avgOrder), 'var(--cyan)'],
          ['Paid Orders', paid.length, 'var(--emerald)'],
          ['Menu Items', menu.length, 'var(--t1)'],
        ].map(([l,v,c],i) => (
          <div className="stat-card" key={i}>
            <div className="stat-label">{l}</div>
            <div className="stat-value" style={{ color:c, fontSize: i<2?20:undefined }}>{v}</div>
          </div>
        ))}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
        <div className="card">
          <div className="card-title">Top Selling Items</div>
          {top5.length === 0 ? <EmptyState icon="📊" text="No sales data yet" /> :
            top5.map(([name, qty]) => (
              <div className="progress-row" key={name}>
                <div className="progress-label">{name}</div>
                <div className="progress-bar"><div className="progress-fill" style={{ width:`${(qty/maxQty)*100}%`, background:'var(--gold)' }} /></div>
                <div className="progress-val">{qty}</div>
              </div>
            ))
          }
        </div>
        <div className="card">
          <div className="card-title">Revenue by Category</div>
          {catEntries.length === 0 ? <EmptyState icon="💰" text="No revenue data" /> :
            catEntries.map(([cat, val]) => (
              <div className="progress-row" key={cat}>
                <div className="progress-label">{cat}</div>
                <div className="progress-bar"><div className="progress-fill" style={{ width:`${(val/maxCatRev)*100}%`, background:'var(--cyan)' }} /></div>
                <div className="progress-val">{fmtCurrency(val)}</div>
              </div>
            ))
          }
        </div>
        <div className="card">
          <div className="card-title">Payment Methods</div>
          <div style={{ display:'flex', gap:10 }}>
            {[['cash','💵','Cash','var(--gold)'],['card','💳','Card','var(--sapphire)'],['upi','📱','UPI','var(--violet)']].map(([m,i,l,c]) => (
              <div key={m} style={{ flex:1, background:'var(--s2)', border:'1px solid var(--br)', borderRadius:'var(--r2)', padding:14, textAlign:'center' }}>
                <div style={{ fontSize:20, marginBottom:6 }}>{i}</div>
                <div style={{ fontSize:22, fontWeight:700, color:c, fontFamily:'DM Mono,monospace' }}>{payM[m]}</div>
                <div style={{ fontSize:11, color:'var(--t3)', marginTop:4 }}>{l}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-title">Order Distribution</div>
          {['pending','preparing','ready','billed','paid','cancelled'].map(s => {
            const cnt = orders.filter(o => o.status === s).length
            return cnt > 0 ? (
              <div key={s} style={{ display:'flex', justifyContent:'space-between', padding:'7px 0', borderBottom:'1px solid var(--br)', alignItems:'center' }}>
                <StatusBadge status={s} />
                <span style={{ fontWeight:700, color:'var(--t1)', fontFamily:'DM Mono,monospace' }}>{cnt}</span>
              </div>
            ) : null
          })}
          {orders.length === 0 && <EmptyState icon="📊" text="No data yet" />}
        </div>
      </div>
    </div>
  )
}

/* ─── StaffManager ────────────────────────── */
function StaffManager({ toast }) {
  const [users, setUsers] = useState([])
  const [clockedInIds, setClockedInIds] = useState(new Set())
  const [tab, setTab] = useState('all')
  const [show, setShow] = useState(false)
  const [created, setCreated] = useState(null)
  const [form, setForm] = useState({ name:'', username:'', role:'waiter' })

  const load = () => {
    usersAPI.list().then(r => setUsers(r.data)).catch(() => {})
    attendanceAPI.logs().then(r => {
      const active = new Set(r.data.filter(l => !l.clock_out).map(l => l.user_id || l.user?.id))
      setClockedInIds(active)
    }).catch(() => {})
  }
  useEffect(() => { load() }, [])
  const save = async () => {
    if (!form.name || !form.username) { toast('Fill all required fields','warn','⚠'); return }
    if (form.name.trim().length < 2) { toast('Name must be at least 2 characters','warn','⚠'); return }
    if (form.username.trim().length < 4) { toast('Username must be at least 4 characters','warn','⚠'); return }

    const payload = { ...form }
    try {
      const res = await usersAPI.create(payload)
      const createdUser = res.data?.user || res.data
      const appPassword = res.data?.app_password
      toast(`${createdUser?.name || form.name} added as ${form.role}`,'success','?')
      load(); setShow(false); setForm({ name:'', username:'', role:'waiter' })
      if (appPassword) setCreated({ user: createdUser, app_password: appPassword })
    }
    catch (e) {
      const detail = e.response?.data?.detail
      const msg =
        Array.isArray(detail) ? (detail[0]?.msg || 'Validation error') :
        (typeof detail === 'string' ? detail : null) ||
        'Failed to create user'
      toast(msg,'error','?')
    }
  }

  const del = async id => { if (!confirm('Delete this staff member?')) return; await usersAPI.delete(id); load(); toast('Staff member removed','info') }
  const tog = async (id, active) => { await usersAPI.update(id, { active: !active }); load() }
  const resetPwd = async id => {
    const pwd = prompt('Enter new password (min 3 characters):')
    if (pwd == null) return
    if (pwd.length < 3) { toast('Password must be at least 3 characters','warn','⚠'); return }
    await usersAPI.resetPassword(id, pwd)
    toast('Password reset successfully','info','🔑')
  }
  const assignTables = async u => {
    const t = prompt(`Enter table numbers for ${u.name} (comma separated, e.g. 1,2):`, u.assigned_tables || '')
    if (t === null) return
    try {
      await usersAPI.update(u.id, { assigned_tables: t.trim() })
      toast(`Tables assigned to ${u.name}`,'success','🍽️')
      load()
    } catch (e) { toast('Failed to assign tables','error') }
  }
  const filtered = users.filter(u => tab === 'all' || u.role === tab)
  const rclr = { waiter:'b-sap', chef:'b-em', housekeeping:'b-gray' }
  const getCount = (role) => users.filter(u => u.role === role).length
  return (
    <div className="content">
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
        <div style={{ fontSize:15, fontWeight:700, color:'var(--t1)', fontFamily:'Playfair Display,serif' }}>Staff Management</div>
        <button className="btn btn-gold" onClick={() => setShow(true)}>+ Add Staff</button>
      </div>
      <div className="tabs">
        {['all','waiter','chef','housekeeping'].map(t => (
          <div key={t} className={`tab ${tab===t?'active':''}`} onClick={() => setTab(t)} style={{ textTransform:'capitalize' }}>
            {t === 'all' ? `All (${users.length})` : `${t} (${getCount(t)})`}
          </div>
        ))}
      </div>
      <div className="card">
        <div className="tbl-wrap">
          <table>
            <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Tables</th><th>Status</th><th>Active</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.length === 0 ? <tr><td colSpan={6}><EmptyState icon="👥" text="No staff in this category" /></td></tr> :
                filtered.map(u => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                        <Avatar initials={u.avatar || u.name[0]} color={u.role==='waiter'?'sap':u.role==='chef'?'em':'gold'} size={28} />
                        <span style={{ fontWeight:600, color:'var(--t1)' }}>{u.name}</span>
                      </div>
                    </td>
                    <td><span className="mono" style={{ fontSize:11 }}>{u.username}</span></td>
                    <td><span className={`badge ${rclr[u.role]||'b-gray'}`}>{u.role}</span></td>
                    <td>{u.role === 'waiter' ? <span className="mono" style={{ fontSize:11, color:'var(--gold)' }}>{u.assigned_tables || 'All'}</span> : <span className="badge b-gray" style={{ opacity:0.3 }}>—</span>}</td>
                    <td>{u.status ? <StatusBadge status={u.status==='free'?'free':'busy'} /> : <span className="badge b-gray">—</span>}</td>
                    <td>
                      {!u.active ? <span className="badge b-ruby">Disabled</span> :
                       clockedInIds.has(u.id) ? <span className="badge b-em" style={{ fontWeight: 700 }}>Active Now</span> :
                       <span className="badge b-gray">Offline</span>}
                    </td>
                    <td>
                      <div style={{ display:'flex', gap:5, flexWrap:'wrap' }}>
                        <button className={`btn btn-sm ${u.active?'btn-ruby':'btn-em'}`} onClick={() => tog(u.id, u.active)}>{u.active?'Disable':'Enable'}</button>
                        {u.role === 'waiter' && <button className="btn btn-sm btn-gold" onClick={() => assignTables(u)}>Tables</button>}
                        <button className="btn btn-sm btn-ghost" onClick={() => resetPwd(u.id)}>Reset Pwd</button>
                        <button className="btn btn-sm btn-ruby" onClick={() => del(u.id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
      </div>
      {show && (
        <Modal title="Add Staff Member" onClose={() => setShow(false)}>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Full Name *</label><input className="inp" value={form.name} onChange={e => setForm({...form,name:e.target.value})} placeholder="e.g. John Smith" /></div>
            <div className="form-group"><label className="form-label">Username *</label><input className="inp" value={form.username} onChange={e => setForm({...form,username:e.target.value})} placeholder="e.g. john01" /></div>
          </div>
          <div className="form-row">
            
            <div className="form-group"><label className="form-label">Role</label>
              <select className="sel" value={form.role} onChange={e => setForm({...form, role: e.target.value })}>
                <option value="waiter">Waiter</option>
                <option value="chef">Chef</option>
                <option value="housekeeping">Housekeeping</option>
              </select>
            </div>
          </div>
          <div style={{ fontSize: 11, color: 'var(--t3)', marginTop: 4 }}>
            App password will be generated after you add staff.
          </div>
          <div className="modal-footer">
            <button className="btn btn-gold" style={{ flex:1 }} onClick={save}>Add Staff</button>
            <button className="btn btn-ghost" onClick={() => setShow(false)}>Cancel</button>
          </div>
        </Modal>
      )}
      {created?.app_password && (
        <Modal title="App Password (One-time)" onClose={() => setCreated(null)} maxWidth={480}>
          <div style={{ fontSize: 12, color: 'var(--t2)', marginBottom: 12 }}>
            Share these credentials with the staff member. This password is shown only once.
          </div>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input className="inp" value={created.user?.username || ''} readOnly />
          </div>
          <div className="form-group">
            <label className="form-label">App Password</label>
            <input className="inp" value={created.app_password} readOnly />
          </div>
          <div className="modal-footer">
            <button className="btn btn-gold" style={{ flex:1 }} onClick={async () => {
              try { await navigator.clipboard.writeText(created.app_password); toast('Copied to clipboard','info','????') }
              catch { toast('Copy failed','warn','?') }
            }}>Copy</button>
            <button className="btn btn-ghost" onClick={() => setCreated(null)}>Close</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ─── MenuManager ─────────────────────────── */
function MenuManager({ toast }) {
  const [menu, setMenu] = useState([])
  const [tab, setTab] = useState('All')
  const [show, setShow] = useState(false)
  const [edit, setEdit] = useState(null)
  const [form, setForm] = useState({ name:'', category:'', price:'', description:'', is_veg:true })
  const load = () => menuAPI.list({ active_only: false }).then(r => setMenu(r.data)).catch(() => {})
  useEffect(() => { load() }, [])
  const openAdd = () => { setEdit(null); setForm({ name:'',category:'',price:'',description:'',is_veg:true }); setShow(true) }
  const openEdit = m => { setEdit(m); setForm({ name:m.name,category:m.category,price:m.price,description:m.description,is_veg:m.is_veg }); setShow(true) }
  const save = async () => {
    if (!form.name || !form.price || !form.category) { toast('Fill all required fields','warn'); return }
    try {
      if (edit) { await menuAPI.update(edit.id, {...form,price:+form.price}); toast(`${form.name} updated`,'success','✓') }
      else { await menuAPI.create({...form,price:+form.price}); toast(`${form.name} added`,'success','✓') }
      load(); setShow(false)
    } catch (e) { toast(e.response?.data?.detail||'Failed','error') }
  }
  const del = async id => { await menuAPI.delete(id); load(); toast('Item removed','info') }
  const cats = ['All', ...new Set(menu.map(m => m.category))]
  const filtered = tab === 'All' ? menu : menu.filter(m => m.category === tab)
  return (
    <div className="content">
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
        <div style={{ fontSize:15, fontWeight:700, color:'var(--t1)', fontFamily:'Playfair Display,serif' }}>Menu Management <span style={{ fontSize:12, color:'var(--t3)', fontWeight:400 }}>({menu.length} items)</span></div>
        <button className="btn btn-gold" onClick={openAdd}>+ Add Item</button>
      </div>
      <div className="tabs">{cats.map(c => <div key={c} className={`tab ${tab===c?'active':''}`} onClick={() => setTab(c)}>{c}</div>)}</div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10 }}>
        {filtered.map(m => (
          <div key={m.id} className="card" style={{ marginBottom:0, padding:14 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:6 }}>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:9, color:'var(--t3)', textTransform:'uppercase', letterSpacing:'0.8px', marginBottom:3 }}>{m.category}</div>
                <div style={{ fontSize:13, fontWeight:600, color:'var(--t1)', lineHeight:1.3 }}>{m.name}</div>
                {m.description && <div style={{ fontSize:11, color:'var(--t3)', marginTop:2 }}>{m.description}</div>}
              </div>
              <span style={{ fontSize:9, background:m.is_veg?'var(--emrbg)':'var(--rubybg)', color:m.is_veg?'var(--emerald)':'var(--ruby)', border:`1px solid ${m.is_veg?'var(--emrddr)':'var(--rubyddr)'}`, borderRadius:4, padding:'2px 5px', fontWeight:700, marginLeft:6, flexShrink:0 }}>{m.is_veg?'VEG':'NON'}</span>
            </div>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:8 }}>
              <span style={{ fontSize:15, fontWeight:700, color:'var(--gold)', fontFamily:'DM Mono,monospace' }}>₹{m.price}</span>
              <div style={{ display:'flex', gap:5 }}>
                <button className="btn btn-sm btn-ghost" onClick={() => openEdit(m)}>Edit</button>
                <button className="btn btn-sm btn-ruby" onClick={() => del(m.id)}>Del</button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {show && (
        <Modal title={edit ? 'Edit Menu Item' : 'Add Menu Item'} onClose={() => setShow(false)}>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Item Name *</label><input className="inp" value={form.name} onChange={e => setForm({...form,name:e.target.value})} /></div>
            <div className="form-group"><label className="form-label">Category *</label><input className="inp" value={form.category} onChange={e => setForm({...form,category:e.target.value})} placeholder="e.g. Mains" /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Price (₹) *</label><input className="inp" type="number" value={form.price} onChange={e => setForm({...form,price:e.target.value})} /></div>
            <div className="form-group"><label className="form-label">Type</label>
              <select className="sel" value={form.is_veg?'veg':'nonveg'} onChange={e => setForm({...form,is_veg:e.target.value==='veg'})}>
                <option value="veg">Vegetarian</option><option value="nonveg">Non-Vegetarian</option>
              </select>
            </div>
          </div>
          <div className="form-group"><label className="form-label">Description</label><input className="inp" value={form.description} onChange={e => setForm({...form,description:e.target.value})} placeholder="Short description..." /></div>
          <div className="modal-footer">
            <button className="btn btn-gold" style={{ flex:1 }} onClick={save}>{edit?'Save Changes':'Add to Menu'}</button>
            <button className="btn btn-ghost" onClick={() => setShow(false)}>Cancel</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ─── TablesView ──────────────────────────── */
function TablesView({ orders, tables = [] }) {
  const active = orders.filter(o => !['paid','cancelled'].includes(o.status))
  const displayTables = tables.length > 0 ? tables.map(t => {
    const o = active.find(x => x.table_no === t.number)
    return { ...t, status: o ? 'occupied' : 'free', order: o }
  }) : Array.from({ length: 20 }, (_, i) => {
    const o = active.find(x => x.table_no === i + 1)
    return { id: i + 1, number: i + 1, status: o ? 'occupied' : 'free', order: o, size: 'medium' }
  })
  return (
    <div className="content">
      <div style={{ fontSize:15, fontWeight:700, color:'var(--t1)', marginBottom:16, fontFamily:'Playfair Display,serif' }}>Restaurant Floor Plan</div>
      <div style={{ display:'flex', gap:12, marginBottom:16 }}>
        {[['free','var(--emerald)','var(--emrbg)','Free'],['busy','var(--gold)','var(--goldbg)','Reserved']].map(([s,c,bg,l]) => (
          <div key={s} style={{ display:'flex', alignItems:'center', gap:6, fontSize:12, color:'var(--t2)' }}>
            <div style={{ width:12, height:12, borderRadius:3, background:bg, border:`1px solid ${c}` }}></div>{l}
          </div>
        ))}
      </div>
      <div className="table-grid">
        {displayTables.map(t => (
          <div key={t.id} className={`table-card ${t.status}`}>
            <div style={{ position:'absolute', top:8, left:8, fontSize:14 }}>
              {t.size === 'small' ? '☕' : t.size === 'medium' ? '🍽️' : t.size === 'queen' ? '👑' : '🏰'}
            </div>
            <div className="table-num" style={{ color: t.status==='occupied'?'var(--gold)':'var(--t2)' }}>{t.number}</div>
            <div style={{ fontSize:10, color:'var(--t3)', marginBottom:6 }}>{t.size?.toUpperCase()} Table</div>
            <StatusBadge status={t.status==='free'?'free':'busy'} />
            {t.order && <div style={{ marginTop:6, fontSize:10 }}><div className="mono">{orderId(t.order.id)}</div><StatusBadge status={t.order.status} /></div>}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─── AllOrders ───────────────────────────── */
function AllOrders({ orders }) {
  const [filter, setFilter] = useState('all')
  const filtered = filter === 'all' ? orders : orders.filter(o => o.status === filter)
  return (
    <div className="content">
      <div style={{ fontSize:15, fontWeight:700, color:'var(--t1)', marginBottom:14, fontFamily:'Playfair Display,serif' }}>All Orders</div>
      <div className="tabs">
        {['all','pending','preparing','ready','billed','paid','cancelled'].map(s => (
          <div key={s} className={`tab ${filter===s?'active':''}`} onClick={() => setFilter(s)} style={{ textTransform:'capitalize' }}>{s}</div>
        ))}
      </div>
      <div className="card">
        <div className="tbl-wrap">
          <table>
            <thead><tr><th>Order</th><th>Table</th><th>Waiter</th><th>Chef</th><th>Items</th><th>Subtotal</th><th>Grand Total</th><th>Payment</th><th>Status</th><th>Time</th></tr></thead>
            <tbody>
              {filtered.length === 0 ? <tr><td colSpan={10}><EmptyState icon="📋" text="No orders" /></td></tr> :
                filtered.slice().reverse().map(o => (
                  <tr key={o.id}>
                    <td><span className="mono" style={{ color:'var(--gold)', fontWeight:700 }}>{orderId(o.id)}</span></td>
                    <td>T{o.table_no}</td>
                    <td style={{ fontSize:12 }}>{o.waiter?.name || '—'}</td>
                    <td style={{ fontSize:12 }}>{o.chef?.name || '—'}</td>
                    <td>{o.items?.length || 0}</td>
                    <td>{fmtCurrency(o.subtotal)}</td>
                    <td style={{ color:'var(--cyan)', fontWeight:700 }}>{o.bill ? fmtCurrency(o.bill.grand_total) : '—'}</td>
                    <td>{o.bill ? <span className="badge b-gray">{o.bill.payment_method?.toUpperCase()}</span> : '—'}</td>
                    <td><StatusBadge status={o.status} /></td>
                    <td style={{ fontSize:10, color:'var(--t3)', fontFamily:'DM Mono,monospace' }}>{new Date(o.created_at).toLocaleTimeString()}</td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

/* ─── Reservations ────────────────────────── */
function Reservations({ toast, tables = [] }) {
  const [reservations, setReservations] = useState([])
  const [show, setShow] = useState(false)
  const [form, setForm] = useState({ guest_name:'', phone:'', date:'', time:'', guests:2, table_no:1, notes:'' })
  const formatPhone = value => value.replace(/\D/g, '').slice(0, 10)
  const load = () => reservationsAPI.list().then(r => setReservations(r.data)).catch(() => {})
  useEffect(() => { load() }, [])
  const save = async () => {
    if (!form.guest_name || !form.date || !form.time) { toast('Fill required fields','warn'); return }
    if (form.phone && form.phone.length !== 10) { toast('Phone number must be 10 digits','warn'); return }
    try { await reservationsAPI.create(form); toast(`Reservation for ${form.guest_name} confirmed`,'success','📅'); load(); setShow(false) }
    catch (e) { toast('Failed','error') }
  }
  const cancel = async id => { await reservationsAPI.cancel(id); load(); toast('Reservation cancelled','info') }
  return (
    <div className="content">
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
        <div style={{ fontSize:15, fontWeight:700, color:'var(--t1)', fontFamily:'Playfair Display,serif' }}>Reservations</div>
        <button className="btn btn-gold" onClick={() => setShow(true)}>+ New Reservation</button>
      </div>
      <div className="card">
        <div className="tbl-wrap">
          <table>
            <thead><tr><th>Guest</th><th>Phone</th><th>Date</th><th>Time</th><th>Guests</th><th>Table</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {reservations.length === 0 ? <tr><td colSpan={8}><EmptyState icon="📅" text="No reservations yet" /></td></tr> :
                reservations.slice().reverse().map(r => (
                  <tr key={r.id}>
                    <td style={{ fontWeight:600, color:'var(--t1)' }}>{r.guest_name}</td>
                    <td className="mono" style={{ fontSize:11 }}>{r.phone || '—'}</td>
                    <td>{r.date}</td><td>{r.time}</td>
                    <td>{r.guests} pax</td><td>Table {r.table_no}</td>
                    <td><span className={`badge ${r.status==='confirmed'?'b-em':'b-ruby'}`}>{r.status}</span></td>
                    <td>{r.status==='confirmed' && <button className="btn btn-sm btn-ruby" onClick={() => cancel(r.id)}>Cancel</button>}</td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
      </div>
      {show && (
        <Modal title="New Reservation" onClose={() => setShow(false)}>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Guest Name *</label><input className="inp" value={form.guest_name} onChange={e => setForm({...form,guest_name:e.target.value})} /></div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                className="inp"
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={10}
                value={form.phone}
                onChange={e => setForm(f => ({ ...f, phone: formatPhone(e.target.value) }))}
                placeholder="10 digits"
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Date *</label><input className="inp" type="date" value={form.date} onChange={e => setForm({...form,date:e.target.value})} /></div>
            <div className="form-group"><label className="form-label">Time *</label><input className="inp" type="time" value={form.time} onChange={e => setForm({...form,time:e.target.value})} /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Guests</label><input className="inp" type="number" value={form.guests} min="1" max="20" onChange={e => setForm({...form,guests:+e.target.value})} /></div>
            <div className="form-group">
              <label className="form-label">Table</label>
              <select className="sel" value={form.table_no} onChange={e => setForm({...form,table_no:+e.target.value})}>
                {tables.length === 0 ? <option value="1">Table 1 (Default)</option> :
                  tables.map(t => (
                    <option key={t.id} value={t.number}>Table {t.number} ({t.size})</option>
                  ))
                }
              </select>
            </div>
          </div>
          <div className="form-group"><label className="form-label">Notes</label><input className="inp" value={form.notes} onChange={e => setForm({...form,notes:e.target.value})} placeholder="Special requests..." /></div>
          <div className="modal-footer">
            <button className="btn btn-gold" style={{ flex:1 }} onClick={save}>Confirm Reservation</button>
            <button className="btn btn-ghost" onClick={() => setShow(false)}>Cancel</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ─── AdminLayout ─────────────────────────── */
const PAGE_TITLES = { 
  dashboard:'Dashboard', 
  analytics:'Analytics', 
  staff:'Staff Management', 
  attendance: 'Attendance Log',
  menu:'Menu Management', 
  tables:'Tables Overview', 
  'table-mgmt':'Table Management',
  orders:'All Orders', 
  reservations:'Reservations',
  account:'Account'
}

/* â”€â”€â”€ AdminAccount â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function AdminAccount({ toast }) {
  const { user, refreshUser } = useAuth()
  const [email, setEmail] = useState(user?.email || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => { setEmail(user?.email || '') }, [user?.email])

  const save = async () => {
    const nextEmail = (email || '').trim()
    if (!nextEmail) return toast('Email is required', 'err')

    const wantsPwChange = (newPassword || '').trim() !== '' || (currentPassword || '').trim() !== '' || (confirmPassword || '').trim() !== ''
    if (wantsPwChange) {
      if (!currentPassword) return toast('Enter current password', 'err')
      if (!newPassword || newPassword.length < 3) return toast('New password must be at least 3 characters', 'err')
      if (newPassword !== confirmPassword) return toast('New password and confirm password do not match', 'err')
    }

    const payload = {}
    if (nextEmail !== (user?.email || '')) payload.email = nextEmail
    if (wantsPwChange) { payload.current_password = currentPassword; payload.new_password = newPassword }
    if (Object.keys(payload).length === 0) return toast('No changes to update', 'err')

    setSaving(true)
    try {
      await usersAPI.updateMyAccount(payload)
      await refreshUser()
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('')
      toast('Account updated', 'ok')
    } catch (e) {
      toast(e.response?.data?.detail || e.message || 'Update failed', 'err')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="content">
      <div className="card" style={{ maxWidth: 520 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: 10 }}>
          <div style={{ fontSize:15, fontWeight:700, color:'var(--t1)', fontFamily:'Playfair Display,serif' }}>Admin Account</div>
          <div style={{ fontSize:12, color:'var(--t3)' }}>{user?.username}</div>
        </div>

        <div className="form-group">
          <label className="form-label">Email</label>
          <input className="inp" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter email" autoComplete="email" />
        </div>

        <div style={{ marginTop: 14, marginBottom: 6, fontSize: 12, color:'var(--t2)', fontWeight: 700 }}>Change Password</div>

        <div className="form-group">
          <label className="form-label">Current Password</label>
          <input className="inp" type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="Enter current password" autoComplete="current-password" />
        </div>

        <div className="form-group">
          <label className="form-label">New Password</label>
          <input className="inp" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Enter new password" autoComplete="new-password" />
        </div>

        <div className="form-group">
          <label className="form-label">Confirm New Password</label>
          <input className="inp" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Re-enter new password" autoComplete="new-password" />
        </div>

        <button className="btn btn-gold btn-full" onClick={save} disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  )
}


export default function AdminLayout() {
  const { user } = useAuth()
  const [page, setPage] = useState('dashboard')
  const [collapsed, setCollapsed] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [orders, setOrders] = useState([])
  const [users, setUsers] = useState([])
  const [clockedInIds, setClockedInIds] = useState(new Set())
  const [menu, setMenu] = useState([])
  const [tablesList, setTablesList] = useState([])
  const { toasts, add: toast, remove } = useToast()
  const notifRef = useRef(null)

  const loadAll = () => {
    ordersAPI.all().then(r => setOrders(r.data)).catch(() => {})
    usersAPI.list().then(r => setUsers(r.data)).catch(() => {})
    attendanceAPI.logs().then(r => setClockedInIds(new Set(r.data.filter(l => !l.clock_out).map(l => l.user_id || l.user?.id)))).catch(() => {})
    menuAPI.list({ active_only: false }).then(r => setMenu(r.data)).catch(() => {})
    tablesAPI.list().then(r => setTablesList(r.data)).catch(() => {})
  }

  useEffect(() => { loadAll() }, [])

  useEffect(() => {
    const interval = setInterval(() => {
      ordersAPI.all().then(r => setOrders(r.data)).catch(() => {})
    }, 8000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const handler = e => { if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const activeCount = orders.filter(o => ['pending','preparing'].includes(o.status)).length
  const notifications = orders.filter(o => ['pending','preparing'].includes(o.status)).slice(0, 5).map(o => ({
    title: `Order ${orderId(o.id)} — ${o.status}`,
    desc: `Table ${o.table_no} · ₹${o.subtotal}`,
    color: o.status === 'pending' ? 'var(--ruby)' : 'var(--gold)'
  }))

  const renderPage = () => {
    switch (page) {
      case 'dashboard':    return <AdminDashboard orders={orders} users={users} clockedInIds={clockedInIds} />
      case 'analytics':    return <Analytics orders={orders} menu={menu} />
      case 'staff':        return <StaffManager toast={toast} />
      case 'attendance':   return <AttendanceLogs />
      case 'menu':         return <MenuManager toast={toast} />
      case 'tables':       return <TablesView orders={orders} tables={tablesList} />
      case 'table-mgmt':   return <TableManagement toast={toast} onUpdate={loadAll} />
      case 'orders':       return <AllOrders orders={orders} />
      case 'reservations': return <Reservations toast={toast} tables={tablesList} />
      case 'account':      return <AdminAccount toast={toast} />
      default:             return <AdminDashboard orders={orders} users={users} clockedInIds={clockedInIds} />
    }
  }

  return (
    <div className="app">
      <Sidebar page={page} setPage={setPage} collapsed={collapsed} setCollapsed={setCollapsed} badges={{ orders: activeCount }} />
      <div className="main-area" style={{ position:'relative' }}>
        <ToastContainer toasts={toasts} remove={remove} />
        <div ref={notifRef}>
          <Topbar title={PAGE_TITLES[page] || 'Dashboard'} user={user} pendingCount={activeCount} notifications={notifications} onNotifClick={() => setNotifOpen(!notifOpen)} notifOpen={notifOpen} />
        </div>
        {renderPage()}
      </div>
    </div>
  )
}
