import { useState, useEffect } from 'react'
import { ordersAPI } from '../../utils/api'
import { orderId } from '../../utils/helpers'

/**
 * KitchenDisplaySystem — Full-screen order board for kitchen monitors.
 * Shows all active orders in a Kanban-style board: Pending | Preparing | Ready
 */
export default function KitchenDisplaySystem({ onClose }) {
  const [orders, setOrders] = useState({ pending: [], preparing: [], ready: [] })
  const [tick, setTick] = useState(0)

  const load = async () => {
    try {
      const [pend, prep, ready] = await Promise.all([
        ordersAPI.pending(),
        ordersAPI.all({ status: 'preparing' }),
        ordersAPI.all({ status: 'ready' }),
      ])
      setOrders({
        pending: pend.data,
        preparing: prep.data,
        ready: ready.data,
      })
    } catch {}
  }

  useEffect(() => {
    load()
    const interval = setInterval(() => { load(); setTick(t => t + 1) }, 3000)
    return () => clearInterval(interval)
  }, [])

  const col = (title, items, color, bg, dotColor) => (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 12, borderBottom: `2px solid ${color}` }}>
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: color }} />
        <span style={{ fontSize: 16, fontWeight: 800, color, fontFamily: 'DM Mono, monospace', textTransform: 'uppercase', letterSpacing: 2 }}>{title}</span>
        <span style={{ background: bg, color, border: `1px solid ${color}`, borderRadius: 20, padding: '2px 10px', fontSize: 13, fontWeight: 700, fontFamily: 'DM Mono, monospace' }}>{items.length}</span>
      </div>
      {items.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px 20px', color: '#3d4f75', fontSize: 13, border: '1px dashed #1e2840', borderRadius: 12 }}>
          No orders
        </div>
      ) : items.map(o => (
        <div key={o.id} style={{ background: bg, border: `1px solid ${color}`, borderRadius: 12, padding: 16, animation: 'fadeIn 0.3s ease' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontFamily: 'DM Mono, monospace', fontSize: 15, fontWeight: 800, color: '#e2e8f5' }}>{orderId(o.id)}</span>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: '#7c8db5' }}>T{o.table_no}</span>
              <span style={{ fontSize: 11, color: '#3d4f75', fontFamily: 'DM Mono, monospace' }}>
                {getElapsed(o.created_at)}
              </span>
            </div>
          </div>
          {o.note && (
            <div style={{ background: 'rgba(232,168,56,0.15)', border: '1px solid rgba(232,168,56,0.3)', borderRadius: 6, padding: '4px 8px', fontSize: 11, color: '#e8a838', marginBottom: 8 }}>
              ⚠ {o.note}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {o.items?.map((item, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#dde1f0', padding: '2px 0', borderBottom: i < o.items.length - 1 ? '1px solid rgba(30,40,64,0.6)' : 'none' }}>
                <span>{item.name}</span>
                <span style={{ fontWeight: 800, color, fontFamily: 'DM Mono, monospace' }}>×{item.quantity}</span>
              </div>
            ))}
          </div>
          {o.waiter && (
            <div style={{ marginTop: 8, fontSize: 10, color: '#3d4f75', textAlign: 'right' }}>Waiter: {o.waiter.name}</div>
          )}
        </div>
      ))}
    </div>
  )

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#080b12', zIndex: 9999, display: 'flex', flexDirection: 'column', fontFamily: 'DM Sans, system-ui, sans-serif' }}>
      <style>{`@keyframes fadeIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:translateY(0)}}`}</style>
      {/* Header */}
      <div style={{ padding: '14px 24px', background: '#0d111c', borderBottom: '1px solid #1e2840', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: '#e8a838', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Playfair Display, serif', fontSize: 18, fontWeight: 900, color: '#080b12' }}>R</div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#e2e8f5', fontFamily: 'Playfair Display, serif' }}>Kitchen Display System</div>
            <div style={{ fontSize: 11, color: '#3d4f75' }}>Live order board — refreshes every 3s</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <KDSClock />
          <div style={{ display: 'flex', gap: 8 }}>
            {[['pending','#ef4444'],['preparing','#e8a838'],['ready','#3b82f6']].map(([s,c]) => (
              <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#7c8db5' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: c }} />
                {orders[s]?.length} {s}
              </div>
            ))}
          </div>
          <button onClick={onClose} style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontSize: 12, fontWeight: 700, fontFamily: 'DM Sans, sans-serif' }}>
            ✕ Exit KDS
          </button>
        </div>
      </div>
      {/* Board */}
      <div style={{ flex: 1, display: 'flex', gap: 16, padding: '20px 24px', overflow: 'hidden' }}>
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
          {col('Pending', orders.pending, '#ef4444', 'rgba(239,68,68,0.08)', '#ef4444')}
        </div>
        <div style={{ width: 1, background: '#1e2840', flexShrink: 0 }} />
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
          {col('Preparing', orders.preparing, '#e8a838', 'rgba(232,168,56,0.08)', '#e8a838')}
        </div>
        <div style={{ width: 1, background: '#1e2840', flexShrink: 0 }} />
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
          {col('Ready', orders.ready, '#3b82f6', 'rgba(59,130,246,0.08)', '#3b82f6')}
        </div>
      </div>
    </div>
  )
}

function getElapsed(iso) {
  if (!iso) return ''
  const diff = Math.floor((Date.now() - new Date(iso)) / 60000)
  if (diff < 1) return 'just now'
  if (diff === 1) return '1 min ago'
  return `${diff} mins ago`
}

function KDSClock() {
  const [t, setT] = useState(new Date())
  useEffect(() => { const i = setInterval(() => setT(new Date()), 1000); return () => clearInterval(i) }, [])
  return (
    <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 14, color: '#7c8db5', background: '#121827', border: '1px solid #1e2840', borderRadius: 8, padding: '6px 12px' }}>
      {t.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
    </div>
  )
}
