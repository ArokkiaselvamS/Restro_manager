import { useState } from 'react'
import { orderId, fmtCurrency } from '../../utils/helpers'

/**
 * TableMap — Interactive visual floor plan with clickable tables.
 * Shows real-time occupancy and order info per table.
 */
export default function TableMap({ orders, users, onTableClick }) {
  const [hovered, setHovered] = useState(null)
  const active = orders.filter(o => !['paid','cancelled'].includes(o.status))

  const getTableData = (id) => {
    const order = active.find(o => o.table_no === id)
    const waiter = users.find(u => order && u.id === order.waiter_id)
    return { order, waiter, status: order ? order.status : 'free' }
  }

  const statusColor = {
    free: { bg: 'var(--s2)', border: 'var(--br)', text: 'var(--t3)', num: 'var(--t2)' },
    pending: { bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.35)', text: 'var(--ruby)', num: 'var(--ruby)' },
    preparing: { bg: 'var(--goldbg)', border: 'var(--goldbdr)', text: 'var(--gold)', num: 'var(--gold)' },
    ready: { bg: 'var(--sapbg)', border: 'var(--sapddr)', text: 'var(--sapphire)', num: 'var(--sapphire)' },
    billed: { bg: 'var(--vltbg)', border: 'var(--vltddr)', text: 'var(--violet)', num: 'var(--violet)' },
  }

  const layout = [
    [1,2,3,4,5],
    [6,7,8,9,10],
    [null,11,12,13,null],
    [14,15,16,17,18],
    [null,19,20,null,null],
  ]

  return (
    <div>
      {/* Legend */}
      <div style={{ display:'flex', gap:16, marginBottom:16, flexWrap:'wrap' }}>
        {[['free','var(--t2)','var(--br)','Free'],['pending','var(--ruby)','rgba(239,68,68,0.3)','Order Pending'],['preparing','var(--gold)','var(--goldbdr)','Preparing'],['ready','var(--sapphire)','var(--sapddr)','Ready to Serve'],['billed','var(--violet)','var(--vltddr)','Bill Sent']].map(([s,c,b,l]) => (
          <div key={s} style={{ display:'flex', alignItems:'center', gap:6, fontSize:11, color:'var(--t2)' }}>
            <div style={{ width:14, height:14, borderRadius:4, background:`rgba(${c},0.1)`, border:`1px solid ${b}`, flexShrink:0 }} />
            {l}
          </div>
        ))}
      </div>

      {/* Floor grid */}
      <div style={{ display:'inline-flex', flexDirection:'column', gap:10 }}>
        {layout.map((row, ri) => (
          <div key={ri} style={{ display:'flex', gap:10 }}>
            {row.map((tableId, ci) => {
              if (tableId === null) return <div key={ci} style={{ width:90, height:90 }} />
              const { order, waiter, status } = getTableData(tableId)
              const sc = statusColor[status] || statusColor.free
              const isHov = hovered === tableId
              return (
                <div
                  key={tableId}
                  style={{ width:90, height:90, border:`1.5px solid ${isHov ? 'var(--gold)' : sc.border}`, borderRadius:12, background: isHov ? 'var(--goldbg)' : sc.bg, cursor:'pointer', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:4, transition:'all 0.15s', transform: isHov ? 'translateY(-2px)' : 'none', position:'relative' }}
                  onMouseEnter={() => setHovered(tableId)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => onTableClick && onTableClick(tableId, order)}
                >
                  <div style={{ fontFamily:'Playfair Display,serif', fontSize:22, fontWeight:700, color: isHov ? 'var(--gold)' : sc.num, lineHeight:1 }}>{tableId}</div>
                  <div style={{ fontSize:9, color: isHov ? 'var(--gold)' : sc.text, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.8px' }}>
                    {status === 'free' ? 'FREE' : status.toUpperCase()}
                  </div>
                  {order && (
                    <div style={{ fontSize:9, color:'var(--t3)', fontFamily:'DM Mono,monospace' }}>{orderId(order.id)}</div>
                  )}
                  {/* Pulse for active orders */}
                  {['pending','preparing'].includes(status) && (
                    <div style={{ position:'absolute', top:6, right:6, width:8, height:8, borderRadius:'50%', background: status==='pending'?'var(--ruby)':'var(--gold)', animation:'pulse 2s infinite' }} />
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}`}</style>

      {/* Stats row */}
      <div style={{ display:'flex', gap:12, marginTop:16 }}>
        {[
          ['Free', 20 - active.length, 'var(--emerald)'],
          ['Occupied', active.length, 'var(--gold)'],
          ['Total', 20, 'var(--t2)'],
        ].map(([l,v,c]) => (
          <div key={l} style={{ background:'var(--s2)', border:'1px solid var(--br)', borderRadius:10, padding:'10px 16px', textAlign:'center' }}>
            <div style={{ fontSize:10, color:'var(--t3)', textTransform:'uppercase', letterSpacing:'0.7px', marginBottom:3 }}>{l}</div>
            <div style={{ fontSize:20, fontWeight:700, color:c, fontFamily:'DM Mono,monospace' }}>{v}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
