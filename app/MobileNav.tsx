'use client'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const groups = [
  { label: 'TODAY', links: [
    { href: '/', label: 'Today' },
    { href: '/reports/daily', label: 'Daily Summary' },
  ]},
  { label: 'SELL', links: [
    { href: '/pos', label: 'Point of Sale' },
    { href: '/sales', label: 'Sales' },
    { href: '/shifts', label: 'Shifts' },
  ]},
  { label: 'STOCK', links: [
    { href: '/products', label: 'Products' },
    { href: '/orders', label: 'Order List' },
    { href: '/purchases', label: 'Purchases' },
  ]},
  { label: 'EXPENSES', links: [
    { href: '/expenses', label: 'Expenses' },
  ]},
  { label: 'REPORTS', links: [
    { href: '/reports/profit', label: 'Profit Report' },
  ]},
  { label: 'BUSINESS', links: [
    { href: '/business', label: 'Business Profile' },
    { href: '/customers', label: 'Customers' },
  ]},
]

export default function MobileNav() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  const linkStyle = (active: boolean) => ({ display: 'block', padding: '12px 14px', borderRadius: 10, background: active ? '#008080' : 'transparent', color: active ? 'white' : '#DCECE7', textDecoration: 'none', fontWeight: active ? '800' : '500', fontSize: 15 } as const)

  // Bottom nav active logic - group pages together
  const isToday = pathname === '/' || pathname === '/reports/daily'
  const isSell = ['/pos', '/sales', '/shifts'].includes(pathname)
  const isStock = ['/products', '/orders', '/purchases'].includes(pathname)
  const isExpenses = pathname === '/expenses'
  const isMore = ['/reports/profit', '/business', '/customers'].includes(pathname)

  const bottomBtn = (active: boolean) => ({ display: 'flex', flexDirection: 'column' as const, alignItems: 'center', gap: 1, textDecoration: 'none', color: active ? '#008080' : '#64748b', fontWeight: active ? '800' : '600', fontSize: 11, background: 'none', border: 'none', cursor: 'pointer', padding: '6px 0' })

  return (
    <>
      <div className="mobile-topbar">
        <button onClick={() => setOpen(true)} className="menu-btn" aria-label="Open menu">☰ Menu</button>
        <b>My Shop</b>
        <Link href="/pos" className="top-pos-btn">+ New Sale</Link>
      </div>

      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 12px 16px' }}>
          <div style={{ fontSize: 20, fontWeight: '800' }}>My Shop</div>
          <button onClick={() => setOpen(false)} className="close-btn" aria-label="Close menu">✕</button>
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '0 12px 12px' }}>
          <Link href="/pos" onClick={() => setOpen(false)} style={{ display: 'block', padding: '13px 14px', borderRadius: 10, background: '#008080', color: 'white', fontWeight: '800', textAlign: 'center', textDecoration: 'none' }}>+ New Sale - POS</Link>
          {groups.map(g => (
            <div key={g.label}>
              <div style={{ color: '#E8A84B', fontWeight: '700', fontSize: 11, letterSpacing: '0.08em', marginTop: 16, marginBottom: 4, paddingLeft: 12 }}>{g.label}</div>
              {g.links.map(l => (
                <Link key={l.href} href={l.href} onClick={() => setOpen(false)} style={linkStyle(pathname === l.href)}>{l.label}</Link>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}

      <nav className="bottom-nav">
        <Link href="/" style={bottomBtn(isToday)}><span style={{ fontSize: 18 }}>🏠</span>Today</Link>
        <Link href="/pos" style={bottomBtn(isSell)}><span style={{ fontSize: 18 }}>🛒</span>Sell</Link>
        <Link href="/products" style={bottomBtn(isStock)}><span style={{ fontSize: 18 }}>📦</span>Stock</Link>
        <Link href="/expenses" style={bottomBtn(isExpenses)}><span style={{ fontSize: 18 }}>💸</span>Expenses</Link>
        <button onClick={() => setOpen(true)} style={bottomBtn(isMore)}><span style={{ fontSize: 18 }}>☰</span>More</button>
      </nav>
    </>
  )
}