import { useState, useEffect } from 'react'
import { tablesAPI } from '../../utils/api'
import { EmptyState, Modal } from '../../components/shared'

const SIZE_EXP = {
  small:  { label: 'Small',  cap: 2, icon: '☕', desc: '2 Persons' },
  medium: { label: 'Medium', cap: 4, icon: '🍽️', desc: '4 Persons' },
  queen:  { label: 'Queen',  cap: 6, icon: '👑', desc: '6 Persons' },
  king:   { label: 'King',   cap: 8, icon: '🏰', desc: '8 Persons' },
}

export default function TableManagement({ toast, onUpdate }) {
  const [tables, setTables] = useState([])
  const [loading, setLoading] = useState(false)
  const [show, setShow] = useState(false)
  const [form, setForm] = useState({ number: '', capacity: 2, size: 'small' })

  const load = async () => {
    setLoading(true)
    try {
      const res = await tablesAPI.list()
      setTables(res.data)
    } catch (e) {
      toast('Failed to load tables', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const save = async () => {
    if (!form.number) { toast('Please enter a table number', 'warn'); return }
    try {
      await tablesAPI.create({ ...form, number: +form.number, capacity: +form.capacity })
      toast(`Table ${form.number} added successfully`, 'success', '✓')
      setShow(false)
      setForm({ number: '', capacity: 2, size: 'small' })
      load()
      if (onUpdate) onUpdate()
    } catch (e) {
      toast(e.response?.data?.detail || 'Failed to add table', 'error')
    }
  }

  const del = async (id, num) => {
    if (!confirm(`Are you sure you want to remove Table ${num}?`)) return
    try {
      await tablesAPI.delete(id)
      toast(`Table ${num} removed`, 'info')
      load()
      if (onUpdate) onUpdate()
    } catch (e) {
      toast('Failed to remove table', 'error')
    }
  }

  const handleSizeChange = (s) => {
    setForm({ ...form, size: s, capacity: SIZE_EXP[s].cap })
  }

  return (
    <div className="content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--t1)', fontFamily: 'Playfair Display, serif' }}>
          Table Management <span style={{ fontSize: 12, color: 'var(--t3)', fontWeight: 400 }}>({tables.length} tables)</span>
        </div>
        <button className="btn btn-gold" onClick={() => setShow(true)}>+ Add Table</button>
      </div>

      <div className="card">
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Table No.</th>
                <th>Format/Size</th>
                <th>Capacity</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && tables.length === 0 ? <tr><td colSpan={5} style={{ textAlign:'center', padding:40 }}>Loading...</td></tr> :
                tables.length === 0 ? <tr><td colSpan={5}><EmptyState icon="🪑" text="No tables configured" /></td></tr> :
                tables.map(t => (
                  <tr key={t.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap:10 }}>
                        <div style={{ width:32, height:32, borderRadius:8, background:'var(--s2)', border:'1px solid var(--br)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:'var(--gold)', fontSize:14 }}>{t.number}</div>
                        <span style={{ fontWeight: 600, color: 'var(--t1)' }}>Table {t.number}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                        <span>{SIZE_EXP[t.size]?.icon}</span>
                        <span style={{ textTransform:'capitalize' }}>{t.size}</span>
                      </div>
                    </td>
                    <td><span className="badge b-gray">{t.capacity} Pax</span></td>
                    <td><span className={`badge ${t.is_active ? 'b-em' : 'b-ruby'}`}>{t.is_active ? 'Active' : 'Inactive'}</span></td>
                    <td>
                      <button className="btn btn-sm btn-ruby" onClick={() => del(t.id, t.number)}>Remove</button>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
      </div>

      {show && (
        <Modal title="Add New Table" onClose={() => setShow(false)}>
          <div className="form-group">
            <label className="form-label">Table Number *</label>
            <input 
              className="inp" 
              type="number" 
              value={form.number} 
              onChange={e => setForm({ ...form, number: e.target.value })} 
              placeholder="e.g. 21" 
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">Select Size & Category</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 4 }}>
              {Object.entries(SIZE_EXP).map(([k, v]) => (
                <div 
                  key={k} 
                  onClick={() => handleSizeChange(k)}
                  style={{ 
                    padding: '12px', 
                    borderRadius: 'var(--r2)', 
                    border: `1px solid ${form.size === k ? 'var(--gold)' : 'var(--br)'}`, 
                    background: form.size === k ? 'var(--goldbg)' : 'var(--s2)',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10
                  }}
                >
                  <div style={{ fontSize: 20 }}>{v.icon}</div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: form.size === k ? 'var(--gold)' : 'var(--t1)' }}>{v.label}</div>
                    <div style={{ fontSize: 10, color: 'var(--t3)' }}>{v.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Custom Capacity (Pax)</label>
            <input 
              className="inp" 
              type="number" 
              value={form.capacity} 
              onChange={e => setForm({ ...form, capacity: e.target.value })} 
            />
          </div>

          <div className="modal-footer">
            <button className="btn btn-gold btn-full" onClick={save}>Create Table</button>
            <button className="btn btn-ghost btn-full" onClick={() => setShow(false)}>Cancel</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
