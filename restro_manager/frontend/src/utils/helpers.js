export const GST_RATE = 0.05
export const SERVICE_CHARGE_RATE = 0.10

export function calcBill(subtotal, discountPct = 0, payMethod = 'cash') {
  const discAmt = Math.round(subtotal * (discountPct / 100))
  const afterDisc = subtotal - discAmt
  const svcAmt = Math.round(afterDisc * SERVICE_CHARGE_RATE)
  const taxBase = afterDisc + svcAmt
  const cgst = Math.round(taxBase * (GST_RATE / 2))
  const sgst = Math.round(taxBase * (GST_RATE / 2))
  const grandTotal = taxBase + cgst + sgst
  return { subtotal, discountPct, discAmt, afterDisc, svcAmt, cgst, sgst, grandTotal, payMethod }
}

export function fmtCurrency(n) {
  return `₹${Number(n).toLocaleString('en-IN')}`
}

export function fmtTime(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

export function fmtDateTime(iso) {
  if (!iso) return '—'
  // If no timezone info (+/- or Z), append Z to treat as UTC
  let dstr = iso
  if (typeof iso === 'string' && !iso.includes('Z') && !iso.includes('+') && iso.includes('T')) {
    dstr = iso + 'Z'
  }
  return new Date(dstr).toLocaleString('en-IN')
}

export function orderId(id) {
  return `#ORD-${String(id).padStart(3, '0')}`
}

export function billNo(id) {
  return `BILL-${String(id).padStart(4, '0')}`
}

export function initials(name = '') {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

export const STATUS_LABELS = {
  pending: 'Pending',
  preparing: 'Preparing',
  ready: 'Ready',
  billed: 'Billed',
  paid: 'Paid',
  cancelled: 'Cancelled',
  free: 'Free',
  busy: 'Reserved',
  break: 'On Break',
}

export const STATUS_CLASSES = {
  pending: 'status-pending',
  preparing: 'status-preparing',
  ready: 'status-ready',
  billed: 'status-billed',
  paid: 'status-paid',
  cancelled: 'status-cancelled',
  free: 'b-em',
  busy: 'b-gold',
  break: 'b-gray',
}
