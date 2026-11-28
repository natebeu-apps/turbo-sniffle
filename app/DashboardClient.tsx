'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

const card = { background: 'white', borderRadius: '16px', padding: '16px', border: '1px solid #DCECE7' } as const
const pill = (active: boolean) => ({ padding: '9px 14px', borderRadius: 999, border: '1px solid #DCECE7', background: active ? '#008080' : 'white', color: active ? 'white' : '#243B38', fontWeight: '700', cursor: 'pointer', fontSize: 13 } as const)

export default function DashboardClient() {
  const [sales, setSales] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [saleItems, setSaleItems] = useState<any[]>([])
  const [expenses, setExpenses] = useState<any[]>([])
  const [range, setRange] = useState('week')
  const [hasStore, setHasStore] = useState(true)
  const [newStoreName, setNewStoreName] = useState('')
  const [creating, setCreating] = useState(false)
  const [userName, setUserName] = useState('')

  useEffect(() => {
    async function getName() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      // FIX: Use YOUR name first, NOT store name. Store name is "My Shop", not you.
      const metaName = user.user_metadata?.full_name || user.user_metadata?.name || user.user_metadata?.display_name || ''
      const emailName = user.email?.split('@')[0] || ''
      const name = metaName || emailName || ''
      // Clean up: "john.doe" -> "John", "john_doe" -> "John"
      const first = name.replace(/[._-]/g, ' ').split(' ')[0]
      setUserName(first ? first.charAt(0).toUpperCase() + first.slice(1) : '')
    }
    getName()
  }, [])

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data: myStore, error: storeError } = await supabase.from('stores').select('id').eq('owner_id', user.id).single()
    if (!myStore) { setHasStore(false); setSales([]); setProducts([]); setSaleItems([]); setExpenses([]); return }
    setHasStore(true)
    const storeId = myStore.id
    const { data: s } = await supabase.from('sales').select('*').eq('store_id', storeId).order('created_at', { ascending: false }).limit(1000)
    setSales(s || [])
    const { data: p } = await supabase.from('products').select('*').eq('store_id', storeId)
    setProducts(p || [])
    const { data: si } = await supabase.from('sale_items').select('*').eq('store_id', storeId).limit(5000)
    setSaleItems(si || [])
    const { data: e } = await supabase.from('expenses').select('*').eq('store_id', storeId)
    setExpenses(e || [])
  }
  useEffect(() => { load() }, [])

  async function createStore() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !newStoreName.trim()) return
    setCreating(true)
    const { error } = await supabase.from('stores').insert({ owner_id: user.id, name: newStoreName.trim() })
    setCreating(false)
    if (error) { alert(error.message); return }
    load()
  }

  if (!hasStore) {
    return (
      <div style={{ maxWidth: 400, margin: '60px auto', padding: 20, textAlign: 'center' }}>
        <h1>Welcome! Create your shop</h1>
        <p>You don't have a store yet.</p>
        <input placeholder="My Shop Name" value={newStoreName} onChange={e => setNewStoreName(e.target.value)} style={{ display: 'block', width: '100%', padding: 12, marginBottom: 10, borderRadius: 8, border: '1px solid #ddd' }} />
        <button onClick={createStore} disabled={creating} style={{ width: '100%', padding: 13, background: '#008080', color: 'white', border: 'none', borderRadius: 10, fontWeight: '800' }}>
          {creating ? 'Creating...' : 'Create My Shop'}
        </button>
      </div>
    )
  }

  function inRange(dstr: string) {
    const d = new Date(dstr); const now = new Date()
    if (range === 'today') return d.toDateString() === now.toDateString()
    if (range === 'week') { const a = new Date(); a.setDate(now.getDate() - 7); return d >= a }
    if (range === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    return true
  }
  const fSales = sales.filter(s => s.status !== 'refunded' && inRange(s.created_at))
  const revenue = fSales.reduce((a, s) => a + Number(s.total || 0), 0)
  const costMap: Record<string, number> = {}
  products.forEach(p => costMap[p.id] = Number(p.cost_price || p.cost || 0))
  const nameMap: Record<string, string> = {}
  products.forEach(p => nameMap[p.id] = p.name)
  let cogs = 0
  const saleIds = new Set(fSales.map(s => s.id))
  const byProduct: Record<string, { name: string, qty: number, revenue: number, profit: number }> = {}
  if (saleItems.length > 0) {
    saleItems.filter(i => saleIds.has(i.sale_id)).forEach(i => {
      const cost = Number(i.cost_price || costMap[i.product_id] || 0); const qty = Number(i.quantity || 1); const rev = Number(i.price || i.total || 0) * qty
      cogs += cost * qty
      const key = i.product_id || i.name || 'Unknown'
      if (!byProduct[key]) byProduct[key] = { name: i.name || nameMap[i.product_id] || 'Unknown', qty: 0, revenue: 0, profit: 0 }
      byProduct[key].qty += qty; byProduct[key].revenue += rev; byProduct[key].profit += rev - (cost * qty)
    })
  } else {
    fSales.forEach(s => { const items = s.items || []; items.forEach((i: any) => {
      const cost = Number(costMap[i.product_id] || 0); const qty = Number(i.quantity || i.qty || 1); const rev = Number(i.price || 0) * qty
      cogs += cost * qty; const key = i.product_id || 'Unknown'
      if (!byProduct[key]) byProduct[key] = { name: i.name || nameMap[i.product_id] || 'Unknown', qty: 0, revenue: 0, profit: 0 }
      byProduct[key].qty += qty; byProduct[key].revenue += rev; byProduct[key].profit += rev - (cost * qty)
    })})
  }
  const grossProfit = revenue - cogs
  const fExpenses = expenses.filter(e => inRange(e.expense_date))
  const totalExpenses = fExpenses.reduce((a, e) => a + Number(e.amount || 0), 0)
  const netProfit = grossProfit - totalExpenses
  const margin = revenue > 0 ? (grossProfit / revenue) * 100 : 0
  const stockValue = products.reduce((a, p) => a + Number(p.cost_price || p.cost || 0) * Number(p.stock || 0), 0)
  const lowStock = products.filter(p => Number(p.stock || 0) <= Number(p.reorder_level ?? 5))
  const best = Object.values(byProduct).sort((a, b) => b.revenue - a.revenue).slice(0, 5)

  function totalOn(dateStr: string) { return sales.filter(s => s.status !== 'refunded' && new Date(s.created_at).toDateString() === dateStr).reduce((a, s) => a + Number(s.total || 0), 0) }
  function totalBetween(start: Date, end: Date) { return sales.filter(s => { if (s.status === 'refunded') return false; const d = new Date(s.created_at); return d >= start && d <= end }).reduce((a, s) => a + Number(s.total || 0), 0) }
  let chartTitle = 'Sales Performance - Last 7 Days'
  let chartPoints: { label: string, total: number }[] = []
  if (range === 'today') {
    chartTitle = 'Today by Hour'
    const buckets = [{ label: '6-9am', from: 6, to: 9 },{ label: '9-12pm', from: 9, to: 12 },{ label: '12-2pm', from: 12, to: 14 },{ label: '2-4pm', from: 14, to: 16 },{ label: '4-6pm', from: 16, to: 18 },{ label: '6-9pm', from: 18, to: 21 },{ label: '9pm+', from: 21, to: 24 }]
    chartPoints = buckets.map(b => { const total = sales.filter(s => { if (s.status === 'refunded') return false; const d = new Date(s.created_at); return d.toDateString() === new Date().toDateString() && d.getHours() >= b.from && d.getHours() < b.to }).reduce((a, s) => a + Number(s.total || 0), 0); return { label: b.label, total } })
  } else if (range === 'week') {
    chartTitle = 'Last 7 Days'
    for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); chartPoints.push({ label: d.toLocaleDateString('en', { weekday: 'short' }), total: totalOn(d.toDateString()) }) }
  } else if (range === 'month') {
    chartTitle = 'This Month by Week'
    const now = new Date(); const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    for (let w = 0; w < 5; w++) { const s = new Date(startOfMonth); s.setDate(startOfMonth.getDate() + (w * 7)); const e = new Date(s); e.setDate(s.getDate() + 6); e.setHours(23, 59, 59, 999); if (s > now) break; chartPoints.push({ label: `Week ${w + 1}`, total: totalBetween(s, e) }) }
  } else {
    chartTitle = 'Last 6 Months'
    for (let i = 5; i >= 0; i--) { const d = new Date(); d.setFullYear(d.getFullYear(), d.getMonth() - i, 1); const s = new Date(d.getFullYear(), d.getMonth(), 1); const e = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999); chartPoints.push({ label: d.toLocaleDateString('en', { month: 'short' }), total: totalBetween(s, e) }) }
  }
  const maxDay = Math.max(...chartPoints.map(d => d.total), 1)

  return (
    <div>
      {/* Greeting - fixed closing div, no emoji, no duplicate New Sale */}
      <div>
        <h1 style={{ fontSize: 26, margin: 0 }}>Good day{userName ? `, ${userName}` : ''}</h1>
        <p style={{ color: '#64748b', margin: '4px 0 0', fontSize: 13 }}>Here is your shop today</p>
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
        {['today', 'week', 'month', 'all'].map(r => (
          <button key={r} onClick={() => setRange(r)} style={pill(range === r)}>{r === 'all' ? 'All Time' : r === 'week' ? 'Last 7 Days' : r === 'month' ? 'This Month' : 'Today'}</button>
        ))}
      </div>

      {/* HERO */}
      <div style={{ background: '#008080', color: 'white', borderRadius: 20, padding: 20, marginTop: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <small style={{ opacity: 0.85, fontWeight: '700', fontSize: 12 }}>TOTAL SALES • {fSales.length} invoices</small>
            <h2 style={{ margin: '6px 0 2px', fontSize: 32 }}>N${revenue.toFixed(2)}</h2>
            <small style={{ opacity: 0.9 }}>Net Profit <b style={{ color: '#E8A84B' }}>N${netProfit.toFixed(2)}</b> • Margin {margin.toFixed(1)}%</small>
          </div>
          <span style={{ background: 'rgba(255,255,255,0.2)', padding: '6px 10px', borderRadius: 999, fontSize: 12, fontWeight: '700' }}>{range === 'all' ? 'All Time' : range}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 110, marginTop: 16 }}>
          {chartPoints.map(d => (
            <div key={d.label} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ fontSize: 10, opacity: 0.85, marginBottom: 4 }}>N${d.total.toFixed(0)}</div>
              <div style={{ height: Math.max((d.total / maxDay) * 80, 4), background: '#E8A84B', borderRadius: '6px 6px 0 0' }}></div>
              <div style={{ fontSize: 11, opacity: 0.9, marginTop: 5 }}>{d.label}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, fontSize: 12, opacity: 0.9 }}>
          <span>{chartTitle}</span>
          <Link href="/reports/profit" style={{ color: 'white', fontWeight: '700' }}>Full Report →</Link>
        </div>
      </div>

      {/* 2 small cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
        <div style={card}><small style={{ color: '#64748b', fontWeight: '700', fontSize: 12 }}>GROSS PROFIT</small><h2 style={{ margin: '4px 0', fontSize: 20, color: '#008080' }}>N${grossProfit.toFixed(2)}</h2><small style={{ color: '#64748b' }}>Expenses N${totalExpenses.toFixed(2)}</small></div>
        <div style={card}><small style={{ color: '#64748b', fontWeight: '700', fontSize: 12 }}>STOCK VALUE</small><h2 style={{ margin: '4px 0', fontSize: 20 }}>N${stockValue.toFixed(2)}</h2><small style={{ color: '#64748b' }}>{products.length} products • {lowStock.length} low stock</small></div>
      </div>

      {/* Quick actions - ONLY things NOT in bottom nav */}
      <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
        <Link href="/expenses" style={{ flex: 1, background: '#243B38', borderRadius: 14, padding: '13px', textAlign: 'center', textDecoration: 'none', color: 'white', fontWeight: '800', fontSize: 14 }}>+ Add Expense</Link>
        <Link href="/purchases" style={{ flex: 1, background: 'white', border: '1px solid #DCECE7', borderRadius: 14, padding: '13px', textAlign: 'center', textDecoration: 'none', color: '#243B38', fontWeight: '700', fontSize: 14 }}>New Purchase</Link>
      </div>

      {/* Best sellers */}
      <div style={{ ...card, marginTop: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>Best Sellers</h3>
          <Link href="/products" style={{ color: '#008080', fontWeight: '700', textDecoration: 'none', fontSize: 13 }}>Manage →</Link>
        </div>
        {best.length === 0 && <p style={{ color: '#94a3b8', fontSize: 14 }}>No sales in this period yet.</p>}
        {best.map((b, i) => (
          <div key={b.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #F4EFE5' }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', minWidth: 0 }}>
              <span style={{ width: 36, height: 36, borderRadius: 10, background: '#DCECE7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', color: '#008080', flexShrink: 0 }}>{i + 1}</span>
              <div style={{ minWidth: 0 }}><b style={{ fontSize: 14, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.name}</b><span style={{ color: '#64748b', fontSize: 12 }}>{b.qty} sold</span></div>
            </div>
            <b style={{ fontSize: 14, flexShrink: 0 }}>N${b.revenue.toFixed(2)}</b>
          </div>
        ))}
      </div>

      {/* Low stock */}
      <div style={{ ...card, marginTop: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>Low Stock</h3>
          <Link href="/orders" style={{ color: '#008080', fontWeight: '700', textDecoration: 'none', fontSize: 13 }}>{lowStock.length} items →</Link>
        </div>
        {lowStock.length === 0 && <p style={{ color: '#008080', fontSize: 14 }}>All good. No products below reorder level.</p>}
        {lowStock.slice(0, 5).map(p => (
          <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #F4EFE5' }}>
            <span style={{ fontSize: 14 }}><b>{p.name}</b> <span style={{ color: '#64748b' }}>• {p.supplier || 'No supplier'}</span></span>
            <b style={{ color: '#dc2626', fontSize: 14 }}>{p.stock} left</b>
          </div>
        ))}
      </div>

      {/* Overview */}
      <div style={{ ...card, marginTop: 12 }}>
        <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>Overview</h3>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', fontSize: 14 }}><span>Revenue</span><b>N${revenue.toFixed(2)}</b></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', fontSize: 14 }}><span>Cost of Stock</span><b>N${cogs.toFixed(2)}</b></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', fontSize: 14 }}><span>Expenses</span><b>N${totalExpenses.toFixed(2)}</b></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderTop: '1px solid #F4EFE5', marginTop: 4, fontSize: 14 }}><span>Net Profit</span><b style={{ color: netProfit >= 0 ? '#008080' : '#dc2626' }}>N${netProfit.toFixed(2)}</b></div>
      </div>
    </div>
  )
}