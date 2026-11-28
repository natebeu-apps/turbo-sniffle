'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type CartItem = { id: string, name: string, price: number, qty: number, stock: number }

const card = { background: 'white', borderRadius: '16px', padding: '16px', border: '1px solid #DCECE7' } as const
const input = { width: '100%', padding: '14px', borderRadius: '12px', border: '1px solid #DCECE7', fontSize: 16, boxSizing: 'border-box' as const }

export default function POSClient() {
  const [products, setProducts] = useState<any[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [payment, setPayment] = useState('Cash')
  const [cashGiven, setCashGiven] = useState('')
  const [discount, setDiscount] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [store, setStore] = useState<any>(null)
  const [cashierName, setCashierName] = useState('')
  const [lastSale, setLastSale] = useState<any>(null)
  const [showReceipt, setShowReceipt] = useState(false)

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      setCashierName(user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Owner')
      const { data: s } = await supabase.from('stores').select('*').eq('owner_id', user.id).single()
      setStore(s)
    }
    const { data } = await supabase.from('products').select('*').order('name')
    setProducts(data || [])
  }
  useEffect(() => { load() }, [])

  const categories = ['All', ...Array.from(new Set(products.map(p => p.category).filter(Boolean)))]
  const filtered = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase())
    const matchCat = category === 'All' || p.category === category
    return matchSearch && matchCat
  })

  function addToCart(p: any) {
    if (Number(p.stock || 0) <= 0) { setMessage(`${p.name} is out of stock`); return }
    setMessage(''); setLastSale(null)
    setCart(prev => {
      const found = prev.find(i => i.id === p.id)
      if (found) return prev.map(i => i.id === p.id ? { ...i, qty: i.qty + 1 } : i)
      return [...prev, { id: p.id, name: p.name, price: Number(p.price || 0), qty: 1, stock: Number(p.stock || 0) }]
    })
  }
  function changeQty(id: string, delta: number) { setCart(prev => prev.map(i => i.id === id ? { ...i, qty: Math.max(0, i.qty + delta) } : i).filter(i => i.qty > 0)) }
  function removeItem(id: string) { setCart(prev => prev.filter(i => i.id !== id)) }

  const subtotal = cart.reduce((a, i) => a + i.price * i.qty, 0)
  const discountAmt = Number(discount || 0)
  const total = Math.max(0, subtotal - discountAmt)
  const cashNum = Number(cashGiven || 0)
  const change = payment === 'Cash' && cashNum > 0 ? Math.max(0, cashNum - total) : 0

  async function checkout() {
    if (cart.length === 0) return setMessage('Cart is empty')
    if (payment === 'Cash' && cashNum > 0 && cashNum < total) return setMessage('Cash given is less than total')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return setMessage('Not logged in')
    const { data: myStore } = await supabase.from('stores').select('id').eq('owner_id', user.id).single()
    if (!myStore) return setMessage('No store found')
    setLoading(true); setMessage('')
    const itemsForDb = cart.map(i => ({ product_id: i.id, name: i.name, price: i.price, quantity: i.qty, qty: i.qty, total: i.price * i.qty }))
    const { data: sale, error } = await supabase.from('sales').insert([{
      store_id: myStore.id, total, payment_method: payment, status: 'completed', items: itemsForDb, discount: discountAmt,
      cash_given: payment === 'Cash' ? cashNum : null, change_given: payment === 'Cash' ? change : null,
    }]).select().single()
    if (error) { setLoading(false); return setMessage(`Sale failed: ${error.message}`) }
    if (sale?.id) {
      await supabase.from('sale_items').insert(cart.map(i => ({ store_id: myStore.id, sale_id: sale.id, product_id: i.id, name: i.name, price: i.price, quantity: i.qty, total: i.price * i.qty })))
    }
    for (const item of cart) {
      const prod = products.find(p => p.id === item.id)
      if (prod) await supabase.from('products').update({ stock: Number(prod.stock || 0) - item.qty }).eq('id', item.id)
    }
    // NEW: Save full receipt data and show it
    setLastSale({ ...sale, items: itemsForDb, cash_given: cashNum, change_given: change, payment_method: payment, discount: discountAmt })
    setShowReceipt(true)
    setCart([]); setCashGiven(''); setDiscount(''); setLoading(false); setMessage('Sale completed'); load()
  }

  function holdSale() {
    if (cart.length === 0) return
    const held = JSON.parse(localStorage.getItem('held_sales') || '[]')
    held.push({ cart, payment, time: new Date().toLocaleTimeString() })
    localStorage.setItem('held_sales', JSON.stringify(held)); setCart([]); setMessage('Sale held. Use Resume Held to bring it back.')
  }
  function resumeHeld() {
    const held = JSON.parse(localStorage.getItem('held_sales') || '[]')
    if (held.length === 0) return setMessage('No held sales.')
    const last = held[held.length - 1]; setCart(last.cart)
    localStorage.setItem('held_sales', JSON.stringify(held.slice(0, -1))); setMessage('Held sale restored.')
  }

  function printReceipt() { window.print() }
  function whatsappReceipt() {
    if (!lastSale) return
    const text = `Thank you for shopping at ${store?.name || 'My Shop'}!\nReceipt: INV-${String(lastSale.id).slice(0,8).toUpperCase()}\nTotal: N$${Number(lastSale.total).toFixed(2)}\nPayment: ${lastSale.payment_method}\n${store?.phone ? 'Tel: ' + store.phone : ''}`
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
  }

  // Receipt math - VAT 15% inclusive
  const receiptSubtotal = lastSale ? Number(lastSale.total) / 1.15 : 0
  const receiptVat = lastSale ? Number(lastSale.total) - receiptSubtotal : 0

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, margin: 0 }}>Point of Sale</h1>
          <p style={{ color: '#64748b', margin: '4px 0', fontSize: 13 }}>Tap a product, then take payment.</p>
        </div>
        <button onClick={resumeHeld} style={{ padding: '10px 16px', borderRadius: 999, border: '1px solid #DCECE7', background: 'white', fontWeight: '700', cursor: 'pointer', fontSize: 13 }}>Resume Held Sale</button>
      </div>

      {message && <div style={{ marginTop: 12, padding: '12px 16px', borderRadius: 12, background: message.includes('failed') || message.includes('less') ? '#fef2f2' : '#DCECE7', border: '1px solid #DCECE7', fontSize: 14 }}>{message}</div>}
      {lastSale && !showReceipt && <div style={{ marginTop: 12, padding: '16px', borderRadius: 12, background: '#008080', color: 'white', fontWeight: '800', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span>Paid N${Number(lastSale.total).toFixed(2)} - Change: N${Number(lastSale.change_given || 0).toFixed(2)}</span><button onClick={() => setShowReceipt(true)} style={{ background: 'white', color: '#008080', border: 'none', borderRadius: 999, padding: '8px 14px', fontWeight: '800', cursor: 'pointer' }}>View Receipt</button></div>}

      <div className="pos-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 16, marginTop: 14, alignItems: 'start' }}>
        <div>
          <input style={input} placeholder="🔍 Search products..." value={search} onChange={e => setSearch(e.target.value)} autoFocus />
          <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            {categories.map(c => (
              <button key={c} onClick={() => setCategory(c)} style={{ padding: '9px 14px', borderRadius: 999, border: '1px solid #DCECE7', background: category === c ? '#008080' : 'white', color: category === c ? 'white' : '#243B38', fontWeight: '700', cursor: 'pointer', fontSize: 13 }}>{c}</button>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12, marginTop: 14 }}>
            {filtered.map(p => (
              <button key={p.id} onClick={() => addToCart(p)} style={{ ...card, textAlign: 'left', cursor: 'pointer', opacity: Number(p.stock || 0) <= 0 ? 0.5 : 1, padding: 14 }}>
                <div style={{ fontWeight: '800', fontSize: 15, lineHeight: 1.3 }}>{p.name}</div>
                <div style={{ color: '#64748b', fontSize: 12, marginTop: 4 }}>{p.category || 'General'} • Stock {p.stock}</div>
                <div style={{ fontSize: 18, fontWeight: '800', marginTop: 8, color: '#008080' }}>N${Number(p.price || 0).toFixed(2)}</div>
                <div style={{ fontSize: 12, color: '#E8A84B', fontWeight: '800', marginTop: 6 }}>{Number(p.stock || 0) <= 0 ? 'OUT OF STOCK' : '+ Add'}</div>
              </button>
            ))}
            {filtered.length === 0 && <p style={{ color: '#94a3b8' }}>No products found. Try another search or add a product.</p>}
          </div>
        </div>

        <div style={{ ...card, position: 'sticky', top: 16 }}>
          <h3 style={{ marginTop: 0, fontSize: 16 }}>Cart - {cart.length} items</h3>
          {cart.length === 0 && <p style={{ color: '#94a3b8', fontSize: 14 }}>Cart is empty. Tap a product.</p>}
          {cart.map(i => (
            <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #F4EFE5' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b style={{ fontSize: 14, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{i.name}</b>
                <div style={{ color: '#64748b', fontSize: 12 }}>N${i.price.toFixed(2)} each</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button onClick={() => changeQty(i.id, -1)} style={{ width: 32, height: 32, borderRadius: 999, border: '1px solid #DCECE7', background: 'white', cursor: 'pointer', fontWeight: '800' }}>-</button>
                <b>{i.qty}</b>
                <button onClick={() => changeQty(i.id, 1)} style={{ width: 32, height: 32, borderRadius: 999, border: '1px solid #DCECE7', background: 'white', cursor: 'pointer', fontWeight: '800' }}>+</button>
              </div>
              <b style={{ minWidth: 70, textAlign: 'right', fontSize: 14 }}>N${(i.price * i.qty).toFixed(2)}</b>
              <button onClick={() => removeItem(i.id)} style={{ border: 'none', background: 'none', color: '#dc2626', cursor: 'pointer', fontSize: 13 }}>✕</button>
            </div>
          ))}
          <div style={{ marginTop: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 14 }}><span>Subtotal</span><b>N${subtotal.toFixed(2)}</b></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', fontSize: 14 }}>
              <span>Discount N$</span>
              <input type="number" value={discount} onChange={e => setDiscount(e.target.value)} placeholder="0" style={{ width: 90, padding: '8px', borderRadius: 8, border: '1px solid #DCECE7', textAlign: 'right' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', borderRadius: 12, background: '#E8A84B', marginTop: 8, fontSize: 17 }}><span>Total Payable</span><b>N${total.toFixed(2)}</b></div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              {['Cash', 'Card', 'Transfer'].map(m => (
                <button key={m} onClick={() => setPayment(m)} style={{ flex: 1, padding: '11px', borderRadius: 999, border: '1px solid #DCECE7', background: payment === m ? '#243B38' : 'white', color: payment === m ? 'white' : '#243B38', fontWeight: '700', cursor: 'pointer', fontSize: 13 }}>{m}</button>
              ))}
            </div>
            {payment === 'Cash' && (
              <div style={{ marginTop: 12 }}>
                <label style={{ fontSize: 13, color: '#64748b', fontWeight: '700' }}>Cash Given N$</label>
                <input type="number" value={cashGiven} onChange={e => setCashGiven(e.target.value)} placeholder="Leave blank for exact cash" style={{ ...input, marginTop: 6 }} />
                {cashNum > 0 && <div style={{ marginTop: 8, fontWeight: '800' }}>Change: N${change.toFixed(2)}</div>}
              </div>
            )}
            <button onClick={checkout} disabled={loading || cart.length === 0} style={{ width: '100%', padding: '16px', borderRadius: 12, background: '#008080', color: 'white', fontWeight: '800', fontSize: 17, border: 'none', cursor: 'pointer', marginTop: 14, opacity: cart.length === 0 ? 0.5 : 1 }}>{loading ? 'Processing...' : `Pay Now - N$${total.toFixed(2)}`}</button>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button onClick={holdSale} style={{ flex: 1, padding: '11px', borderRadius: 999, border: '1px solid #DCECE7', background: 'white', fontWeight: '700', cursor: 'pointer', fontSize: 13 }}>Hold Sale</button>
              <button onClick={() => { setCart([]); setCashGiven(''); setDiscount('') }} style={{ flex: 1, padding: '11px', borderRadius: 999, border: '1px solid #DCECE7', background: 'white', fontWeight: '700', cursor: 'pointer', fontSize: 13 }}>Clear Cart</button>
            </div>
          </div>
        </div>
      </div>

      {/* RECEIPT MODAL */}
      {showReceipt && lastSale && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', overflowY: 'auto', padding: 16 }}>
          <div style={{ background: 'white', borderRadius: 16, width: '100%', maxWidth: 420, padding: 16 }}>
            <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h3 style={{ margin: 0 }}>Receipt</h3>
              <button onClick={() => setShowReceipt(false)} style={{ border: 'none', background: '#F4EFE5', borderRadius: 999, width: 32, height: 32, cursor: 'pointer' }}>✕</button>
            </div>
            <div id="receipt-print" style={{ background: 'white', color: '#111', padding: 12, fontFamily: 'monospace', fontSize: 13 }}>
              <div style={{ textAlign: 'center' }}>
                <h2 style={{ margin: 0, fontFamily: 'sans-serif', fontSize: 20 }}>{store?.name || 'My Shop'}</h2>
                <div>{store?.address || ''}</div>
                <div>Tel: {store?.phone || ''} {store?.email ? `• ${store.email}` : ''}</div>
                {store?.vat_number && <div>VAT No: {store.vat_number}</div>}
                <div>----------------------------------------</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Receipt:</span><b>INV-{String(lastSale.id).slice(0, 8).toUpperCase()}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Date:</span><span>{new Date(lastSale.created_at).toLocaleString()}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Cashier:</span><span>{cashierName}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Payment:</span><span>{lastSale.payment_method}</span></div>
              <div>----------------------------------------</div>
              {(lastSale.items || []).map((it: any, i: number) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                  <span>{it.name} x{it.quantity}</span>
                  <span>N${(Number(it.price) * Number(it.quantity)).toFixed(2)}</span>
                </div>
              ))}
              <div>----------------------------------------</div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><span>N${(Number(lastSale.total) + Number(lastSale.discount || 0)).toFixed(2)}</span></div>
              {Number(lastSale.discount || 0) > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Discount</span><span>-N${Number(lastSale.discount).toFixed(2)}</span></div>}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Ex VAT (15%)</span><span>N${receiptSubtotal.toFixed(2)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>VAT 15%</span><span>N${receiptVat.toFixed(2)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '800', fontSize: 16, marginTop: 6 }}><span>TOTAL</span><span>N${Number(lastSale.total).toFixed(2)}</span></div>
              {lastSale.payment_method === 'Cash' && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}><span>Cash Given</span><span>N${Number(lastSale.cash_given || 0).toFixed(2)}</span></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Change</span><span>N${Number(lastSale.change_given || 0).toFixed(2)}</span></div>
                </>
              )}
              <div style={{ textAlign: 'center', marginTop: 14, fontFamily: 'sans-serif' }}>
                <div>Thank you for shopping with us!</div>
                <div style={{ fontSize: 11, color: '#666', marginTop: 4 }}>Goods sold are not refundable without this receipt</div>
              </div>
            </div>
            <div className="no-print" style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button onClick={printReceipt} style={{ flex: 1, background: '#243B38', color: 'white', border: 'none', borderRadius: 10, padding: '12px', fontWeight: '800' }}>🖨️ Print / PDF</button>
              <button onClick={whatsappReceipt} style={{ flex: 1, background: '#008080', color: 'white', border: 'none', borderRadius: 10, padding: '12px', fontWeight: '800' }}>WhatsApp</button>
              <button onClick={() => setShowReceipt(false)} style={{ flex: 1, background: 'white', border: '1px solid #DCECE7', borderRadius: 10, padding: '12px', fontWeight: '700' }}>Done</button>
            </div>
          </div>
        </div>
      )}
      <style>{`@media (max-width: 900px) { .pos-grid { grid-template-columns: 1fr !important; } .pos-grid > div:last-child { position: static !important; } } @media print { body * { visibility: hidden; } #receipt-print, #receipt-print * { visibility: visible; } #receipt-print { position: absolute; left: 0; top: 0; width: 100%; } .no-print { display: none !important; } }`}</style>
    </div>
  )
}