import { orderId } from '../../utils/helpers'

/**
 * OrderTimeline — Visual step-by-step tracker for a single order.
 * Shows which stage the order is currently at with timestamps.
 */
export default function OrderTimeline({ order }) {
  const steps = [
    { key: 'pending',   icon: '📝', label: 'Order Placed',     desc: 'Sent to kitchen',           time: order.created_at },
    { key: 'preparing', icon: '🍳', label: 'Chef Preparing',   desc: 'Being cooked',              time: order.started_at },
    { key: 'ready',     icon: '✅', label: 'Food Ready',       desc: 'Waiting for bill',          time: order.completed_at },
    { key: 'billed',    icon: '🧾', label: 'Bill Generated',   desc: 'Cashier sent the bill',     time: null },
    { key: 'paid',      icon: '💰', label: 'Payment Done',     desc: 'Order complete',            time: null },
  ]

  const order_flow = ['pending','preparing','ready','billed','paid']
  const currentIdx = order_flow.indexOf(order.status)

  return (
    <div style={{ padding: '8px 0' }}>
      <div style={{ fontSize:12, color:'var(--t3)', marginBottom:12, fontFamily:'DM Mono,monospace' }}>
        {orderId(order.id)} · Table {order.table_no}
      </div>
      {steps.map((step, i) => {
        const done = i < currentIdx
        const active = i === currentIdx
        const pending = i > currentIdx

        return (
          <div key={step.key} style={{ display:'flex', gap:14, marginBottom: i < steps.length-1 ? 0 : 0 }}>
            {/* Line + dot */}
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', width:24 }}>
              <div style={{ width:24, height:24, borderRadius:'50%', border:`2px solid ${done||active?'var(--emerald)':'var(--br2)'}`, background: done?'var(--emerald)':active?'var(--emrbg)':'var(--s2)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, flexShrink:0, transition:'all 0.2s' }}>
                {done ? '✓' : active ? <span style={{ width:8, height:8, borderRadius:'50%', background:'var(--emerald)', display:'block', animation:'pulse 1.5s infinite' }} /> : ''}
              </div>
              {i < steps.length-1 && (
                <div style={{ width:2, flex:1, minHeight:24, background: done?'var(--emerald)':'var(--br)', margin:'2px 0', transition:'background 0.3s' }} />
              )}
            </div>
            {/* Content */}
            <div style={{ flex:1, paddingBottom: i < steps.length-1 ? 16 : 0 }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <span style={{ fontSize:14 }}>{step.icon}</span>
                <span style={{ fontSize:13, fontWeight: active?700:600, color: done||active?'var(--t1)':'var(--t3)' }}>{step.label}</span>
                {active && <span style={{ fontSize:10, background:'var(--emrbg)', color:'var(--emerald)', border:'1px solid var(--emrddr)', borderRadius:20, padding:'1px 7px', fontWeight:700 }}>Current</span>}
              </div>
              <div style={{ fontSize:11, color: done||active?'var(--t2)':'var(--t4)', marginTop:2 }}>{step.desc}</div>
              {step.time && <div style={{ fontSize:10, color:'var(--t3)', marginTop:2, fontFamily:'DM Mono,monospace' }}>{new Date(step.time).toLocaleTimeString()}</div>}
            </div>
          </div>
        )
      })}
      <style>{`@keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.5;transform:scale(0.8)}}`}</style>
    </div>
  )
}
