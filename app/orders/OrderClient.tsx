'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

const card = { background: 'white', borderRadius: '14px', padding: '18px', border: '1px solid #e2e8f0' }

export default function OrderClient() {
  const [products, setProducts] = useState<any[]>([])
  const [toOrder, setToOrder] = useState<Record<string, number>>({})
  const [copied, setCopied] = useState(false)
  const [store, setStore] = useState<any>(null)
  const [selectedSupplier, setSelectedSupplier] = useState('All')
  const [showPO, setShowPO] = useState(false)
  const [expectedDate, setExpectedDate] = useState('')
  const [poNotes, setPoNotes] = useState('')
  const [poNumber, setPoNumber] = useState('')

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: s } = await supabase.from('stores').select('*').eq('owner_id', user.id).single()
      setStore(s)
    }
    const { data } = await supabase.from('products').select('*').order('stock', { ascending: true })
    setProducts(data || [])
  }
  useEffect(() => { load() }, [])

  const low = products.filter(p => Number(p.stock || 0) <= Number(p.reorder_level ?? 5))
  const suppliers = ['All', ...Array.from(new Set(products.map(p => p.supplier || 'Unknown Supplier')))]
  const poItems = low.filter(p => selectedSupplier === 'All' || (p.supplier || 'Unknown Supplier') === selectedSupplier)
    .map(p => ({ ...p, orderQty: toOrder[p.id] ?? Math.max(10 - Number(p.stock || 0), 1) }))
  const poTotal = poItems.reduce((a, p) => a + Number(p.cost_price || p.price || 0) * p.orderQty, 0)

  function setQty(id: string, qty: number) { setToOrder(prev => ({ ...prev, [id]: qty })) }

  function getPoNumber() {
    if (poNumber) return poNumber
    const n = `PO-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`
    setPoNumber(n)
    return n
  }

  function openPO() {
    if (poItems.length === 0) return alert('No items to order')
    getPoNumber()
    setShowPO(true)
  }

  // FIXED: Full PO text - same as the printed PO, with shop header
  function orderText() {
    const num = getPoNumber()
    const lines = poItems.map(p => `- ${p.name} x ${p.orderQty} @ N$${Number(p.cost_price || 0).toFixed(2)} = N$${(Number(p.cost_price || 0) * p.orderQty).toFixed(2)}`)
    return `*PURCHASE ORDER - ${num}*\n` +
      `From: ${store?.name || 'My Shop'}\n` +
      `${store?.address || ''}\n` +
      `Tel: ${store?.phone || ''}${store?.email ? ` • ${store?.email}` : ''}\n` +
      `${store?.vat_number ? `VAT: ${store?.vat_number}\n` : ''}` +
      `\nTo: ${selectedSupplier}\n` +
      `Date: ${new Date().toLocaleDateString()}\n` +
      `Expected: ${expectedDate || 'ASAP'}\n` +
      `${poNotes ? `Notes: ${poNotes}\n` : ''}` +
      `\n${lines.join('\n')}\n` +
      `\n*TOTAL: N$${poTotal.toFixed(2)}*\n` +
      `Please confirm. Thank you!`
  }

  function copyList() { navigator.clipboard.writeText(orderText()); setCopied(true); setTimeout(() => setCopied(false), 2000) }
  function whatsappList() { window.open(`https://wa.me/?text=${encodeURIComponent(orderText())}`, '_blank') }

  async function markReceived() {
    if (!confirm('Mark this PO as received? Stock will be added.')) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data: myStore } = await supabase.from('stores').select('id').eq('owner_id', user.id).single()
    if (!myStore) return
    for (const p of poItems) {
      await supabase.from('products').update({ stock: Number(p.stock || 0) + p.orderQty }).eq('id', p.id)
      await supabase.from('purchases').insert({ store_id: myStore.id, product_id: p.id, product_name: p.name, supplier: p.supplier || '', quantity: p.orderQty, cost_price: Number(p.cost_price || 0), total: Number(p.cost_price || 0) * p.orderQty, status: 'received' })
    }
    alert('Stock updated! PO received.')
    setShowPO(false); load()
  }

  return (
    <div>
      <h1 style={{ fontSize: 28, margin: 0 }}>Order List - Low Stock</h1>
      <p style={{ color: '#64748b' }}>Everything at or below its reorder level. Set how many to order, then generate a PO.</p>

      {/* PO PREVIEW - what supplier will see */}
      <div style={{ ...card, marginTop: 16, background: '#F4EFE5' }}>
        <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>PO PREVIEW - What your supplier will see</h3>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, fontSize: 13, fontFamily: 'monospace' }}>
          <div>
            <b style={{ fontFamily: 'sans-serif' }}>FROM:</b><br />
            {store?.name || 'My Shop'}<br />
            {store?.address || 'No address saved - add it in Business'}<br />
            Tel: {store?.phone || 'No phone saved'}{store?.email ? ` • ${store?.email}` : ''}<br />
            {store?.vat_number ? `VAT: ${store.vat_number}` : 'No VAT saved'}
          </div>
          <div style={{ textAlign: 'right' }}>
            <b style={{ fontFamily: 'sans-serif' }}>TO:</b><br />
            {selectedSupplier}<br />
            Date: {new Date().toLocaleDateString()}<br />
            Items: {poItems.length} • Total: N${poTotal.toFixed(2)}
          </div>
        </div>
        {(!store?.address || !store?.phone) && (
          <p style={{ margin: '10px 0 0', fontSize: 12, color: '#b45309' }}>⚠️ Add your address + phone in Business page so your PO looks professional.</p>
        )}
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
        <button onClick={openPO} style={{ padding: '12px 18px', borderRadius: 999, background: '#008080', color: 'white', fontWeight: '700', border: 'none', cursor: 'pointer' }}>📄 Generate PO</button>
        <button onClick={copyList} style={{ padding: '12px 18px', borderRadius: 999, background: '#243B38', color: 'white', fontWeight: '700', border: 'none', cursor: 'pointer' }}>{copied ? 'Copied!' : 'Copy PO'}</button>
        <button onClick={whatsappList} style={{ padding: '12px 18px', borderRadius: 999, background: '#25D366', color: 'white', fontWeight: '700', border: 'none', cursor: 'pointer' }}>💬 Send PO on WhatsApp</button>
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 13, color: '#64748b', padding: '9px 0' }}>Filter by supplier:</span>
        {suppliers.map(s => (
          <button key={s} onClick={() => setSelectedSupplier(s)} style={{ padding: '8px 14px', borderRadius: 999, border: '1px solid #DCECE7', background: selectedSupplier === s ? '#243B38' : 'white', color: selectedSupplier === s ? 'white' : '#243B38', fontWeight: '700', fontSize: 13 }}>{s}</button>
        ))}
      </div>

      <div style={{ ...card, marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>Low Stock - {low.length} items</h3>
        {low.length === 0 && <p style={{ color: '#008080' }}>All good. No products are below their reorder level.</p>}
        {poItems.map(p => {
          const qty = toOrder[p.id] ?? Math.max(10 - Number(p.stock || 0), 1)
          return (
            <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #f1f5f9' }}>
              <div>
                <b>{p.name}</b>
                <div style={{ color: '#64748b', fontSize: 13 }}>In stock: {p.stock} - Reorder at: {p.reorder_level ?? 5} - Supplier: {p.supplier || 'Not set'} - Buy: N${Number(p.cost_price || 0).toFixed(2)}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 13, color: '#64748b' }}>Order:</span>
                <input type="number" value={qty} min={1} onChange={e => setQty(p.id, Number(e.target.value))} style={{ width: 70, padding: '8px', borderRadius: 8, border: '1px solid #e2e8f0' }} />
              </div>
            </div>
          )
        })}
      </div>

      {showPO && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', overflowY: 'auto', padding: 16 }}>
          <div style={{ background: 'white', borderRadius: 16, width: '100%', maxWidth: 480, padding: 18 }}>
            <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Purchase Order</h3>
              <button onClick={() => setShowPO(false)} style={{ border: 'none', background: '#F4EFE5', borderRadius: 999, width: 32, height: 32, cursor: 'pointer' }}>✕</button>
            </div>
            <div className="no-print" style={{ display: 'grid', gap: 8, marginTop: 12 }}>
              <label style={{ fontSize: 13, fontWeight: '700' }}>Expected Delivery Date <input type="date" value={expectedDate} onChange={e => setExpectedDate(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid #DCECE7', marginTop: 4 }} /></label>
              <label style={{ fontSize: 13, fontWeight: '700' }}>Notes to supplier <input placeholder="e.g. Deliver before 10am" value={poNotes} onChange={e => setPoNotes(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: 8, border: '1px solid #DCECE7', marginTop: 4 }} /></label>
            </div>
            <div id="po-print" style={{ background: 'white', color: '#111', padding: '16px 4px', fontFamily: 'sans-serif', fontSize: 13 }}>
              <div style={{ textAlign: 'center', borderBottom: '2px solid #111', paddingBottom: 10 }}>
                <h2 style={{ margin: 0 }}>PURCHASE ORDER</h2>
                <div style={{ fontWeight: '800', marginTop: 4 }}>{poNumber}</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>
                <div><b>FROM:</b><br />{store?.name || 'My Shop'}<br />{store?.address || ''}<br />Tel: {store?.phone || ''}<br />{store?.email || ''}<br />{store?.vat_number ? `VAT: ${store.vat_number}` : ''}</div>
                <div style={{ textAlign: 'right' }}><b>TO:</b><br />{selectedSupplier}<br />Date: {new Date().toLocaleDateString()}<br />Expected: {expectedDate || 'ASAP'}</div>
              </div>
              <table style={{ width: '100%', marginTop: 14, borderCollapse: 'collapse' }}>
                <thead><tr style={{ borderBottom: '1px solid #111' }}><th style={{ textAlign: 'left', padding: '6px 0' }}>Product</th><th>Qty</th><th>Buy Price</th><th style={{ textAlign: 'right' }}>Total</th></tr></thead>
                <tbody>
                  {poItems.map(p => (
                    <tr key={p.id} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '8px 0' }}>{p.name}</td>
                      <td style={{ textAlign: 'center' }}>{p.orderQty}</td>
                      <td style={{ textAlign: 'center' }}>N${Number(p.cost_price || 0).toFixed(2)}</td>
                      <td style={{ textAlign: 'right' }}>N${(Number(p.cost_price || 0) * p.orderQty).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '800', fontSize: 16, marginTop: 10 }}><span>TOTAL</span><span>N${poTotal.toFixed(2)}</span></div>
              {poNotes && <div style={{ marginTop: 10 }}><b>Notes:</b> {poNotes}</div>}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 30 }}>
                <div>Authorised: _______________</div>
                <div>Date: _______________</div>
              </div>
            </div>
            <div className="no-print" style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <button onClick={() => window.print()} style={{ flex: 1, background: '#243B38', color: 'white', border: 'none', borderRadius: 10, padding: '12px', fontWeight: '800' }}>🖨️ Print / PDF</button>
              <button onClick={whatsappList} style={{ flex: 1, background: '#25D366', color: 'white', border: 'none', borderRadius: 10, padding: '12px', fontWeight: '800' }}>💬 WhatsApp PO</button>
              <button onClick={markReceived} style={{ flex: 1, background: '#008080', color: 'white', border: 'none', borderRadius: 10, padding: '12px', fontWeight: '800' }}>✓ Mark Received</button>
              <button onClick={() => setShowPO(false)} style={{ background: 'white', border: '1px solid #DCECE7', borderRadius: 10, padding: '12px', fontWeight: '700' }}>Close</button>
            </div>
          </div>
        </div>
      )}
      <style>{`@media print { body * { visibility: hidden; } #po-print, #po-print * { visibility: visible; } #po-print { position: absolute; left: 0; top: 0; width: 100%; } .no-print { display: none !important; } }`}</style>
    </div>
  )
}