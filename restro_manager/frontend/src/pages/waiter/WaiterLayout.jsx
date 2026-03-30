import { useState, useEffect, useRef } from 'react'
import Sidebar from '../../components/Sidebar'
import { Topbar, ToastContainer, useToast, StatusBadge, EmptyState, ReceiptModal, Modal } from '../../components/shared'
import { useAuth } from '../../utils/auth'
import { ordersAPI, menuAPI, usersAPI, billsAPI, attendanceAPI, tablesAPI } from '../../utils/api'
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

/* ─── GenerateBillModal ───────────────────── */
function GenerateBillModal({ order, onClose, onGenerated, toast }) {
  const [discount, setDiscount] = useState(0)
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [loading, setLoading] = useState(false)

  const handleGenerate = async () => {
    setLoading(true)
    try {
      await billsAPI.generate(order.id, {
        discount_pct: parseFloat(discount) || 0,
        payment_method: paymentMethod
      })
      toast('Bill generated successfully!', 'success', '🧾')
      onGenerated()
      onClose()
    } catch (e) {
      toast(e.response?.data?.detail || 'Failed to generate bill', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal title={`Generate Bill - Table ${order.table_no}`} onClose={onClose}>
      <div style={{ padding: 20 }}>
        <div style={{ marginBottom: 15 }}>
          <div style={{ fontSize: 13, color: 'var(--t3)', marginBottom: 6 }}>Subtotal</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--t1)', fontFamily: 'DM Mono,monospace' }}>{fmtCurrency(order.subtotal)}</div>
        </div>

        <div className="form-group">
          <label>Discount (%)</label>
          <input type="number" className="form-input" value={discount} onChange={e => setDiscount(e.target.value)} min="0" max="100" />
        </div>

        <div className="form-group">
          <label>Payment Method</label>
          <select className="form-input" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
            <option value="cash">Cash</option>
            <option value="card">Card</option>
            <option value="upi">UPI</option>
            <option value="cash+card">Cash + Card</option>
            <option value="cash+upi">Cash + UPI</option>
            <option value="upi+card">UPI + Card</option>
          </select>
        </div>

        <div style={{ marginTop: 24, display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost btn-full" onClick={onClose}>Cancel</button>
          <button className="btn btn-gold btn-full" onClick={handleGenerate} disabled={loading}>
            {loading ? 'Generating...' : 'Confirm & Generate Bill'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

/* ─── WaiterDashboard ─────────────────────── */
function WaiterDashboard({ orders, user, setPage, breakChefs, onProcessBilling, onAddItems }) {
  const active = orders.filter(o => !['paid', 'cancelled'].includes(o.status))
  const bills = orders.filter(o => o.status === 'billed')
  const totalEarned = orders.filter(o => o.status === 'paid').reduce((s, o) => s + (o.bill?.grand_total || 0), 0)

  return (
    <div className="content">
      {breakChefs.length > 0 && (
        <div className="banner banner-gold">☕ Chef on break: {breakChefs.map(c => c.name).join(', ')} — kitchen may be slower.</div>
      )}
      {bills.length > 0 && (
        <div className="banner banner-vlt">⚡ {bills.length} bill{bills.length > 1 ? 's' : ''} generated — collect payment from customer!</div>
      )}
      <div className="pgrid pgrid-3">
        <div className="stat-card">
          <div className="stat-label">My Status</div>
          <div className="stat-value" style={{ color: user.status === 'free' ? 'var(--emerald)' : 'var(--gold)' }}>
            {user.status === 'free' ? 'Available' : 'Reserved'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Orders</div>
          <div className="stat-value">{active.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Served</div>
          <div className="stat-value" style={{ color: 'var(--cyan)', fontSize: 20 }}>{fmtCurrency(totalEarned)}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <div className="card">
          <div className="card-title">Live Orders</div>
          {active.length === 0 ? <EmptyState icon="🍽️" text="No active orders. Take a new order to get started." /> :
            active.map(o => (
              <div className="order-card" key={o.id} style={{ borderColor: o.status === 'ready' ? 'var(--sapddr)' : o.status === 'billed' ? 'var(--vltddr)' : o.status === 'preparing' ? 'var(--goldbdr)' : 'var(--br)' }}>
                <div className="order-card-head">
                  <span className="order-card-id">{orderId(o.id)} · Table {o.table_no}</span>
                  <StatusBadge status={o.status} />
                </div>
                <div style={{ fontSize: 11, color: 'var(--t2)', marginBottom: 5 }}>
                  {o.items?.map(i => {
                    const col = i.status === 'ready' ? 'var(--emerald)' : i.status === 'preparing' ? 'var(--gold)' : 'var(--t3)'
                    return <span key={i.id} style={{ marginRight: 6 }}><span style={{ display: 'inline-block', width: 7, height: 7, borderRadius: '50%', background: col, marginRight: 3, verticalAlign: 'middle' }} />{i.name}×{i.quantity}</span>
                  })}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, color: 'var(--t3)' }}>
                    {o.status === 'pending' ? 'Waiting for chef...' :
                      o.status === 'preparing' ? (o.items.some(i => i.status === 'ready') ? 'Some items delivered, others preparing...' : 'Items are being prepared...') :
                        o.status === 'ready' ? 'Food ready! Process billing...' :
                          o.status === 'billed' ? 'Billed — collect payment!' : ''}
                  </span>
                  <span style={{ fontWeight: 700, color: 'var(--gold)', fontFamily: 'DM Mono,monospace' }}>{fmtCurrency(o.subtotal)}</span>
                </div>
                <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
                  {['pending', 'preparing', 'ready'].includes(o.status) && (
                    <button className="btn btn-ghost btn-xs" onClick={() => onAddItems(o)}>➕ Add Items</button>
                  )}
                  {o.status === 'ready' && (
                    <button className="btn btn-sap btn-sm" style={{ flex: 1 }} onClick={() => onProcessBilling(o)}>🧾 Process Billing</button>
                  )}
                </div>
              </div>
            ))
          }
        </div>
        <div className="card">
          <div className="card-title">Quick Actions</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button className="btn btn-gold btn-lg" style={{ justifyContent: 'flex-start', gap: 10 }} onClick={() => setPage('take-order')}>
              <span style={{ fontSize: 18 }}>➕</span> Take New Order
            </button>
            <button className="btn btn-sap" style={{ justifyContent: 'flex-start', gap: 10, padding: '10px 14px' }} onClick={() => setPage('my-orders')}>
              <span style={{ fontSize: 18 }}>📋</span> View All My Orders
            </button>
            <button className="btn btn-vlt" style={{ justifyContent: 'flex-start', gap: 10, padding: '10px 14px' }} onClick={() => setPage('my-bills')}>
              <span style={{ fontSize: 18 }}>🧾</span> View & Collect Bills
              {bills.length > 0 && <span style={{ background: 'var(--violet)', color: '#fff', borderRadius: 10, padding: '1px 6px', fontSize: 10, fontWeight: 700 }}>{bills.length}</span>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── TakeOrder ───────────────────────────── */
function TakeOrder({ toast, onOrderPlaced, editOrder, onCancelEdit, tables = [] }) {
  const { user, refreshUser } = useAuth()
  const [step, setStep] = useState(editOrder ? 2 : 1)
  const [tableNo, setTableNo] = useState(editOrder ? editOrder.table_no : '')
  const [note, setNote] = useState(editOrder ? editOrder.note : '')
  const [cart, setCart] = useState({})
  const [catF, setCatF] = useState('All')
  const [menuItems, setMenuItems] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => { menuAPI.list().then(r => setMenuItems(r.data)).catch(() => {}) }, [])

  const add = item => setCart(c => ({ ...c, [item.id]: { ...item, qty: (c[item.id]?.qty || 0) + 1 } }))
  const rem = id => setCart(c => { const n = { ...c }; if (n[id]?.qty > 1) n[id] = { ...n[id], qty: n[id].qty - 1 }; else delete n[id]; return n })
  const cartItems = Object.values(cart)
  const total = cartItems.reduce((s, i) => s + i.price * i.qty, 0)
  const cats = ['All', ...new Set(menuItems.map(m => m.category))]
  const filtered = catF === 'All' ? menuItems : menuItems.filter(m => m.category === catF)

  const assignedStr = user?.assigned_tables || ''
  const assignedArr = assignedStr.split(',').map(s => s.trim()).filter(Boolean)
  const visibleTables = assignedArr.length > 0 ? tables.filter(t => assignedArr.includes(t.number.toString())) : tables

  const place = async () => {
    if (!tableNo) return toast('Please enter table number', 'error')
    if (cartItems.length === 0) return toast('Add some items first', 'error')
    setLoading(true)
    try {
      if (editOrder) {
        await ordersAPI.addItems(editOrder.id, {
          items: cartItems.map(i => ({ menu_item_id: i.id, quantity: i.qty }))
        })
        toast('Extra items sent to kitchen!', 'success', '🍳')
      } else {
        await ordersAPI.create({
          table_no: parseInt(tableNo),
          note,
          items: cartItems.map(i => ({ menu_item_id: i.id, quantity: i.qty }))
        })
        toast('Order sent to kitchen!', 'success', '🍳')
      }
      await refreshUser()
      onOrderPlaced()
    } catch (e) {
      toast(e.response?.data?.detail || 'Failed to process order', 'error')
    } finally {
      setLoading(false)
    }
  }

  if (step === 1) return (
    <div className="content center-content">
      <div className="auth-card" style={{ width: 340 }}>
        <h2 style={{ marginBottom: 20, textAlign: 'center' }}>New Order</h2>
        <div className="form-group">
          <label>Select Table</label>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:8, marginTop:8 }}>
            {visibleTables.length === 0 ? <div style={{ gridColumn:'span 4', fontSize:12, color:'var(--t3)' }}>No assigned tables found</div> :
              visibleTables.map(t => (
                <button 
                  key={t.id} 
                  className={`btn btn-sm ${tableNo === t.number.toString() ? 'btn-gold' : 'btn-ghost'}`} 
                  onClick={() => setTableNo(t.number.toString())}
                  style={{ minWidth: 60, display:'flex', flexDirection:'column', height:'auto', padding:'8px 4px' }}
                >
                  <span style={{ fontSize:10 }}>{t.size === 'small' ? '☕' : t.size === 'medium' ? '🍽️' : t.size === 'queen' ? '👑' : '🏰'}</span>
                  <span style={{ fontWeight:700 }}>T{t.number}</span>
                </button>
              ))
            }
          </div>
        </div>
        <div className="form-group">
          <label>Table Number (Manual)</label>
          <input
            type="number"
            className="form-input"
            inputMode="numeric"
            value={tableNo}
            onChange={e => setTableNo(e.target.value.replace(/\D/g, ''))}
            placeholder="Enter table # (reserved/overflow seating)"
          />
          <div style={{ fontSize: 11, color: 'var(--t3)', marginTop: 4 }}>
            Use this when the reservation’s table isn’t listed above.
          </div>
        </div>
        <div className="form-group">
          <label>Order Note (Optional)</label>
          <textarea className="form-input" value={note} onChange={e => setNote(e.target.value)} placeholder="Extra spicy, no onions etc." rows="3" />
        </div>
        <button className="btn btn-gold btn-full btn-lg" onClick={() => tableNo ? setStep(2) : toast('Enter table number', 'warn')}>
          Continue to Menu →
        </button>
      </div>
    </div>
  )

  return (
    <div className="content" style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 14 }}>
      <div>
        <div className="card" style={{ marginBottom: 14, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
            {cats.map(c => (
              <button key={c} className={`btn btn-sm ${catF === c ? 'btn-gold' : 'btn-ghost'}`} onClick={() => setCatF(c)}>{c}</button>
            ))}
          </div>
          {editOrder && <button className="btn btn-xs btn-ruby" onClick={onCancelEdit}>Cancel Adding Items</button>}
        </div>
        <div className="pgrid pgrid-3">
          {filtered.map(item => (
            <div key={item.id} className="menu-card" onClick={() => add(item)}>
              <div className="menu-card-head">
                <span className="menu-item-name">{item.name}</span>
                <span className={`dot ${item.is_veg ? 'd-veg' : 'd-non'}`} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                <span className="menu-item-price">{fmtCurrency(item.price)}</span>
                <div className="qty-badge">{cart[item.id]?.qty || 0}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', padding: 0 }}>
        <div style={{ padding: 14, borderBottom: '1px solid var(--br)', display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 700 }}>{editOrder ? `Add to Order #${editOrder.id}` : `Table ${tableNo}`}</span>
          {!editOrder && <button className="btn btn-sm btn-ghost" onClick={() => setStep(1)}>Edit #</button>}
        </div>
        <div style={{ flex: 1, padding: 14, overflowY: 'auto' }}>
          {cartItems.length === 0 ? <EmptyState icon="🛒" text="Cart is empty" /> :
            cartItems.map(i => (
              <div key={i.id} className="order-item-row" style={{ marginBottom: 10 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{i.name}</div>
                  <div style={{ color: 'var(--t3)', fontSize: 11 }}>{fmtCurrency(i.price)}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button className="btn-qty" onClick={() => rem(i.id)}>−</button>
                  <span style={{ fontWeight: 700, width: 20, textAlign: 'center' }}>{i.qty}</span>
                  <button className="btn-qty" onClick={() => add(i)}>+</button>
                </div>
              </div>
            ))
          }
        </div>
        <div style={{ padding: 14, background: 'var(--s2)', borderRadius: '0 0 var(--r) var(--r)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ color: 'var(--t3)' }}>Extra Total</span>
            <span style={{ fontWeight: 700, fontSize: 18, color: 'var(--gold)' }}>{fmtCurrency(total)}</span>
          </div>
          <button className="btn btn-gold btn-full btn-lg" onClick={place} disabled={loading}>
            {loading ? 'Processing...' : editOrder ? 'Send Extra Items 🍳' : 'Send to Kitchen 🍳'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ─── MyOrders ────────────────────────────── */
function MyOrders({ orders, toast, onRefresh, onProcessBilling, onAddItems }) {
  const active = orders.filter(o => !['paid', 'cancelled'].includes(o.status))
  return (
    <div className="content">
      <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--t1)', marginBottom: 14, fontFamily: 'Playfair Display,serif' }}>Active Orders</div>
      {active.length === 0 ? <div className="card"><EmptyState icon="📋" text="No active orders" /></div> :
        active.map(o => (
          <div className="order-card" key={o.id} style={{ borderColor: o.status === 'ready' ? 'var(--sapddr)' : o.status === 'billed' ? 'var(--vltddr)' : o.status === 'preparing' ? 'var(--goldbdr)' : 'var(--br)' }}>
            <div className="order-card-head">
              <span className="order-card-id">{orderId(o.id)} · Table {o.table_no}</span>
              <StatusBadge status={o.status} />
            </div>
            {o.items?.map((i, idx) => {
              const col = i.status === 'ready' ? 'var(--emerald)' : i.status === 'preparing' ? 'var(--gold)' : 'var(--t3)'
              return (
                <div className="order-item-row" key={idx}>
                  <span style={{ display: 'inline-block', width: 7, height: 7, borderRadius: '50%', background: col, marginRight: 6, verticalAlign: 'middle', flexShrink: 0 }} />
                  <span style={{ flex: 1 }}>{i.name}</span>
                  <span style={{ marginRight: 10 }}>×{i.quantity}</span>
                  <span style={{ color: 'var(--gold)', fontFamily: 'DM Mono,monospace' }}>{fmtCurrency(i.price * i.quantity)}</span>
                  <span style={{ fontSize: 9, color: col, fontWeight: 700, textTransform: 'uppercase', marginLeft: 8 }}>{i.status}</span>
                </div>
              )
            })}
            <div className="order-card-foot">
              <div>
                <div style={{ fontSize: 10, color: 'var(--t3)', fontFamily: 'DM Mono,monospace' }}>{new Date(o.created_at).toLocaleTimeString()}</div>
                {o.note && <div style={{ fontSize: 10, color: 'var(--gold)', marginTop: 4 }}>Note: {o.note}</div>}
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: 'var(--t3)' }}>Subtotal</div>
                <div style={{ fontWeight: 700, color: 'var(--gold)', fontSize: 16, fontFamily: 'DM Mono,monospace' }}>{fmtCurrency(o.subtotal)}</div>
              </div>
            </div>
            <div style={{ marginTop: 14, display: 'flex', gap: 7 }}>
              {['pending', 'preparing', 'ready'].includes(o.status) && (
                <button className="btn btn-ghost btn-sm" onClick={() => onAddItems(o)}>➕ Add Extra Items</button>
              )}
              {o.status === 'ready' && (
                <button className="btn btn-sap btn-sm" style={{ flex: 1 }} onClick={() => onProcessBilling(o)}>🧾 Process Billing</button>
              )}
            </div>
            {o.status === 'billed' && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 11, color: 'var(--violet)', textAlign: 'center', padding: 8, background: 'var(--vltbg)', borderRadius: 'var(--r)' }}>
                  Bill generated. Go to <b>Bills</b> tab to view and collect payment.
                </div>
              </div>
            )}
          </div>
        ))
      }
    </div>
  )
}

/* ─── MyBills ─────────────────────────────── */
function MyBills({ orders, toast, onRefresh, user }) {
  const bills = orders.filter(o => ['billed', 'paid'].includes(o.status))
  const [receiptOrder, setReceiptOrder] = useState(null)

  const markPaid = async (oid) => {
    try {
      await ordersAPI.markPaid(oid)
      toast('Order marked as paid!', 'success', '💰')
      onRefresh()
    } catch (e) {
      toast(e.response?.data?.detail || 'Failed to mark paid', 'error')
    }
  }

  return (
    <div className="content">
      <ReceiptModal order={receiptOrder} waiterName={user?.name} onClose={() => setReceiptOrder(null)} />
      <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--t1)', marginBottom: 14, fontFamily: 'Playfair Display,serif' }}>Bills & Payments</div>
      {bills.length === 0 ? <div className="card"><EmptyState icon="🧾" text="No bills yet" /></div> :
        bills.map(o => {
          const b = o.bill || {}
          return (
            <div className="order-card" key={o.id} style={{ borderColor: o.status === 'paid' ? 'var(--emrddr)' : 'var(--vltddr)' }}>
              <div className="order-card-head" style={{ borderBottom: '1px dashed var(--br)', paddingBottom: 10, marginBottom: 10 }}>
                <div>
                  <div className="order-card-id">Bill: {b.bill_no} · Table {o.table_no}</div>
                  <div style={{ fontSize: 11, color: 'var(--t3)', marginTop: 2 }}>{new Date(o.created_at).toLocaleString()}</div>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 12, padding: 12, background: 'var(--s2)', borderRadius: 'var(--r)' }}>
                <div><div style={{ fontSize: 10, color: 'var(--t3)', marginBottom: 3 }}>Subtotal</div><div style={{ fontWeight: 700, color: 'var(--t1)', fontFamily: 'DM Mono,monospace' }}>{fmtCurrency(b.subtotal)}</div></div>
                <div><div style={{ fontSize: 10, color: 'var(--t3)', marginBottom: 3 }}>Tax & Svc</div><div style={{ fontWeight: 700, color: 'var(--t1)', fontFamily: 'DM Mono,monospace' }}>{fmtCurrency(b.service_charge + b.cgst + b.sgst)}</div></div>
                {b.discount_amt > 0 && <div><div style={{ fontSize: 10, color: 'var(--t3)', marginBottom: 3 }}>Discount</div><div style={{ fontWeight: 700, color: 'var(--emerald)', fontFamily: 'DM Mono,monospace' }}>−{fmtCurrency(b.discount_amt)}</div></div>}
                <div><div style={{ fontSize: 10, color: 'var(--t3)', marginBottom: 3 }}>Grand Total</div><div style={{ fontWeight: 700, color: 'var(--gold)', fontSize: 16, fontFamily: 'DM Mono,monospace' }}>{fmtCurrency(b.grand_total)}</div></div>
                <div><div style={{ fontSize: 10, color: 'var(--t3)', marginBottom: 3 }}>Payment</div><div style={{ fontWeight: 700, color: 'var(--t1)', fontSize: 11 }}>{b.payment_method?.toUpperCase().replace('_', ' + ')}</div></div>
              </div>
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                <button className="btn btn-vlt" onClick={() => setReceiptOrder(o)}>View Receipt</button>
                {o.status === 'billed' && <button className="btn btn-em" onClick={() => markPaid(o.id)}>✓ Customer Paid</button>}
                {o.status === 'paid' && <span style={{ fontSize: 11, color: 'var(--emerald)', fontWeight: 600, alignSelf: 'center' }}>✓ Payment collected</span>}
              </div>
            </div>
          )
        })
      }
    </div>
  )
}

/* ─── WaiterLayout ────────────────────────── */
const PAGE_TITLES = { dashboard: 'Dashboard', 'take-order': 'Take Order', 'my-orders': 'My Orders', 'my-bills': 'Bills' }

export default function WaiterLayout() {
  const { user } = useAuth()
  const [page, setPage] = useState('dashboard')
  const [collapsed, setCollapsed] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [clockedIn, setClockedIn] = useState(false)
  const [orders, setOrders] = useState([])
  const [tables, setTables] = useState([])
  const [breakChefs, setBreakChefs] = useState([])
  const [billingOrder, setBillingOrder] = useState(null)
  const [editOrder, setEditOrder] = useState(null)
  const { toasts, add: toast, remove } = useToast()
  const notifRef = useRef(null)
  const prevBreakRef = useRef(null)
  
  const load = () => {
    ordersAPI.my().then(r => setOrders(r.data)).catch(() => {})
    tablesAPI.list().then(r => setTables(r.data)).catch(() => {})
  }
  useEffect(() => { load() }, [])
  useEffect(() => { const i = setInterval(load, 5000); return () => clearInterval(i) }, [])

  const loadChefs = async () => {
    try {
      const res = await usersAPI.chefs()
      const onBreak = (res.data || []).filter(c => c.status === 'break')
      setBreakChefs(onBreak)

      const key = onBreak.map(c => c.id).sort((a, b) => a - b).join(',')
      if (key && key !== prevBreakRef.current) {
        toast(`Chef on break: ${onBreak.map(c => c.name).join(', ')}`, 'warn', '☕')
      }
      prevBreakRef.current = key
    } catch {
      // ignore
    }
  }
  useEffect(() => { loadChefs(); const i = setInterval(loadChefs, 5000); return () => clearInterval(i) }, [])

  useEffect(() => {
    const handler = e => { if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const billedCount = orders.filter(o => o.status === 'billed').length
  const billNotifs = orders.filter(o => o.status === 'billed').map(o => ({
    title: `Payment Pending — Table ${o.table_no}`,
    desc: `Collect ${fmtCurrency(o.bill?.grand_total || 0)} from customer`,
    color: 'var(--violet)'
  }))
  const chefBreakNotifs = breakChefs.map(c => ({
    title: `Chef on break - ${c.name}`,
    desc: 'Kitchen may be slower until break ends.',
    color: 'var(--gold)'
  }))
  const notifications = [...chefBreakNotifs, ...billNotifs]
  const notifCount = billedCount + breakChefs.length

  const handleAddItems = (order) => {
    setEditOrder(order)
    setPage('take-order')
  }

  const renderPage = () => {
    const props = { 
        orders, user, setPage, toast, 
        onRefresh: load, 
        onProcessBilling: setBillingOrder,
        onAddItems: handleAddItems 
    }
    switch (page) {
      case 'dashboard':  return <WaiterDashboard {...props} breakChefs={breakChefs} />
      case 'take-order': return <TakeOrder {...props} tables={tables} editOrder={editOrder} onCancelEdit={() => setEditOrder(null)} onOrderPlaced={() => { load(); setEditOrder(null); setPage('my-orders') }} />
      case 'my-orders':  return <MyOrders {...props} />
      case 'my-bills':   return <MyBills {...props} />
      default:           return <WaiterDashboard {...props} breakChefs={breakChefs} />
    }
  }

  return (
    <div className="app">
      <Sidebar page={page} setPage={setPage} collapsed={collapsed} setCollapsed={setCollapsed} badges={{ 'my-bills': billedCount }} />
      <div className="main-area" style={{ position: 'relative' }}>
        <ToastContainer toasts={toasts} remove={remove} />
        {billingOrder && <GenerateBillModal order={billingOrder} onClose={() => setBillingOrder(null)} onGenerated={() => { load(); setPage('my-bills') }} toast={toast} />}
        <div ref={notifRef}>
          <Topbar title={PAGE_TITLES[page] || 'Dashboard'} user={user} pendingCount={notifCount} notifications={notifications} onNotifClick={() => setNotifOpen(!notifOpen)} notifOpen={notifOpen} />
        </div>
        <div style={{ padding: '0 20px' }}>
          <AttendanceWidget toast={toast} onStatusChange={setClockedIn} />
        </div>
        {clockedIn ? renderPage() : <div className="content"><EmptyState icon="🕒" text="Please clock in to view your dashboard" /></div>}
      </div>
    </div>
  )
}
