import { useState } from 'react'
import { fmtCurrency, calcBill } from '../../utils/helpers'

/**
 * BillCalculator — Standalone utility for cashiers.
 * Calculate split bills, apply discounts on the fly, estimate totals.
 */
export default function BillCalculator({ onClose }) {
  const [items, setItems] = useState([{ name: '', price: '', qty: 1 }])
  const [discount, setDiscount] = useState(0)
  const [payMethod, setPayMethod] = useState('cash')
  const [splitBy, setSplitBy] = useState(1)

  const addItem = () => setItems(i => [...i, { name: '', price: '', qty: 1 }])
  const remItem = idx => setItems(i => i.filter((_, j) => j !== idx))
  const setItem = (idx, field, val) => setItems(i => i.map((item, j) => j === idx ? { ...item, [field]: val } : item))

  const validItems = items.filter(i => i.name && i.price > 0)
  const subtotal = validItems.reduce((s, i) => s + (parseFloat(i.price)||0) * i.qty, 0)
  const bill = subtotal > 0 ? calcBill(subtotal, discount, payMethod) : null
  const perPerson = bill ? Math.ceil(bill.grandTotal / splitBy) : 0

  return (
    <div style={{ position:'absolute', inset:0, background:'rgba(0,0,0,0.78)', display:'flex', alignItems:'flex-start', justifyContent:'center', zIndex:200, padding:20, overflowY:'auto', backdropFilter:'blur(2px)' }}>
      <div style={{ background:'var(--s1)', border:'1px solid var(--br2)', borderRadius:16, padding:24, width:'100%', maxWidth:560, margin:'auto' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:18 }}>
          <div style={{ fontFamily:'Playfair Display,serif', fontSize:16, fontWeight:700, color:'var(--t1)' }}>Bill Calculator</div>
          <button onClick={onClose} style={{ background:'none', border:'none', color:'var(--t3)', cursor:'pointer', fontSize:20 }}>✕</button>
        </div>

        {/* Items */}
        <div style={{ marginBottom:14 }}>
          <div style={{ fontSize:10, color:'var(--t2)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.6px', marginBottom:8 }}>Items</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 80px 50px 30px', gap:6, marginBottom:6 }}>
            {['Item Name','Price','Qty',''].map(h => <div key={h} style={{ fontSize:9, color:'var(--t3)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px' }}>{h}</div>)}
          </div>
          {items.map((item, idx) => (
            <div key={idx} style={{ display:'grid', gridTemplateColumns:'1fr 80px 50px 30px', gap:6, marginBottom:6 }}>
              <input className="inp" value={item.name} onChange={e => setItem(idx,'name',e.target.value)} placeholder="Item name" style={{ fontSize:12 }} />
              <input className="inp" type="number" value={item.price} onChange={e => setItem(idx,'price',e.target.value)} placeholder="₹0" style={{ fontSize:12, textAlign:'right' }} />
              <input className="inp" type="number" value={item.qty} min="1" onChange={e => setItem(idx,'qty',parseInt(e.target.value)||1)} style={{ fontSize:12, textAlign:'center' }} />
              <button onClick={() => remItem(idx)} style={{ background:'var(--rubybg)', border:'1px solid var(--rubyddr)', color:'var(--ruby)', borderRadius:6, cursor:'pointer', fontSize:14, fontWeight:700 }}>×</button>
            </div>
          ))}
          <button onClick={addItem} style={{ background:'var(--s2)', border:'1px dashed var(--br2)', color:'var(--t2)', borderRadius:8, padding:'7px 14px', cursor:'pointer', fontSize:12, fontWeight:600, width:'100%', fontFamily:'DM Sans,sans-serif' }}>
            + Add Item
          </button>
        </div>

        {/* Options */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:14 }}>
          <div>
            <div style={{ fontSize:10, color:'var(--t2)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.6px', marginBottom:6 }}>Discount</div>
            <div style={{ display:'flex', gap:4, flexWrap:'wrap' }}>
              {[0,5,10,15,20].map(v => (
                <button key={v} onClick={() => setDiscount(v)} style={{ padding:'5px 9px', borderRadius:6, fontSize:11, fontWeight:700, cursor:'pointer', border:'none', fontFamily:'DM Sans,sans-serif', background:discount===v?'var(--gold)':'var(--s3)', color:discount===v?'#080b12':'var(--t2)' }}>{v}%</button>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontSize:10, color:'var(--t2)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.6px', marginBottom:6 }}>Payment</div>
            <div style={{ display:'flex', gap:4 }}>
              {[['cash','💵'],['card','💳'],['upi','📱']].map(([v,i]) => (
                <button key={v} onClick={() => setPayMethod(v)} style={{ padding:'5px 9px', borderRadius:6, fontSize:11, fontWeight:700, cursor:'pointer', border:'none', fontFamily:'DM Sans,sans-serif', background:payMethod===v?'var(--gold)':'var(--s3)', color:payMethod===v?'#080b12':'var(--t2)' }}>{i} {v}</button>
              ))}
            </div>
          </div>
        </div>

        {/* Split bill */}
        <div style={{ marginBottom:14 }}>
          <div style={{ fontSize:10, color:'var(--t2)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.6px', marginBottom:6 }}>Split Bill</div>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <span style={{ fontSize:12, color:'var(--t2)' }}>Split between</span>
            <div style={{ display:'flex', alignItems:'center', gap:6 }}>
              <button onClick={() => setSplitBy(Math.max(1,splitBy-1))} style={{ width:28, height:28, borderRadius:'50%', background:'var(--s3)', border:'1px solid var(--br2)', color:'var(--t1)', cursor:'pointer', fontSize:16, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center' }}>−</button>
              <span style={{ fontSize:16, fontWeight:800, color:'var(--t1)', minWidth:28, textAlign:'center', fontFamily:'DM Mono,monospace' }}>{splitBy}</span>
              <button onClick={() => setSplitBy(splitBy+1)} style={{ width:28, height:28, borderRadius:'50%', background:'var(--s3)', border:'1px solid var(--br2)', color:'var(--t1)', cursor:'pointer', fontSize:16, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center' }}>+</button>
            </div>
            <span style={{ fontSize:12, color:'var(--t2)' }}>people</span>
          </div>
        </div>

        {/* Result */}
        {bill ? (
          <div style={{ background:'var(--s2)', border:'1px solid var(--br)', borderRadius:12, padding:16 }}>
            {[
              ['Subtotal', fmtCurrency(bill.subtotal), 'var(--t1)'],
              ...(bill.discAmt > 0 ? [[`Discount (${discount}%)`, `−${fmtCurrency(bill.discAmt)}`, 'var(--emerald)']] : []),
              ['Service (10%)', fmtCurrency(bill.svcAmt), 'var(--t2)'],
              ['CGST (2.5%)', fmtCurrency(bill.cgst), 'var(--t2)'],
              ['SGST (2.5%)', fmtCurrency(bill.sgst), 'var(--t2)'],
            ].map(([l,v,c]) => (
              <div key={l} style={{ display:'flex', justifyContent:'space-between', fontSize:12, padding:'3px 0', color:c }}><span>{l}</span><span style={{ fontFamily:'DM Mono,monospace' }}>{v}</span></div>
            ))}
            <div style={{ height:1, background:'var(--br2)', margin:'8px 0' }} />
            <div style={{ display:'flex', justifyContent:'space-between', fontSize:18, fontWeight:800, color:'var(--gold)' }}>
              <span>Grand Total</span><span style={{ fontFamily:'DM Mono,monospace' }}>{fmtCurrency(bill.grandTotal)}</span>
            </div>
            {splitBy > 1 && (
              <div style={{ marginTop:10, padding:'10px 14px', background:'var(--sapbg)', border:'1px solid var(--sapddr)', borderRadius:8, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <span style={{ fontSize:12, color:'var(--sapphire)' }}>Per person ({splitBy} people)</span>
                <span style={{ fontSize:18, fontWeight:800, color:'var(--sapphire)', fontFamily:'DM Mono,monospace' }}>{fmtCurrency(perPerson)}</span>
              </div>
            )}
          </div>
        ) : (
          <div style={{ textAlign:'center', padding:'20px', color:'var(--t3)', fontSize:13, background:'var(--s2)', borderRadius:12, border:'1px dashed var(--br2)' }}>
            Add items above to calculate
          </div>
        )}
      </div>
    </div>
  )
}
