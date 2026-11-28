'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

const inputStyle = { padding: '12px', color: '#243B38', background: 'white', border: '1px solid #DCECE7', borderRadius: '12px', width: '100%', boxSizing: 'border-box' as const, fontSize: 14 }
const card = { background: 'white', borderRadius: '16px', padding: '16px', border: '1px solid #DCECE7' }

export default function Products() {
  const [products, setProducts] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [barcode, setBarcode] = useState('')
  const [price, setPrice] = useState('')
  const [cost, setCost] = useState('')
  const [stock, setStock] = useState('')
  const [lowStock, setLowStock] = useState('5')
  const [showForm, setShowForm] = useState(false)

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data: myStore } = await supabase.from('stores').select('id').eq('owner_id', user.id).single()
    if (!myStore) { setProducts([]); return }
    const storeId = myStore.id
    const { data, error } = await supabase.from('products').select('*').eq('store_id', storeId).order('created_at', { ascending: false })
    if (error) alert('Load error: ' + error.message)
    setProducts(data || [])
  }
  useEffect(() => { load() }, [])

  const categories = ['All', ...Array.from(new Set(products.map(p => p.category || 'General')))]
  const filtered = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || (p.barcode || '').includes(search)
    const matchesCat = categoryFilter === 'All' || (p.category || 'General') === categoryFilter
    return matchesSearch && matchesCat
  })

  const lowCount = products.filter(p => Number(p.stock) <= Number(p.low_stock_level || p.reorder_level || 5) && Number(p.stock) > 0).length
  const outCount = products.filter(p => Number(p.stock) <= 0).length

  async function addProduct(e: any) {
    e.preventDefault()
    if (!name) return alert('Please enter a name')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return alert('Not logged in')
    const { data: myStore } = await supabase.from('stores').select('id').eq('owner_id', user.id).single()
    if (!myStore) return alert('No store found')
    const { error } = await supabase.from('products').insert({
      store_id: myStore.id,
      name, category: category || 'General', barcode: barcode || null,
      price: Number(price) || 0, cost: Number(cost) || 0, cost_price: Number(cost) || 0,
      stock: Number(stock) || 0, low_stock_level: Number(lowStock) || 5, reorder_level: Number(lowStock) || 5
    })
    if (error) return alert('Save failed: ' + error.message)
    setName(''); setCategory(''); setBarcode(''); setPrice(''); setCost(''); setStock(''); setLowStock('5'); setShowForm(false)
    load()
  }

  async function adjustStock(p: any, change: number) {
    const reason = prompt(`Adjust stock for ${p.name}\nEnter reason (e.g. Damaged, Counted):`, 'Counted')
    if (reason === null) return
    const newStock = Number(p.stock) + change
    if (newStock < 0) return alert('Stock cannot go below 0')
    await supabase.from('products').update({ stock: newStock }).eq('id', p.id)
    await supabase.from('stock_movements').insert({ product_id: p.id, change, reason, note: 'Manual adjustment' })
    load()
  }

  async function deleteProduct(id: string) {
    if (!confirm('Delete this product?')) return
    await supabase.from('products').delete().eq('id', id)
    load()
  }

  const status = (p: any) => {
    if (Number(p.stock) <= 0) return { label: 'Out', bg: '#fef2f2', color: '#dc2626' }
    if (Number(p.stock) <= Number(p.low_stock_level || p.reorder_level || 5)) return { label: 'Low', bg: '#FEF3C7', color: '#92400E' }
    return { label: 'In Stock', bg: '#DCECE7', color: '#008080' }
  }

  return (
    <div style={{ color: '#243B38' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 22, margin: 0 }}>Products / Stock</h1>
          <p style={{ color: '#64748b', margin: '4px 0 0', fontSize: 13 }}>{products.length} products • {lowCount} low • {outCount} out</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} style={{ padding: '11px 18px', borderRadius: 999, background: '#008080', color: 'white', fontWeight: '800', border: 'none', cursor: 'pointer', fontSize: 14 }}>{showForm ? 'Close' : '+ Add Product'}</button>
      </div>

      {showForm && (
        <form onSubmit={addProduct} style={{ ...card, marginTop: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <input placeholder="Product name *" value={name} onChange={e => setName(e.target.value)} required style={inputStyle} />
            <input placeholder="Category" value={category} onChange={e => setCategory(e.target.value)} style={inputStyle} />
            <input placeholder="Barcode / SKU" value={barcode} onChange={e => setBarcode(e.target.value)} style={inputStyle} />
            <input placeholder="Sell Price N$" type="number" step="0.01" value={price} onChange={e => setPrice(e.target.value)} style={inputStyle} />
            <input placeholder="Cost Price N$" type="number" step="0.01" value={cost} onChange={e => setCost(e.target.value)} style={inputStyle} />
            <input placeholder="Stock Qty" type="number" value={stock} onChange={e => setStock(e.target.value)} style={inputStyle} />
            <input placeholder="Low stock at" type="number" value={lowStock} onChange={e => setLowStock(e.target.value)} style={inputStyle} />
          </div>
          <button style={{ width: '100%', padding: '14px', background: '#008080', color: 'white', border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: '800', marginTop: 12 }}>Save Product</button>
        </form>
      )}

      <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
        <input placeholder="🔍 Search name or barcode..." value={search} onChange={e => setSearch(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} style={{ ...inputStyle, width: 130 }}>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Desktop table */}
      <div className="products-table" style={{ marginTop: 14 }}>
        <table style={{ width: '100%', background: 'white', borderRadius: '16px', borderCollapse: 'collapse', overflow: 'hidden' }}>
          <thead><tr style={{ textAlign: 'left', borderBottom: '2px solid #F4EFE5', fontSize: 13, color: '#64748b' }}>
            <th style={{ padding: '12px' }}>Product</th><th style={{ padding: '12px' }}>Price</th><th style={{ padding: '12px' }}>Cost</th><th style={{ padding: '12px' }}>Stock</th><th style={{ padding: '12px' }}>Status</th><th style={{ padding: '12px' }}>Profit / unit</th><th style={{ padding: '12px' }}>Actions</th>
          </tr></thead>
          <tbody>
            {filtered.map(p => { const s = status(p); const c = Number(p.cost_price ?? p.cost ?? 0); return (
              <tr key={p.id} style={{ borderBottom: '1px solid #F4EFE5', fontSize: 14 }}>
                <td style={{ padding: '12px' }}><b>{p.name}</b><br /><small style={{ color: '#64748b' }}>{p.category || 'General'}{p.barcode ? ` • ${p.barcode}` : ''}</small></td>
                <td style={{ padding: '12px' }}>N${Number(p.price || 0).toFixed(2)}</td>
                <td style={{ padding: '12px' }}>N${c.toFixed(2)}</td>
                <td style={{ padding: '12px' }}><b>{p.stock}</b></td>
                <td style={{ padding: '12px' }}><span style={{ padding: '4px 10px', borderRadius: 999, background: s.bg, color: s.color, fontWeight: '700', fontSize: 12 }}>{s.label}</span></td>
                <td style={{ padding: '12px', color: '#008080', fontWeight: '700' }}>N${(Number(p.price || 0) - c).toFixed(2)}</td>
                <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>
                  <button onClick={() => adjustStock(p, 1)} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #DCECE7', background: 'white', cursor: 'pointer', fontWeight: '700' }}>+1</button>{' '}
                  <button onClick={() => adjustStock(p, -1)} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #DCECE7', background: 'white', cursor: 'pointer', fontWeight: '700' }}>-1</button>{' '}
                  <button onClick={() => deleteProduct(p.id)} style={{ padding: '6px 10px', borderRadius: 8, border: 'none', background: 'none', color: '#dc2626', cursor: 'pointer', fontWeight: '700' }}>Delete</button>
                </td>
              </tr>
            )})}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="products-cards" style={{ display: 'none', marginTop: 14, gap: 10, flexDirection: 'column' }}>
        {filtered.map(p => { const s = status(p); const c = Number(p.cost_price ?? p.cost ?? 0); return (
          <div key={p.id} style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{p.name}</b><span style={{ padding: '4px 10px', borderRadius: 999, background: s.bg, color: s.color, fontWeight: '700', fontSize: 12, whiteSpace: 'nowrap' }}>{s.label}</span></div>
            <div style={{ color: '#64748b', fontSize: 13, marginTop: 2 }}>{p.category || 'General'}{p.barcode ? ` • ${p.barcode}` : ''}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 14 }}><span>Price <b>N${Number(p.price || 0).toFixed(2)}</b></span><span>Stock <b>{p.stock}</b></span><span>Profit <b style={{ color: '#008080' }}>N${(Number(p.price || 0) - c).toFixed(2)}</b></span></div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button onClick={() => adjustStock(p, 1)} style={{ flex: 1, padding: '10px', borderRadius: 999, border: '1px solid #DCECE7', background: 'white', cursor: 'pointer', fontWeight: '700' }}>+1 Stock</button>
              <button onClick={() => adjustStock(p, -1)} style={{ flex: 1, padding: '10px', borderRadius: 999, border: '1px solid #DCECE7', background: 'white', cursor: 'pointer', fontWeight: '700' }}>-1 Stock</button>
              <button onClick={() => deleteProduct(p.id)} style={{ padding: '10px 14px', borderRadius: 999, border: 'none', background: 'none', color: '#dc2626', cursor: 'pointer', fontWeight: '700' }}>Delete</button>
            </div>
          </div>
        )})}
      </div>

      {filtered.length === 0 && <p style={{ color: '#64748b' }}>No products yet. Tap + Add Product.</p>}
      <style>{`@media (max-width: 700px) { .products-table { display: none !important; } .products-cards { display: flex !important; } }`}</style>
    </div>
  )
}