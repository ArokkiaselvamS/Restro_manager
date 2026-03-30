// App-wide constants for RestroManager

export const APP_NAME = 'RestroManager'
export const APP_VERSION = '1.0.0'
export const APP_TAGLINE = 'Hotel Management System'

// API
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
export const POLL_INTERVAL_MS = 5000  // 5 seconds default polling

// Tax & charges (must match backend)
export const GST_RATE = 0.05            // 5% total (2.5% CGST + 2.5% SGST)
export const SERVICE_CHARGE_RATE = 0.10 // 10%

// Discount options (%)
export const DISCOUNT_OPTIONS = [0, 5, 10, 15, 20, 25]

// Payment methods
export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash',  icon: '💵' },
  { value: 'card', label: 'Card',  icon: '💳' },
  { value: 'upi',  label: 'UPI',   icon: '📱' },
]

// Order statuses in flow order
export const ORDER_STATUS_FLOW = ['pending', 'preparing', 'ready', 'billed', 'paid']

export const ORDER_STATUS_INFO = {
  pending:   { label: 'Pending',   color: 'var(--t2)',       bg: 'rgba(124,141,181,0.1)',   desc: 'Sent to kitchen, waiting for chef' },
  preparing: { label: 'Preparing', color: 'var(--gold)',     bg: 'var(--goldbg)',            desc: 'Chef is preparing your order' },
  ready:     { label: 'Ready',     color: 'var(--sapphire)', bg: 'var(--sapbg)',             desc: 'Food ready, cashier generating bill' },
  billed:    { label: 'Billed',    color: 'var(--violet)',   bg: 'var(--vltbg)',             desc: 'Bill sent to waiter' },
  paid:      { label: 'Paid',      color: 'var(--emerald)',  bg: 'var(--emrbg)',             desc: 'Payment collected, order complete' },
  cancelled: { label: 'Cancelled', color: 'var(--ruby)',     bg: 'var(--rubybg)',            desc: 'Order cancelled' },
}

// Roles
export const ROLES = {
  admin:   { label: 'Admin',   icon: '👑', color: 'var(--gold)',     bg: 'var(--goldbg)',  border: 'var(--goldbdr)' },
  waiter:  { label: 'Waiter',  icon: '🍽️', color: 'var(--sapphire)', bg: 'var(--sapbg)',  border: 'var(--sapddr)' },
  chef:    { label: 'Chef',    icon: '👨‍🍳', color: 'var(--emerald)', bg: 'var(--emrbg)',   border: 'var(--emrddr)' },
}

// Restaurant info (shown on receipts)
export const RESTAURANT = {
  name: 'RestroManager',
  tagline: 'Fine Dining & Hospitality',
  address: '123 Food Street, Nungambakkam\nChennai, Tamil Nadu — 600034',
  gstin: '33ABCDE1234F1Z5',
  phone: '+91-99999-00000',
  email: 'feedback@restromanager.in',
  website: 'www.restromanager.in',
}

// Table config
export const TOTAL_TABLES = 20

// Demo credentials (for login page hint)
export const DEMO_CREDS = {
  admin:   { username: 'admin',   password: 'admin123' },
  waiter:  { username: 'waiter1', password: 'w123' },
  chef:    { username: 'chef1',   password: 'c123' },
}
