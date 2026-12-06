'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

const card = { background: 'white', borderRadius: '16px', padding: '16px', border: '1px solid #DCECE7' } as const
const input = { width: '100%', padding: '11px', borderRadius: 10, border: '1px solid #DCECE7', fontSize: 14, boxSizing: 'border-box' as const }

export default function Products() {
  const [products, setProducts] = useState<any[]>([])
  const [purchases, setPurchases] = useState<any[]>([])
  const [salesItems, setSalesItems] = useState<any[]>([])
  const [filterCat, setFilterCat] = useState('All')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', category: 'General', cost_price: '', price: '', stock: '', reorder_level: '5', supplier: '' })
  const [saving, setSaving] = useState(false)

  async function load() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return
  const { data: store } = await supabase.from('stores').select('id').eq('owner_id', user.id).single()
  if (!store) return
  const { data: p } = await supabase.from('products').select('*').eq('store_id', store.id).order('name')
  setProducts(p || [])

  // Purchases: try purchase_items first (line items), fall back to purchases table
  const { data: pi } = await supabase.from('purchase_items').select('*').eq('store_id', store.id).order('created_at', { ascending: false }).limit(200)
  if (pi && pi.length > 0) {
    setPurchases(pi)
  } else {
    const { data: pu } = await supabase.from('purchases').select('*').eq('store_id', store.id).order('created_at', { ascending: false }).limit(200)
    setPurchases(pu || [])
  }

  const { data: si } = await supabase.from('sale_items').select('*').eq('store_id', store.id).order('created_at', { ascending: false }).limit(500)
  setSalesItems(si || [])
}
  useEffect(() => { load() }, [])

  async function addProduct() {
  if (!form.name.trim() || !form.price) { alert('Name + Selling price required'); return }
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) return
  const { data: store } = await supabase.from('stores').select('id').eq('owner_id', authUser.id).single()
  if (!store) { alert('No store found. Create a store first.'); return }
  setSaving(true)
  const { error } = await supabase.from('products').insert({
    store_id: store.id,
    name: form.name.trim(),
    category: form.category.trim() || 'General',
    cost_price: Number(form.cost_price || 0),
    price: Number(form.price),
    stock: Number(form.stock || 0),
    reorder_level: Number(form.reorder_level || 5),
    supplier: form.supplier.trim() || null,
  })
  setSaving(false)
  if (error) { alert(error.message); return }
  setForm({ name: '', category: 'General', cost_price: '', price: '', stock: '', reorder_level: '5', supplier: '' })
  setShowForm(false)
  load()
}

  async function adjustStock(id: string, delta: number) {
    const p = products.find(x => x.id === id)
    if (!p) return
    const newStock = Math.max(0, Number(p.stock || 0) + delta)
    await supabase.from('products').update({ stock: newStock }).eq('id', id)
    load()
  }

  async function deleteProduct(id: string) {
    if (!confirm('Delete this product?')) return
    await supabase.from('products').delete().eq('id', id)
    load()
  }

  const categories = ['All', ...Array.from(new Set(products.map(p => p.category || 'General')))]
  const filtered = products.filter(p => (filterCat === 'All' || (p.category || 'General') === filterCat) && p.name.toLowerCase().includes(search.toLowerCase()))

  // Totals for spec: inventory value + low stock
  const stockValue = products.reduce((a, p) => a + Number(p.cost_price || 0) * Number(p.stock || 0), 0)
  const retailValue = products.reduce((a, p) => a + Number(p.price || 0) * Number(p.stock || 0), 0)
  const potentialProfit = retailValue - stockValue
  const lowStock = products.filter(p => Number(p.stock || 0) <= Number(p.reorder_level ?? 5))

  // Stock movements: Purchases = IN, Sales = OUT
// Handles both column names: quantity / qty, product_name / name / product_id
const getQty = (r: any) => Number(r.quantity ?? r.qty ?? 0)
const getName = (r: any) => r.product_name || r.name || r.product_id || 'Item'

const totalPurchased = purchases.reduce((a, pu) => a + getQty(pu), 0)
const totalSold = salesItems.reduce((a, si) => a + getQty(si), 0)
const totalOnHand = products.reduce((a, p) => a + Number(p.stock || 0), 0)

const movements = [
  ...purchases.map(pu => ({ type: 'IN', date: pu.created_at, name: getName(pu), qty: getQty(pu), note: pu.supplier || '' })),
  ...salesItems.map(si => ({ type: 'OUT', date: si.created_at, name: getName(si), qty: getQty(si), note: '' })),
].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10)

  return (
    <div style={{ color: '#243B38' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, margin: 0 }}>Stock</h1>
          <p style={{ color: '#64748b', margin: '4px 0 0', fontSize: 13 }}>{products.length} products • {lowStock.length} low stock</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} style={{ background: '#008080', color: 'white', border: 'none', borderRadius: 10, padding: '11px 16px', fontWeight: '800', fontSize: 14 }}>+ Add Product</button>
      </div>

      {/* LOW STOCK NOTIFICATION - spec requirement */}
      {lowStock.length > 0 && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 14, padding: '12px 14px', marginTop: 12 }}>
          <b style={{ color: '#dc2626', fontSize: 14 }}>⚠️ Low Stock: {lowStock.length} product{lowStock.length > 1 ? 's' : ''} need restocking</b>
          <div style={{ fontSize: 13, color: '#991b1b', marginTop: 4 }}>{lowStock.map(p => `${p.name} (${p.stock} left)`).join(' • ')}</div>
          <Link href="/orders" style={{ color: '#dc2626', fontWeight: '700', fontSize: 13 }}>View Order List →</Link>
        </div>
      )}

      {/* INVENTORY VALUE - spec requirement */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginTop: 12 }}>
        <div style={card}><small style={{ color: '#64748b', fontWeight: '700', fontSize: 11 }}>STOCK VALUE (COST)</small><h2 style={{ margin: '4px 0', fontSize: 18 }}>N${stockValue.toFixed(2)}</h2><small style={{ color: '#64748b' }}>What you paid</small></div>
        <div style={card}><small style={{ color: '#64748b', fontWeight: '700', fontSize: 11 }}>RETAIL VALUE</small><h2 style={{ margin: '4px 0', fontSize: 18 }}>N${retailValue.toFixed(2)}</h2><small style={{ color: '#64748b' }}>If you sell all</small></div>
        <div style={card}><small style={{ color: '#64748b', fontWeight: '700', fontSize: 11 }}>POTENTIAL PROFIT</small><h2 style={{ margin: '4px 0', fontSize: 18, color: '#008080' }}>N${potentialProfit.toFixed(2)}</h2><small style={{ color: '#64748b' }}>Retail - Cost</small></div>
      </div>

      {/* ADD PRODUCT FORM - category + buying + selling + quantity */}
      {showForm && (
        <div style={{ ...card, marginTop: 12 }}>
          <h3 style={{ margin: '0 0 10px' }}>Add Product</h3>
          <div style={{ display: 'grid', gap: 10 }}>
            <input style={input} placeholder="Product name - e.g. Bread" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <input style={input} placeholder="Category - e.g. Bakery" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
              <input style={input} placeholder="Supplier (optional)" value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <input style={input} type="number" placeholder="Buying price (Cost) N$" value={form.cost_price} onChange={e => setForm({ ...form, cost_price: e.target.value })} />
              <input style={input} type="number" placeholder="Selling price N$" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <input style={input} type="number" placeholder="Quantity available" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} />
              <input style={input} type="number" placeholder="Low stock alert at" value={form.reorder_level} onChange={e => setForm({ ...form, reorder_level: e.target.value })} />
            </div>
            <button onClick={addProduct} disabled={saving} style={{ background: '#008080', color: 'white', border: 'none', borderRadius: 10, padding: 13, fontWeight: '800' }}>{saving ? 'Saving...' : 'Save Product'}</button>
          </div>
        </div>
      )}

      {/* FILTERS */}
      <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
        <input style={{ ...input, flex: 1, minWidth: 140 }} placeholder="Search product..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap', overflowX: 'auto' }}>
        {categories.map(c => (
          <button key={c} onClick={() => setFilterCat(c)} style={{ padding: '7px 12px', borderRadius: 999, border: '1px solid #DCECE7', background: filterCat === c ? '#008080' : 'white', color: filterCat === c ? 'white' : '#243B38', fontWeight: '700', fontSize: 12, whiteSpace: 'nowrap' }}>{c}</button>
        ))}
      </div>

      {/* TABLE - your example + profitability */}
      <div style={{ ...card, marginTop: 12, padding: 0, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.7fr 0.6fr 0.7fr 0.8fr', padding: '10px 14px', background: '#F4EFE5', fontSize: 11, fontWeight: '800', color: '#64748b' }}>
          <span>PRODUCT</span><span>SELLING</span><span>QTY</span><span>BUYING</span><span>PROFIT / UNIT</span>
        </div>
        {filtered.length === 0 && <p style={{ padding: 14, color: '#94a3b8' }}>No products yet. Tap + Add Product.</p>}
        {filtered.map(p => {
          const profit = Number(p.price || 0) - Number(p.cost_price || 0)
          const margin = Number(p.price) > 0 ? (profit / Number(p.price)) * 100 : 0
          const isLow = Number(p.stock || 0) <= Number(p.reorder_level ?? 5)
          return (
            <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.7fr 0.6fr 0.7fr 0.8fr', padding: '12px 14px', borderTop: '1px solid #F4EFE5', alignItems: 'center' }}>
              <div style={{ minWidth: 0 }}>
                <b style={{ fontSize: 14, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</b>
                <span style={{ fontSize: 11, color: '#64748b' }}>{p.category || 'General'}{isLow ? ' • ⚠️ Low' : ''}</span>
                <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                  <button onClick={() => adjustStock(p.id, -1)} style={{ padding: '3px 8px', borderRadius: 6, border: '1px solid #DCECE7', background: 'white' }}>-</button>
                  <button onClick={() => adjustStock(p.id, 1)} style={{ padding: '3px 8px', borderRadius: 6, border: '1px solid #DCECE7', background: 'white' }}>+</button>
                  <button onClick={() => deleteProduct(p.id)} style={{ padding: '3px 8px', borderRadius: 6, border: 'none', background: 'none', color: '#dc2626', fontSize: 12 }}>Delete</button>
                </div>
              </div>
              <b style={{ fontSize: 14 }}>N${Number(p.price || 0).toFixed(0)}</b>
              <b style={{ fontSize: 14, color: isLow ? '#dc2626' : '#243B38' }}>{p.stock}</b>
              <span style={{ fontSize: 13, color: '#64748b' }}>N${Number(p.cost_price || 0).toFixed(0)}</span>
              <span style={{ fontSize: 13, fontWeight: '700', color: profit >= 0 ? '#008080' : '#dc2626' }}>N${profit.toFixed(0)} • {margin.toFixed(0)}%</span>
            </div>
          )
        })}
      </div>

      {/* STOCK IN / OUT - spec requirement */}
      {/* STOCK IN / OUT - spec requirement */}
<div style={{ ...card, marginTop: 12 }}>
  <h3 style={{ margin: '0 0 8px' }}>Stock Movements - In & Out</h3>
  <p style={{ color: '#64748b', fontSize: 13, margin: '0 0 10px' }}>IN = Purchases • OUT = Sales</p>

  {/* TOTALS - Purchased / Sold / On Hand */}
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 12 }}>
    <div style={{ background: '#F0FDF9', borderRadius: 12, padding: '12px', textAlign: 'center' }}>
      <small style={{ color: '#64748b', fontWeight: '700', fontSize: 11 }}>STOCK PURCHASED</small>
      <h2 style={{ margin: '4px 0 0', fontSize: 20, color: '#008080' }}>+{totalPurchased}</h2>
      <small style={{ color: '#64748b', fontSize: 11 }}>units in</small>
    </div>
    <div style={{ background: '#FEF2F2', borderRadius: 12, padding: '12px', textAlign: 'center' }}>
      <small style={{ color: '#64748b', fontWeight: '700', fontSize: 11 }}>STOCK SOLD</small>
      <h2 style={{ margin: '4px 0 0', fontSize: 20, color: '#dc2626' }}>-{totalSold}</h2>
      <small style={{ color: '#64748b', fontSize: 11 }}>units out</small>
    </div>
    <div style={{ background: '#F4EFE5', borderRadius: 12, padding: '12px', textAlign: 'center' }}>
      <small style={{ color: '#64748b', fontWeight: '700', fontSize: 11 }}>STOCK ON HAND</small>
      <h2 style={{ margin: '4px 0 0', fontSize: 20 }}>{totalOnHand}</h2>
      <small style={{ color: '#64748b', fontSize: 11 }}>current stock</small>
    </div>
  </div>

  {movements.length === 0 && <p style={{ color: '#94a3b8', fontSize: 14 }}>No movements yet.</p>}
  {movements.map((m, i) => (
    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #F4EFE5', fontSize: 13 }}>
      <span><b style={{ color: m.type === 'IN' ? '#008080' : '#dc2626' }}>{m.type}</b> {m.name} <span style={{ color: '#94a3b8' }}>{new Date(m.date).toLocaleDateString()}</span></span>
      <b>{m.type === 'IN' ? '+' : '-'}{m.qty}</b>
    </div>
  ))}
  <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
    <Link href="/purchases" style={{ flex: 1, background: '#243B38', color: 'white', textAlign: 'center', padding: '11px', borderRadius: 10, textDecoration: 'none', fontWeight: '700', fontSize: 13 }}>+ Record Stock In</Link>
    <Link href="/pos" style={{ flex: 1, background: 'white', border: '1px solid #DCECE7', color: '#243B38', textAlign: 'center', padding: '11px', borderRadius: 10, textDecoration: 'none', fontWeight: '700', fontSize: 13 }}>Record Stock Out → POS</Link>
  </div>
</div>
    </div>
  )
}