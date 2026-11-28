'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

const inputStyle = { padding: '12px', color: '#243B38', background: 'white', border: '1px solid #DCECE7', borderRadius: '12px', width: '100%', boxSizing: 'border-box' as any, fontSize: 14 }
const card = { background: 'white', borderRadius: '16px', padding: '16px', border: '1px solid #DCECE7' }

export default function Purchases() {
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [purchases, setPurchases] = useState<any[]>([])
  const [allProducts, setAllProducts] = useState<any[]>([])
  const [supplierName, setSupplierName] = useState('')
  const [newSupplier, setNewSupplier] = useState('')
  const [newSupplierPhone, setNewSupplierPhone] = useState('')
  const [cart, setCart] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<any>(null)
  const [items, setItems] = useState<any[]>([])

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data: myStore } = await supabase.from('stores').select('id').eq('owner_id', user.id).single()
    if (!myStore) { setPurchases([]); setSuppliers([]); setAllProducts([]); return }
    const { data: purchasesData } = await supabase.from('purchases').select('*').eq('store_id', myStore.id).order('created_at', { ascending: false })
    setPurchases(purchasesData || [])
    const { data: suppliersData } = await supabase.from('suppliers').select('*').eq('store_id', myStore.id).order('created_at', { ascending: false })
    setSuppliers(suppliersData || [])
    const { data: productsData } = await supabase.from('products').select('*').eq('store_id', myStore.id).order('name')
    setAllProducts(productsData || [])
  }
  useEffect(() => { load() }, [])

  async function addSupplier() {
    if (!newSupplier) return alert('Enter supplier name')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return alert('Not logged in')
    const { data: myStore } = await supabase.from('stores').select('id').eq('owner_id', user.id).single()
    if (!myStore) return alert('No store found')
    const { error } = await supabase.from('suppliers').insert([{ store_id: myStore.id, name: newSupplier, phone: newSupplierPhone || null }])
    if (error) return alert('Save failed: ' + error.message)
    setNewSupplier(''); setNewSupplierPhone(''); load()
  }

  function addToCart(p: any) {
    const cost = Number(p.cost_price ?? p.cost ?? 0)
    const ex = cart.find(c => c.id === p.id)
    if (ex) setCart(cart.map(c => c.id === p.id ? { ...c, qty: c.qty + 1 } : c))
    else setCart([...cart, { id: p.id, name: p.name, cost, qty: 1 }])
  }

  const total = cart.reduce((s, c) => s + c.cost * c.qty, 0)

  async function receivePurchase() {
    if (cart.length === 0) return alert('Add at least 1 product')
    if (!supplierName) return alert('Pick a supplier')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return alert('Not logged in')
    const { data: myStore } = await supabase.from('stores').select('id').eq('owner_id', user.id).single()
    if (!myStore) return alert('No store found')
    const purchaseNumber = 'PO-' + Date.now().toString().slice(-6)
    const { data: pur, error } = await supabase.from('purchases').insert({
      store_id: myStore.id, purchase_number: purchaseNumber, supplier_name: supplierName, total, status: 'received'
    }).select().single()
    if (error || !pur) return alert('Failed: ' + error?.message)
    for (const item of cart) {
      await supabase.from('purchase_items').insert({ purchase_id: pur.id, product_id: item.id, product_name: item.name, qty: item.qty, cost: item.cost, total: item.cost * item.qty })
      const prod = allProducts.find(p => p.id === item.id)
      const newStock = Number(prod?.stock || 0) + Number(item.qty)
      await supabase.from('products').update({ stock: newStock, cost: item.cost, cost_price: item.cost }).eq('id', item.id)
      await supabase.from('stock_movements').insert({ product_id: item.id, change: Number(item.qty), reason: 'Purchase', note: purchaseNumber })
    }
    alert(`Received! Stock added for ${cart.length} products`)
    setCart([]); setSupplierName(''); load()
  }

  async function viewPurchase(p: any) {
    setSelected(p)
    const { data } = await supabase.from('purchase_items').select('*').eq('purchase_id', p.id)
    setItems(data || [])
  }

  const filteredProducts = allProducts.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || (p.barcode || '').includes(search))
  const totalSpent = purchases.reduce((a, p) => a + Number(p.total || 0), 0)

  return (
    <div style={{ color: '#243B38' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 22, margin: 0 }}>Purchases</h1>
          <p style={{ color: '#64748b', margin: '4px 0 0', fontSize: 13 }}>Buy stock - stock goes UP automatically. Total spent: <b style={{ color: '#243B38' }}>N${totalSpent.toFixed(2)}</b></p>
        </div>
        <span style={{ padding: '6px 12px', borderRadius: 999, background: '#DCECE7', color: '#008080', fontWeight: '700', fontSize: 13 }}>{purchases.length} purchases</span>
      </div>

      <div className="purchases-grid" style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 14, alignItems: 'start', marginTop: 14 }}>
        <div>
          <div style={card}>
            <h3 style={{ marginTop: 0, fontSize: 16 }}>New Purchase</h3>
            <label style={{ fontSize: 13, fontWeight: '700', color: '#64748b' }}>Supplier</label>
            <input list="sup-list" value={supplierName} onChange={e => setSupplierName(e.target.value)} placeholder="Select or type supplier..." style={{ ...inputStyle, marginTop: 6 }} />
            <datalist id="sup-list">{suppliers.map(s => <option key={s.id} value={s.name} />)}</datalist>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, marginTop: 10 }}>
              <input placeholder="New supplier name" value={newSupplier} onChange={e => setNewSupplier(e.target.value)} style={inputStyle} />
              <input placeholder="Phone" value={newSupplierPhone} onChange={e => setNewSupplierPhone(e.target.value)} style={inputStyle} />
              <button onClick={addSupplier} style={{ padding: '12px 14px', background: '#243B38', color: 'white', border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: '700', whiteSpace: 'nowrap' }}>+ Add</button>
            </div>
            <input placeholder="🔍 Search product to buy..." value={search} onChange={e => setSearch(e.target.value)} style={{ ...inputStyle, marginTop: 12 }} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 8, marginTop: 10, maxHeight: 300, overflowY: 'auto' }}>
              {filteredProducts.map(p => (
                <button key={p.id} onClick={() => addToCart(p)} style={{ background: '#F4EFE5', border: '1px solid #DCECE7', borderRadius: 12, padding: 10, cursor: 'pointer', textAlign: 'left' }}>
                  <b style={{ fontSize: 14 }}>{p.name}</b><br /><small style={{ color: '#64748b' }}>Stock: {p.stock} • Cost: N${Number(p.cost_price ?? p.cost ?? 0).toFixed(2)}</small>
                  <div style={{ color: '#008080', fontWeight: '800', fontSize: 12, marginTop: 4 }}>+ Add</div>
                </button>
              ))}
            </div>
            {search === '' && filteredProducts.length === 0 && <p style={{ color: '#94a3b8', fontSize: 14 }}>No products yet. Create a product first.</p>}
          </div>

          <div style={{ ...card, marginTop: 14 }}>
            <h3 style={{ marginTop: 0, fontSize: 16 }}>Purchase History</h3>
            {purchases.map(p => (
              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #F4EFE5' }}>
                <div><b style={{ fontSize: 14 }}>{p.purchase_number}</b> - {p.supplier_name}<br /><small style={{ color: '#64748b' }}>{new Date(p.created_at).toLocaleString()}</small></div>
                <div style={{ textAlign: 'right' }}><b>N${Number(p.total).toFixed(2)}</b><br /><button onClick={() => viewPurchase(p)} style={{ border: 'none', background: 'none', color: '#008080', fontWeight: '700', cursor: 'pointer' }}>View →</button></div>
              </div>
            ))}
            {purchases.length === 0 && <p style={{ color: '#94a3b8', fontSize: 14 }}>No purchases yet.</p>}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={card}>
            <h3 style={{ marginTop: 0, fontSize: 16 }}>Receiving Cart ({cart.length})</h3>
            {cart.map(item => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid #F4EFE5' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ fontSize: 14, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.name}</b>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, color: '#64748b' }}>Cost: N$
                    <input type="number" value={item.cost} onChange={e => setCart(cart.map(c => c.id === item.id ? { ...c, cost: Number(e.target.value) } : c))} style={{ width: 70, padding: 6, borderRadius: 8, border: '1px solid #DCECE7' }} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                  <button onClick={() => setCart(cart.map(c => c.id === item.id ? { ...c, qty: Math.max(1, c.qty - 1) } : c))} style={{ width: 28, height: 28, borderRadius: 999, border: '1px solid #DCECE7', background: 'white', cursor: 'pointer', fontWeight: '800' }}>-</button><b>{item.qty}</b>
                  <button onClick={() => setCart(cart.map(c => c.id === item.id ? { ...c, qty: c.qty + 1 } : c))} style={{ width: 28, height: 28, borderRadius: 999, border: '1px solid #DCECE7', background: 'white', cursor: 'pointer', fontWeight: '800' }}>+</button>
                  <button onClick={() => setCart(cart.filter(c => c.id !== item.id))} style={{ border: 'none', background: 'none', color: '#dc2626', cursor: 'pointer', fontWeight: '700' }}>✕</button>
                </div>
                <b style={{ fontSize: 14 }}>N${(item.cost * item.qty).toFixed(2)}</b>
              </div>
            ))}
            {cart.length === 0 && <p style={{ color: '#94a3b8', fontSize: 14 }}>Tap a product to add it to this purchase.</p>}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', borderRadius: 12, background: '#E8A84B', marginTop: 12, fontSize: 16 }}><span>Total Cost</span><b>N${total.toFixed(2)}</b></div>
            <button onClick={receivePurchase} style={{ width: '100%', marginTop: 12, padding: 14, background: '#008080', color: 'white', border: 'none', borderRadius: 12, fontSize: 16, fontWeight: '800', cursor: 'pointer' }}>Receive Stock</button>
            <p style={{ fontSize: 12, color: '#64748b', textAlign: 'center' }}>This will increase stock + record cost.</p>
          </div>

          {selected && (
            <div style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h3 style={{ margin: 0 }}>{selected.purchase_number}</h3><button onClick={() => setSelected(null)} style={{ border: 'none', background: 'none', cursor: 'pointer', fontWeight: '700' }}>✕ Close</button></div>
              <p style={{ fontSize: 14, color: '#64748b' }}>Supplier: {selected.supplier_name}<br />Date: {new Date(selected.created_at).toLocaleString()}</p>
              {items.map(i => <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 14 }}><span>{i.product_name} x {i.qty} @ N${Number(i.cost).toFixed(2)}</span><b>N${Number(i.total).toFixed(2)}</b></div>)}
              <hr style={{ border: 'none', borderTop: '1px solid #F4EFE5' }} /><div style={{ display: 'flex', justifyContent: 'space-between' }}><b>Total</b><b>N${Number(selected.total).toFixed(2)}</b></div>
            </div>
          )}
        </div>
      </div>
      <style>{`@media (max-width: 900px) { .purchases-grid { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  )
}