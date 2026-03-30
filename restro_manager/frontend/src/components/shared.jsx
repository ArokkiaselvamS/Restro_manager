import { useState, useEffect } from 'react'
import { STATUS_CLASSES, STATUS_LABELS, fmtDateTime, orderId, billNo } from '../utils/helpers'

/* ── StatusBadge ──────────────────────────── */
export function StatusBadge({ status }) {
  const cls = STATUS_CLASSES[status] || 'b-gray'
  const label = STATUS_LABELS[status] || status
  const dots = { preparing: 'd-gold', ready: 'd-sap', paid: 'd-em', busy: 'd-gold', preparing_chef: 'd-gold' }
  return (
    <span className={`badge ${cls}`}>
      {dots[status] && <span className={`dot ${dots[status]}`} />}
      {label}
    </span>
  )
}

/* ── Toast ────────────────────────────────── */
export function ToastContainer({ toasts, remove }) {
  const icons = { success: '✓', info: 'ℹ', warn: '⚠', error: '✕' }
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.type}`}>
          <span style={{ fontSize: 14 }}>{t.icon || icons[t.type]}</span>
          <span style={{ flex: 1 }}>{t.msg}</span>
          <span style={{ cursor: 'pointer', color: 'var(--t3)', fontSize: 14 }} onClick={() => remove(t.id)}>✕</span>
        </div>
      ))}
    </div>
  )
}

export function useToast() {
  const [toasts, setToasts] = useState([])
  const add = (msg, type = 'info', icon = null) => {
    const id = Date.now()
    setToasts(t => [...t, { id, msg, type, icon }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500)
  }
  const remove = id => setToasts(t => t.filter(x => x.id !== id))
  return { toasts, add, remove }
}

/* ── Clock ────────────────────────────────── */
export function Clock() {
  const [time, setTime] = useState(new Date())
  useEffect(() => {
    const i = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(i)
  }, [])
  return (
    <div className="tb-clock">
      {time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
    </div>
  )
}

/* ── Avatar ───────────────────────────────── */
export function Avatar({ initials, color = 'gold', size = 36 }) {
  const colors = {
    gold: 'var(--gold)', em: 'var(--emerald)', sap: 'var(--sapphire)',
    vlt: 'var(--violet)', ruby: 'var(--ruby)', cyan: 'var(--cyan)'
  }
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: colors[color] || colors.gold,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.35, fontWeight: 700, color: '#080b12',
      fontFamily: 'DM Mono, monospace', flexShrink: 0
    }}>
      {initials}
    </div>
  )
}

/* ── Spinner ──────────────────────────────── */
export function Spinner() {
  return <div className="loading">⏳ Loading...</div>
}

/* ── EmptyState ───────────────────────────── */
export function EmptyState({ icon = '📭', text = 'Nothing here yet' }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">{icon}</span>
      <div className="empty-text">{text}</div>
    </div>
  )
}

/* ── Modal ────────────────────────────────── */
export function Modal({ title, onClose, children, maxWidth = 520 }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth }}>
        <div className="modal-title">
          {title}
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

/* ── ReceiptModal ─────────────────────────── */
export function ReceiptModal({ order, bill, waiterName, onClose }) {
  if (!order) return null
  const bn = billNo(order.id)
  const now = new Date(order.created_at || Date.now())
  const bars = [3,1,4,2,3,1,2,4,1,3,2,1,4,3,2,1,3,4,2,3,1,4,2,3,1,2,3,4,1,2]
  const payColors = {
    cash:        { bg: '#fef9c3', color: '#713f12', label: '💵 CASH' },
    card:        { bg: '#dbeafe', color: '#1e40af', label: '💳 CARD' },
    upi:         { bg: '#ede9fe', color: '#5b21b6', label: '📱 UPI' },
    'cash+card': { bg: '#fdf2f8', color: '#9d174d', label: '💵💳 CASH+CARD' },
    'cash+upi':  { bg: '#f0fdf4', color: '#166534', label: '💵📱 CASH+UPI' },
    'upi+card':  { bg: '#eff6ff', color: '#1e40af', label: '📱💳 UPI+CARD' },
  }
  const method = (bill?.payment_method || order?.bill?.payment_method || 'cash').toLowerCase()
  const pc = payColors[method] || payColors.cash

  const printBill = () => {
    const el = document.getElementById('rcp-content')
    if (!el) return
    const w = window.open('', '_blank', 'width=440,height=820')
    w.document.write(`<html><head><title>Bill ${bn}</title>
      <link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Playfair+Display:wght@700&display=swap" rel="stylesheet">
      <style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:"DM Mono",monospace;background:#fff;color:#111;padding:20px}</style>
    </head><body>${el.innerHTML}</body></html>`)
    w.document.close()
    setTimeout(() => { w.print() }, 600)
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ width: '100%', maxWidth: 420, margin: 'auto' }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 10, justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={onClose}>✕ Close</button>
          <button className="btn btn-sap" onClick={printBill}>🖨 Print</button>
        </div>
        <div className="receipt-paper" id="rcp-content">
          <div className="rcp-name">RESTRO MANAGER</div>
          <div className="rcp-tagline">Fine Dining & Hospitality</div>
          <div className="rcp-addr">
            123 Food Street, Nungambakkam<br />
            Chennai, Tamil Nadu — 600034<br />
            GSTIN: 33ABCDE1234F1Z5 | +91-99999-00000
          </div>
          <hr className="rcp-sep" />
          <div className="rcp-meta"><span>Bill No: <strong>{bn}</strong></span><span>{now.toLocaleDateString('en-IN')}</span></div>
          <div className="rcp-meta"><span>Time: {now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span><span>Table: <strong>{order.table_no}</strong></span></div>
          <div className="rcp-meta"><span>Waiter: {waiterName}</span><span>Order: {orderId(order.id)}</span></div>
          <hr className="rcp-sep" />
          <div className="rcp-section">— ORDER DETAILS —</div>
          <div style={{ display: 'flex', fontSize: 9, color: '#aaa', borderBottom: '1px solid #ddd', paddingBottom: 4, marginBottom: 2 }}>
            <span style={{ flex: 1 }}>ITEM</span>
            <span style={{ width: 25, textAlign: 'center' }}>QTY</span>
            <span style={{ width: 52, textAlign: 'right' }}>RATE</span>
            <span style={{ width: 55, textAlign: 'right' }}>AMT</span>
          </div>
          {order.items?.map((item, i) => (
            <div className="rcp-item" key={i}>
              <span style={{ flex: 1 }}>{item.name}</span>
              <span style={{ width: 25, textAlign: 'center', color: '#666' }}>{item.quantity}</span>
              <span style={{ width: 52, textAlign: 'right', color: '#666' }}>₹{item.price}</span>
              <span style={{ width: 55, textAlign: 'right', fontWeight: 700 }}>₹{item.price * item.quantity}</span>
            </div>
          ))}
          <hr className="rcp-sep" />
          <div className="rcp-row"><span>Sub Total</span><span>₹{bill?.subtotal || order?.bill?.subtotal || 0}</span></div>
          {(bill?.discount_amt || order?.bill?.discount_amt) > 0 && 
            <div className="rcp-row" style={{ color: '#16a34a' }}><span>Discount ({bill?.discount_pct || order?.bill?.discount_pct}%)</span><span>−₹{bill?.discount_amt || order?.bill?.discount_amt}</span></div>
          }
          <div className="rcp-row"><span>Service Charge (10%)</span><span>₹{bill?.service_charge || order?.bill?.service_charge || 0}</span></div>
          <div className="rcp-row"><span>CGST @ 2.5%</span><span>₹{bill?.cgst || order?.bill?.cgst || 0}</span></div>
          <div className="rcp-row"><span>SGST @ 2.5%</span><span>₹{bill?.sgst || order?.bill?.sgst || 0}</span></div>
          <div className="rcp-total"><span>GRAND TOTAL</span><span>₹{bill?.grand_total || order?.bill?.grand_total || 0}</span></div>
          <div style={{ textAlign: 'center', margin: '8px 0' }}>
            <span style={{ display: 'inline-block', padding: '4px 16px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: pc.bg, color: pc.color }}>{pc.label}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, margin: '6px 0' }}>
            {['VISA','MASTER','UPI','RUPAY','AMEX'].map(p => (
              <span key={p} style={{ background: '#f0f0f0', borderRadius: 3, padding: '2px 6px', fontSize: 8, fontWeight: 700, color: '#555' }}>{p}</span>
            ))}
          </div>
          <hr className="rcp-sep" />
          <div className="rcp-barcode">
            {bars.map((w, i) => <div key={i} className="bc-bar" style={{ width: w * 1.8 + 'px', height: (i % 3 === 0 ? 32 : i % 2 === 0 ? 24 : 20) + 'px' }} />)}
          </div>
          <div style={{ textAlign: 'center', fontSize: 9, color: '#aaa', marginBottom: 6 }}>*{bn}*</div>
          <div className="rcp-footer">
            <div>★ Thank you for dining with us! ★</div>
            <div>Feedback: feedback@restromanager.in</div>
            <div style={{ marginTop: 6, color: '#555', fontWeight: 700 }}>RestroManager © {now.getFullYear()}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Topbar ───────────────────────────────── */
export function Topbar({ title, user, pendingCount = 0, notifications = [], onNotifClick, notifOpen }) {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light'
    document.documentElement.dataset.theme = next
    localStorage.setItem('theme', next)
    setTheme(next)
  }
  return (
    <div className="topbar">
      <div className="topbar-title">{title}</div>
      <div className="topbar-right">
        <Clock />
        <div
          className="btn btn-ghost btn-icon"
          style={{ position: 'relative' }}
          onClick={toggleTheme}
          title={theme === 'light' ? 'Switch to dark' : 'Switch to light'}
        >
          {theme === 'light' ? '🌙' : '☀️'}
        </div>
        <div style={{ position: 'relative' }}>
          <div
            className="btn btn-ghost btn-icon"
            style={{ position: 'relative' }}
            onClick={onNotifClick}
          >
            🔔
            {pendingCount > 0 && (
              <span style={{ width: 7, height: 7, background: 'var(--ruby)', borderRadius: '50%', position: 'absolute', top: 5, right: 5, border: '1.5px solid var(--s1)' }} />
            )}
          </div>
          {notifOpen && (
            <div className="notif-panel">
              <div className="notif-header">
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--t1)' }}>Notifications</span>
                <span style={{ fontSize: 11, color: 'var(--t3)' }}>{pendingCount} new</span>
              </div>
              {notifications.length === 0
                ? <div style={{ padding: 16, fontSize: 12, color: 'var(--t3)', textAlign: 'center' }}>All caught up!</div>
                : notifications.map((n, i) => (
                  <div key={i} className="notif-item">
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: n.color || 'var(--gold)', flexShrink: 0, marginTop: 3 }} />
                    <div>
                      <div style={{ color: 'var(--t1)', fontWeight: 600 }}>{n.title}</div>
                      <div style={{ color: 'var(--t3)', marginTop: 2 }}>{n.desc}</div>
                    </div>
                  </div>
                ))
              }
            </div>
          )}
        </div>
        <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--goldbg)', border: '1px solid var(--goldbdr)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: 'var(--gold)', fontFamily: 'DM Mono,monospace' }}>
          {user?.avatar || user?.name?.[0] || 'U'}
        </div>
      </div>
    </div>
  )
}
