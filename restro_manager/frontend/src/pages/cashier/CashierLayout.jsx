import { useState, useEffect, useRef } from 'react'
import Sidebar from '../../components/Sidebar'
import { Topbar, ToastContainer, useToast, StatusBadge, EmptyState, ReceiptModal } from '../../components/shared'
import { useAuth } from '../../utils/auth'
import { ordersAPI, billsAPI } from '../../utils/api'
import { fmtCurrency, orderId, calcBill } from '../../utils/helpers'

function CashierDashboard({ orders, onBillGenerated }) {
  const ready = orders.filter(o => o.status === 'ready' && o.sent_to_cashier)
  const billed = orders.filter(o => o.status === 'billed')
  const paid = orders.filter(o => o.status === 'paid')
  const revenue = paid.reduce((s, o) => s + (o.bill?.grand_total || 0), 0)
  return (
    <div className="content">
      <div className="pgrid pgrid-4">
        {[
          ['🔔', 'var(--sapbg)', 'Ready for Bill', ready.length, 'var(--sapphire)'],
          ['🧾', 'var(--vltbg)', 'Bills Sent', billed.length, 'var(--violet)'],
          ['✓',  'var(--emrbg)', 'Paid Orders', paid.length, 'var(--emerald)'],
          ['💰', 'var(--cyanbg)', 'Revenue Collected', fmtCurrency(revenue), 'var(--cyan)'],
        ].map(([icon, bg, label, val, color], i) => (
          <div className="stat-card" key={i}>
            <div className="stat-icon" style={{ background: bg }}>{icon}</div>
            <div className="stat-label">{label}</div>
            <div className="stat-value" style={{ color, fontSize: i === 3 ? 18 : undefined }}>{val}</div>
          </div>
        ))}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
        <div className="card">
          <div className="card-title" style={{ color:'var(--sapphire)' }}>Awaiting Billing</div>
          {ready.length === 0 ? <EmptyState icon="✓" text="No orders to bill right now" /> :
            ready.map(o => (
              <div className="order-card" key={o.id} style={{ borderColor:'var(--sapddr)' }}>
                <div className="order-card-head"><span className="order-card-id">{orderId(o.id)} · Table {o.table_no}</span><span style={{ fontSize:11, color:'var(--t3)' }}>Waiter: {o.waiter?.name}</span></div>
                <div style={{ fontSize:12, color:'var(--t2)' }}>{o.items?.map(i => `${i.name}×${i.quantity}`).join(', ')}</div>
                <div style={{ fontWeight:700, color:'var(--gold)', fontFamily:'DM Mono,monospace', marginTop:4 }}>{fmtCurrency(o.subtotal)} subtotal</div>
              </div>
            ))
          }
        </div>
        <div className="card">
          <div className="card-title" style={{ color:'var(--violet)' }}>Billed — Awaiting Payment</div>
          {billed.length === 0 ? <EmptyState icon="⏳" text="No pending payments" /> :
            billed.map(o => (
              <div className="order-card" key={o.id} style={{ borderColor:'var(--vltddr)' }}>
                <div className="order-card-head"><span className="order-card-id">{orderId(o.id)} · T{o.table_no}</span><span style={{ fontWeight:700, color:'var(--violet)', fontFamily:'DM Mono,monospace' }}>{fmtCurrency(o.bill?.grand_total)}</span></div>
                <div style={{ fontSize:11, color:'var(--t3)' }}>Waiter: {o.waiter?.name} · {o.bill?.payment_method?.toUpperCase()}</div>
              </div>
            ))
          }
        </div>
      </div>
      <div className="card">
        <div className="card-title">Recent Paid Orders</div>
        {paid.length === 0 ? <EmptyState icon="💰" text="No paid orders yet" /> :
          <div className="tbl-wrap">
            <table>
              <thead><tr><th>Order</th><th>Table</th><th>Subtotal</th><th>Discount</th><th>Grand Total</th><th>Payment</th><th>Time</th></tr></thead>
              <tbody>
                {paid.slice().reverse().slice(0, 8).map(o => (
                  <tr key={o.id}>
                    <td><span className="mono" style={{ color:'var(--gold)', fontWeight:700 }}>{orderId(o.id)}</span></td>
                    <td>T{o.table_no}</td>
                    <td>{fmtCurrency(o.subtotal)}</td>
                    <td style={{ color:'var(--emerald)' }}>{o.bill?.discount_amt > 0 ? `−${fmtCurrency(o.bill.discount_amt)}` : '—'}</td>
                    <td style={{ fontWeight:700, color:'var(--cyan)', fontFamily:'DM Mono,monospace' }}>{fmtCurrency(o.bill?.grand_total)}</td>
                    <td><span className="badge b-gray">{o.bill?.payment_method?.toUpperCase()}</span></td>
                    <td style={{ fontSize:10, color:'var(--t3)', fontFamily:'DM Mono,monospace' }}>{new Date(o.created_at).toLocaleTimeString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  )
}

function GenerateBills({ orders, toast, onBillGenerated }) {
  const [sel, setSel] = useState(null)
  const [discount, setDiscount] = useState(0)
  const [payMethod, setPayMethod] = useState('cash')
  const [receiptOrder, setReceiptOrder] = useState(null)
  const [loading, setLoading] = useState(false)

  const ready = orders.filter(o => o.status === 'ready')
  const billed = orders.filter(o => o.status === 'billed')
  const selOrder = ready.find(o => o.id === sel)
  const preview = selOrder ? calcBill(selOrder.subtotal, discount, payMethod) : null

  const generate = async () => {
    if (!selOrder) return
    setLoading(true)
    try {
      const res = await billsAPI.generate(selOrder.id, { discount_pct: discount, payment_method: payMethod })
      const bill = res.data
      toast(`Bill of ${fmtCurrency(bill.grand_total)} sent to waiter!`, 'success', '🧾')
      setReceiptOrder({ ...selOrder, bill })
      setSel(null); setDiscount(0); setPayMethod('cash')
      onBillGenerated()
    } catch (e) {
      toast(e.response?.data?.detail || 'Failed to generate bill', 'error')
    } finally {
      setLoading(false) }
  }

  return (
    <div className="content" style={{ position:'relative' }}>
      {receiptOrder && <ReceiptModal order={receiptOrder} bill={receiptOrder.bill} waiterName={receiptOrder.waiter?.name || 'Waiter'} onClose={() => setReceiptOrder(null)} />}
      <div style={{ fontSize:15, fontWeight:700, color:'var(--t1)', marginBottom:14, fontFamily:'Playfair Display,serif' }}>Generate Bills</div>
      {ready.length === 0 && <div className="banner banner-sap">Waiting for waiters to send ready orders for billing.</div>}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
        <div>
          <div className="card">
            <div className="card-title">Select Order to Bill</div>
            {ready.length === 0 ? <EmptyState icon="🔔" text="No orders ready for billing yet" /> :
              ready.map(o => (
                <div className="order-card" key={o.id}
                  style={{ borderColor: sel === o.id ? 'var(--goldbdr)' : 'var(--sapddr)', cursor:'pointer', background: sel === o.id ? 'var(--goldbg)' : 'var(--s2)' }}
                  onClick={() => setSel(sel === o.id ? null : o.id)}
                >
                  <div className="order-card-head"><span className="order-card-id">{orderId(o.id)} · Table {o.table_no}</span><StatusBadge status="ready" /></div>
                  <div style={{ fontSize:10, color:'var(--t3)', marginBottom:6 }}>Waiter: {o.waiter?.name} · {new Date(o.created_at).toLocaleTimeString()}</div>
                  {o.items?.map((i, idx) => (
                    <div className="order-item-row" key={idx}><span>{i.name}</span><span>×{i.quantity}</span><span style={{ color:'var(--gold)', fontFamily:'DM Mono,monospace' }}>₹{i.price * i.quantity}</span></div>
                  ))}
                  <div className="order-card-foot"><span /><span style={{ fontWeight:700, color:'var(--gold)', fontFamily:'DM Mono,monospace' }}>{fmtCurrency(o.subtotal)}</span></div>
                  {sel === o.id && <div style={{ marginTop:8, fontSize:11, color:'var(--gold)' }}>Selected — configure on the right →</div>}
                </div>
              ))
            }
          </div>
          {billed.length > 0 && (
            <div className="card">
              <div className="card-title" style={{ color:'var(--violet)' }}>Bills Sent to Waiters</div>
              {billed.map(o => (
                <div className="order-card" key={o.id} style={{ borderColor:'var(--vltddr)' }}>
                  <div className="order-card-head"><span className="order-card-id">{orderId(o.id)} · T{o.table_no}</span><span style={{ fontWeight:700, color:'var(--violet)', fontFamily:'DM Mono,monospace' }}>{fmtCurrency(o.bill?.grand_total)}</span></div>
                  <div style={{ fontSize:11, color:'var(--t3)' }}>→ {o.waiter?.name} — awaiting payment</div>
                  <div style={{ marginTop:6 }}><button className="btn btn-vlt btn-sm" onClick={() => setReceiptOrder(o)}>View Receipt</button></div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div>
          {selOrder ? (
            <div className="card" style={{ borderColor:'var(--goldbdr)' }}>
              <div className="card-title" style={{ color:'var(--gold)' }}>Configure Bill</div>
              <div style={{ fontSize:13, fontWeight:700, color:'var(--t1)', marginBottom:14, fontFamily:'DM Mono,monospace' }}>{orderId(selOrder.id)} · Table {selOrder.table_no}</div>
              <div className="form-group">
                <label className="form-label">Apply Discount</label>
                <div style={{ display:'flex', gap:5, flexWrap:'wrap' }}>
                  {[0,5,10,15,20,25].map(v => (
                    <button key={v} className={`btn btn-sm ${discount === v ? 'btn-gold' : 'btn-ghost'}`} onClick={() => setDiscount(v)}>
                      {v === 0 ? 'None' : `${v}%`}
                    </button>
                  ))}
                </div>
                {discount > 0 && <div style={{ fontSize:10, color:'var(--emerald)', marginTop:4 }}>Saving {fmtCurrency(preview?.discAmt)} for customer</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <div style={{ display:'flex', gap:5 }}>
                  {[['cash','💵 Cash'],['card','💳 Card'],['upi','📱 UPI']].map(([v, l]) => (
                    <button key={v} className={`btn ${payMethod === v ? 'btn-gold' : 'btn-ghost'}`} onClick={() => setPayMethod(v)}>{l}</button>
                  ))}
                </div>
              </div>
              {preview && (
                <div style={{ background:'var(--s2)', border:'1px solid var(--br)', borderRadius:'var(--r2)', padding:14, marginBottom:14 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:'var(--t3)', textTransform:'uppercase', letterSpacing:'0.7px', marginBottom:10 }}>Bill Preview</div>
                  {[
                    ['Subtotal', fmtCurrency(preview.subtotal), 'var(--t1)'],
                    ...(preview.discAmt > 0 ? [[`Discount (${discount}%)`, `−${fmtCurrency(preview.discAmt)}`, 'var(--emerald)']] : []),
                    ['Service Charge (10%)', fmtCurrency(preview.svcAmt), 'var(--t2)'],
                    ['CGST (2.5%)', fmtCurrency(preview.cgst), 'var(--t2)'],
                    ['SGST (2.5%)', fmtCurrency(preview.sgst), 'var(--t2)'],
                  ].map(([l, v, c], i) => (
                    <div key={i} style={{ display:'flex', justifyContent:'space-between', fontSize:12, padding:'3px 0', color:c }}>
                      <span>{l}</span><span className="mono">{v}</span>
                    </div>
                  ))}
                  <div style={{ height:1, background:'var(--br2)', margin:'8px 0' }} />
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:16, fontWeight:800, color:'var(--gold)' }}>
                    <span>Grand Total</span><span className="mono">{fmtCurrency(preview.grandTotal)}</span>
                  </div>
                </div>
              )}
              <button className="btn btn-gold btn-lg btn-full" onClick={generate} disabled={loading}>
                {loading ? 'Generating...' : 'Generate Bill & Send to Waiter 🧾'}
              </button>
            </div>
          ) : (
            <div className="card"><EmptyState icon="←" text="Select a ready order to configure and generate bill" /></div>
          )}
        </div>
      </div>
    </div>
  )
}

function PaymentsPage({ orders, onRefresh }) {
  const [receiptOrder, setReceiptOrder] = useState(null)
  const billed = orders.filter(o => o.status === 'billed')
  const paid = orders.filter(o => o.status === 'paid')
  const revenue = paid.reduce((s, o) => s + (o.bill?.grand_total || 0), 0)
  const payM = { cash: 0, card: 0, upi: 0 }
  paid.forEach(o => { if (o.bill?.payment_method) payM[o.bill.payment_method] = (payM[o.bill.payment_method] || 0) + 1 })
  return (
    <div className="content" style={{ position:'relative' }}>
      {receiptOrder && <ReceiptModal order={receiptOrder} bill={receiptOrder.bill} waiterName={receiptOrder.waiter?.name || 'Waiter'} onClose={() => setReceiptOrder(null)} />}
      <div className="pgrid pgrid-3" style={{ marginBottom:16 }}>
        <div className="stat-card"><div className="stat-label">Total Revenue</div><div className="stat-value" style={{ color:'var(--gold)', fontSize:20 }}>{fmtCurrency(revenue)}</div></div>
        <div className="stat-card"><div className="stat-label">Pending Collection</div><div className="stat-value" style={{ color:'var(--violet)' }}>{billed.length}</div><div className="stat-sub">{fmtCurrency(billed.reduce((s, o) => s + (o.bill?.grand_total || 0), 0))} pending</div></div>
        <div className="stat-card"><div className="stat-label">Avg Bill Value</div><div className="stat-value" style={{ color:'var(--cyan)', fontSize:20 }}>{fmtCurrency(paid.length ? Math.round(revenue / paid.length) : 0)}</div></div>
      </div>
      {billed.length > 0 && (
        <div className="card">
          <div className="card-title" style={{ color:'var(--violet)' }}>Pending Payments <span className="badge b-vlt">{billed.length}</span></div>
          <div className="tbl-wrap"><table>
            <thead><tr><th>Order</th><th>Table</th><th>Waiter</th><th>Grand Total</th><th>Method</th><th>Receipt</th></tr></thead>
            <tbody>{billed.map(o => (
              <tr key={o.id}>
                <td><span className="mono" style={{ color:'var(--gold)', fontWeight:700 }}>{orderId(o.id)}</span></td>
                <td>T{o.table_no}</td><td>{o.waiter?.name}</td>
                <td style={{ fontWeight:700, color:'var(--violet)', fontFamily:'DM Mono,monospace' }}>{fmtCurrency(o.bill?.grand_total)}</td>
                <td><span className="badge b-gray">{o.bill?.payment_method?.toUpperCase()}</span></td>
                <td><button className="btn btn-sm btn-vlt" onClick={() => setReceiptOrder(o)}>Receipt</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      )}
      <div className="card">
        <div className="card-title">Payment Summary</div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10, marginBottom:14 }}>
          {[['cash','💵','Cash','var(--gold)'],['card','💳','Card','var(--sapphire)'],['upi','📱','UPI','var(--violet)']].map(([m,i,l,c]) => (
            <div key={m} style={{ background:'var(--s2)', border:'1px solid var(--br)', borderRadius:'var(--r2)', padding:14, textAlign:'center' }}>
              <div style={{ fontSize:22, marginBottom:6 }}>{i}</div>
              <div style={{ fontSize:22, fontWeight:800, color:c, fontFamily:'DM Mono,monospace' }}>{payM[m] || 0}</div>
              <div style={{ fontSize:11, color:'var(--t3)', marginTop:3 }}>{l} payments</div>
            </div>
          ))}
        </div>
        {paid.length > 0 && (
          <>
            <div className="card-title" style={{ marginBottom:10 }}>All Paid Orders</div>
            <div className="tbl-wrap"><table>
              <thead><tr><th>Order</th><th>Table</th><th>Subtotal</th><th>Discount</th><th>Tax+Svc</th><th>Grand Total</th><th>Payment</th><th>Receipt</th></tr></thead>
              <tbody>{paid.slice().reverse().map(o => (
                <tr key={o.id}>
                  <td><span className="mono" style={{ color:'var(--gold)', fontWeight:700 }}>{orderId(o.id)}</span></td>
                  <td>T{o.table_no}</td>
                  <td>{fmtCurrency(o.subtotal)}</td>
                  <td style={{ color:'var(--emerald)' }}>{o.bill?.discount_amt > 0 ? `−${fmtCurrency(o.bill.discount_amt)}` : '—'}</td>
                  <td>{fmtCurrency((o.bill?.service_charge || 0) + (o.bill?.cgst || 0) + (o.bill?.sgst || 0))}</td>
                  <td style={{ fontWeight:700, color:'var(--cyan)', fontFamily:'DM Mono,monospace' }}>{fmtCurrency(o.bill?.grand_total)}</td>
                  <td><span className="badge b-gray">{o.bill?.payment_method?.toUpperCase()}</span></td>
                  <td><button className="btn btn-sm btn-cyan" onClick={() => setReceiptOrder(o)}>View</button></td>
                </tr>
              ))}</tbody>
            </table></div>
          </>
        )}
        {paid.length === 0 && <EmptyState icon="💰" text="No paid orders yet" />}
      </div>
    </div>
  )
}

const PAGE_TITLES = { dashboard:'Dashboard', billing:'Generate Bills', payments:'Payments' }

export default function CashierLayout() {
  const { user } = useAuth()
  const [page, setPage] = useState('dashboard')
  const [collapsed, setCollapsed] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [orders, setOrders] = useState([])
  const { toasts, add: toast, remove } = useToast()
  const notifRef = useRef(null)

  const load = () => ordersAPI.all().then(r => setOrders(r.data)).catch(() => {})
  useEffect(() => { load() }, [])
  useEffect(() => { const i = setInterval(load, 6000); return () => clearInterval(i) }, [])

  useEffect(() => {
    const handler = e => { if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const readyCount = orders.filter(o => o.status === 'ready').length
  const notifications = orders.filter(o => o.status === 'ready').map(o => ({
    title: `Order Ready — Table ${o.table_no}`,
    desc: `${fmtCurrency(o.subtotal)} — generate bill`,
    color: 'var(--sapphire)'
  }))

  const renderPage = () => {
    switch (page) {
      case 'dashboard': return <CashierDashboard orders={orders} />
      case 'billing':   return <GenerateBills orders={orders} toast={toast} onBillGenerated={load} />
      case 'payments':  return <PaymentsPage orders={orders} onRefresh={load} />
      default:          return <CashierDashboard orders={orders} />
    }
  }

  return (
    <div className="app">
      <Sidebar page={page} setPage={setPage} collapsed={collapsed} setCollapsed={setCollapsed} badges={{ billing: readyCount }} />
      <div className="main-area" style={{ position:'relative' }}>
        <ToastContainer toasts={toasts} remove={remove} />
        <div ref={notifRef}>
          <Topbar title={PAGE_TITLES[page] || 'Dashboard'} user={user} pendingCount={readyCount} notifications={notifications} onNotifClick={() => setNotifOpen(!notifOpen)} notifOpen={notifOpen} />
        </div>
        {renderPage()}
      </div>
    </div>
  )
}
