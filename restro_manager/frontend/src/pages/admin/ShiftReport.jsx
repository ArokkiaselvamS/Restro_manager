import { useState } from 'react'
import { ordersAPI } from '../../utils/api'
import { fmtCurrency, orderId } from '../../utils/helpers'

/**
 * ShiftReport — Generates a printable shift summary for admin.
 * Shows orders, revenue, staff performance for any date range.
 */
export default function ShiftReport({ orders, users, onClose }) {
  const [range, setRange] = useState('today')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')

  const filterOrders = () => {
    const now = new Date()
    let from, to
    switch (range) {
      case 'today':
        from = new Date(now.setHours(0,0,0,0)); to = new Date(); break
      case 'yesterday':
        from = new Date(now); from.setDate(from.getDate()-1); from.setHours(0,0,0,0)
        to = new Date(from); to.setHours(23,59,59,999); break
      case 'week':
        from = new Date(now); from.setDate(from.getDate()-7); to = new Date(); break
      case 'month':
        from = new Date(now); from.setDate(1); from.setHours(0,0,0,0); to = new Date(); break
      case 'custom':
        from = customFrom ? new Date(customFrom) : new Date(0); to = customTo ? new Date(customTo) : new Date(); break
      default:
        return orders
    }
    return orders.filter(o => {
      const d = new Date(o.created_at)
      return d >= from && d <= to
    })
  }

  const filtered = filterOrders()
  const paid = filtered.filter(o => o.status === 'paid')
  const cancelled = filtered.filter(o => o.status === 'cancelled')
  const active = filtered.filter(o => !['paid','cancelled'].includes(o.status))
  const revenue = paid.reduce((s, o) => s + (o.bill?.grand_total || 0), 0)
  const discounts = paid.reduce((s, o) => s + (o.bill?.discount_amt || 0), 0)
  const taxes = paid.reduce((s, o) => s + ((o.bill?.cgst||0) + (o.bill?.sgst||0)), 0)
  const svcCharges = paid.reduce((s, o) => s + (o.bill?.service_charge||0), 0)
  const payM = { cash: 0, card: 0, upi: 0 }
  paid.forEach(o => { if (o.bill?.payment_method) payM[o.bill.payment_method] = (payM[o.bill.payment_method]||0) + 1 })
  const waiters = users.filter(u => u.role === 'waiter')
  const chefs = users.filter(u => u.role === 'chef')

  const printReport = () => {
    const el = document.getElementById('shift-report-content')
    if (!el) return
    const w = window.open('', '_blank', 'width=800,height:900')
    w.document.write(`<html><head><title>Shift Report</title>
    <link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Playfair+Display:wght@700&display=swap" rel="stylesheet">
    <style>
      *{box-sizing:border-box;margin:0;padding:0}
      body{font-family:Arial,sans-serif;background:#fff;color:#111;padding:30px;font-size:13px}
      h1{font-family:'Playfair Display',serif;font-size:24px;margin-bottom:4px}
      h2{font-size:15px;margin:20px 0 8px;border-bottom:2px solid #111;padding-bottom:4px}
      table{width:100%;border-collapse:collapse;margin-bottom:16px}
      th{text-align:left;padding:6px;background:#f0f0f0;font-size:11px;text-transform:uppercase;letter-spacing:0.5px}
      td{padding:6px;border-bottom:1px solid #eee;font-size:12px}
      .grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:20px}
      .stat{background:#f9f9f9;border:1px solid #ddd;border-radius:6px;padding:12px}
      .stat-val{font-size:22px;font-weight:700;margin-top:4px}
      .stat-lbl{font-size:10px;color:#666;text-transform:uppercase;letter-spacing:0.5px}
    </style></head><body>${el.innerHTML}</body></html>`)
    w.document.close()
    setTimeout(() => { w.print() }, 500)
  }

  const rangeLabel = { today:'Today', yesterday:'Yesterday', week:'Last 7 Days', month:'This Month', custom:'Custom Range' }

  return (
    <div style={{ position:'absolute', inset:0, background:'rgba(0,0,0,0.78)', display:'flex', alignItems:'flex-start', justifyContent:'center', zIndex:200, padding:20, overflowY:'auto', backdropFilter:'blur(2px)' }}>
      <div style={{ background:'var(--s1)', border:'1px solid var(--br2)', borderRadius:16, padding:24, width:'100%', maxWidth:720, margin:'auto' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:18 }}>
          <div style={{ fontFamily:'Playfair Display,serif', fontSize:16, fontWeight:700, color:'var(--t1)' }}>Shift Report</div>
          <div style={{ display:'flex', gap:8 }}>
            <button onClick={printReport} style={{ background:'var(--sapbg)', color:'var(--sapphire)', border:'1px solid var(--sapddr)', borderRadius:8, padding:'7px 13px', cursor:'pointer', fontSize:12, fontWeight:700, fontFamily:'DM Sans,sans-serif' }}>🖨 Print</button>
            <button onClick={onClose} style={{ background:'var(--s3)', color:'var(--t2)', border:'1px solid var(--br)', borderRadius:8, padding:'7px 13px', cursor:'pointer', fontSize:12, fontWeight:700, fontFamily:'DM Sans,sans-serif' }}>✕ Close</button>
          </div>
        </div>

        {/* Range selector */}
        <div style={{ display:'flex', gap:6, marginBottom:16, flexWrap:'wrap' }}>
          {['today','yesterday','week','month','custom'].map(r => (
            <button key={r} onClick={() => setRange(r)} style={{ padding:'6px 12px', borderRadius:8, fontSize:12, fontWeight:700, cursor:'pointer', border:'none', fontFamily:'DM Sans,sans-serif', background: range===r?'var(--gold)':'var(--s3)', color: range===r?'#080b12':'var(--t2)' }}>
              {rangeLabel[r]}
            </button>
          ))}
        </div>
        {range === 'custom' && (
          <div style={{ display:'flex', gap:10, marginBottom:14 }}>
            <div style={{ flex:1 }}>
              <label style={{ fontSize:10, color:'var(--t2)', fontWeight:700, display:'block', marginBottom:4, textTransform:'uppercase', letterSpacing:'0.5px' }}>From</label>
              <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)} style={{ background:'var(--s2)', border:'1px solid var(--br)', color:'var(--t1)', borderRadius:8, padding:'8px 11px', fontSize:13, outline:'none', width:'100%', fontFamily:'DM Sans,sans-serif' }} />
            </div>
            <div style={{ flex:1 }}>
              <label style={{ fontSize:10, color:'var(--t2)', fontWeight:700, display:'block', marginBottom:4, textTransform:'uppercase', letterSpacing:'0.5px' }}>To</label>
              <input type="date" value={customTo} onChange={e => setCustomTo(e.target.value)} style={{ background:'var(--s2)', border:'1px solid var(--br)', color:'var(--t1)', borderRadius:8, padding:'8px 11px', fontSize:13, outline:'none', width:'100%', fontFamily:'DM Sans,sans-serif' }} />
            </div>
          </div>
        )}

        {/* Report content */}
        <div id="shift-report-content" style={{ background:'#fefefe', color:'#111', borderRadius:12, padding:24, fontFamily:'Arial,sans-serif' }}>
          <h1 style={{ fontFamily:'Playfair Display,serif', fontSize:24, marginBottom:4 }}>RestroManager</h1>
          <div style={{ fontSize:12, color:'#666', marginBottom:4 }}>123 Food Street, Chennai — GSTIN: 33ABCDE1234F1Z5</div>
          <div style={{ fontSize:14, fontWeight:700, color:'#111', marginBottom:2 }}>Shift Report — {rangeLabel[range]}</div>
          <div style={{ fontSize:11, color:'#888', marginBottom:20 }}>Generated: {new Date().toLocaleString('en-IN')}</div>

          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12, marginBottom:20 }}>
            {[
              ['Total Orders', filtered.length],
              ['Paid Orders', paid.length],
              ['Revenue', fmtCurrency(revenue)],
              ['Discounts Given', fmtCurrency(discounts)],
              ['Tax Collected', fmtCurrency(taxes)],
              ['Service Charges', fmtCurrency(svcCharges)],
            ].map(([l, v]) => (
              <div key={l} style={{ background:'#f9f9f9', border:'1px solid #ddd', borderRadius:6, padding:12 }}>
                <div style={{ fontSize:10, color:'#666', textTransform:'uppercase', letterSpacing:'0.5px' }}>{l}</div>
                <div style={{ fontSize:18, fontWeight:700, marginTop:4 }}>{v}</div>
              </div>
            ))}
          </div>

          <h2 style={{ fontSize:14, fontWeight:700, borderBottom:'2px solid #111', paddingBottom:4, marginBottom:10 }}>Payment Methods</h2>
          <div style={{ display:'flex', gap:16, marginBottom:20 }}>
            {[['💵 Cash','cash'],['💳 Card','card'],['📱 UPI','upi']].map(([l,k]) => (
              <div key={k} style={{ flex:1, background:'#f0f0f0', borderRadius:6, padding:'10px 14px', textAlign:'center' }}>
                <div style={{ fontSize:13 }}>{l}</div>
                <div style={{ fontSize:20, fontWeight:700 }}>{payM[k]}</div>
                <div style={{ fontSize:10, color:'#666' }}>payments</div>
              </div>
            ))}
          </div>

          <h2 style={{ fontSize:14, fontWeight:700, borderBottom:'2px solid #111', paddingBottom:4, marginBottom:10 }}>Order Summary</h2>
          <table style={{ width:'100%', borderCollapse:'collapse', marginBottom:20 }}>
            <thead><tr style={{ background:'#f0f0f0' }}>
              {['Order','Table','Waiter','Items','Subtotal','Grand Total','Payment','Status'].map(h => (
                <th key={h} style={{ textAlign:'left', padding:6, fontSize:10, textTransform:'uppercase', letterSpacing:'0.5px' }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {paid.slice().reverse().map(o => (
                <tr key={o.id}>
                  <td style={{ padding:'5px 6px', fontSize:11, borderBottom:'1px solid #eee', fontWeight:700 }}>{orderId(o.id)}</td>
                  <td style={{ padding:'5px 6px', fontSize:11, borderBottom:'1px solid #eee' }}>T{o.table_no}</td>
                  <td style={{ padding:'5px 6px', fontSize:11, borderBottom:'1px solid #eee' }}>{o.waiter?.name||'—'}</td>
                  <td style={{ padding:'5px 6px', fontSize:11, borderBottom:'1px solid #eee' }}>{o.items?.length||0}</td>
                  <td style={{ padding:'5px 6px', fontSize:11, borderBottom:'1px solid #eee' }}>{fmtCurrency(o.subtotal)}</td>
                  <td style={{ padding:'5px 6px', fontSize:11, borderBottom:'1px solid #eee', fontWeight:700 }}>{fmtCurrency(o.bill?.grand_total)}</td>
                  <td style={{ padding:'5px 6px', fontSize:11, borderBottom:'1px solid #eee' }}>{o.bill?.payment_method?.toUpperCase()}</td>
                  <td style={{ padding:'5px 6px', fontSize:11, borderBottom:'1px solid #eee' }}>{o.status}</td>
                </tr>
              ))}
              {paid.length === 0 && <tr><td colSpan={8} style={{ textAlign:'center', padding:16, color:'#999' }}>No paid orders in this period</td></tr>}
            </tbody>
          </table>

          <h2 style={{ fontSize:14, fontWeight:700, borderBottom:'2px solid #111', paddingBottom:4, marginBottom:10 }}>Staff Performance</h2>
          <table style={{ width:'100%', borderCollapse:'collapse', marginBottom:20 }}>
            <thead><tr style={{ background:'#f0f0f0' }}>
              {['Waiter','Total Orders','Paid Orders','Revenue Generated'].map(h => (
                <th key={h} style={{ textAlign:'left', padding:6, fontSize:10, textTransform:'uppercase', letterSpacing:'0.5px' }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {waiters.map(w => {
                const wo = filtered.filter(o => o.waiter_id === w.id)
                const wp = wo.filter(o => o.status === 'paid')
                const wr = wp.reduce((s, o) => s + (o.bill?.grand_total||0), 0)
                return (
                  <tr key={w.id}>
                    <td style={{ padding:'5px 6px', fontSize:12, borderBottom:'1px solid #eee', fontWeight:600 }}>{w.name}</td>
                    <td style={{ padding:'5px 6px', fontSize:12, borderBottom:'1px solid #eee' }}>{wo.length}</td>
                    <td style={{ padding:'5px 6px', fontSize:12, borderBottom:'1px solid #eee' }}>{wp.length}</td>
                    <td style={{ padding:'5px 6px', fontSize:12, borderBottom:'1px solid #eee', fontWeight:700 }}>{fmtCurrency(wr)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          <div style={{ borderTop:'1px solid #ddd', paddingTop:10, fontSize:10, color:'#999', textAlign:'center' }}>
            This report was generated by RestroManager · {new Date().toLocaleString('en-IN')} · Confidential
          </div>
        </div>
      </div>
    </div>
  )
}
