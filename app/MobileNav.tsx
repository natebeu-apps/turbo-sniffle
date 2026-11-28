'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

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
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUserEmail(data.user?.email || null))
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      setUserEmail(session?.user?.email || null)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    setOpen(false)
    router.push('/login')
    router.refresh()
  }

  const linkStyle = (active: boolean) => ({ display: 'block', padding: '12px 14px', borderRadius: 10, background: active ? '#008080' : 'transparent', color: active ? 'white' : '#DCECE7', textDecoration: 'none', fontWeight: active ? '800' : '500', fontSize: 15 } as const)

  const isToday = pathname === '/' || pathname === '/reports/daily'
  const isSell = ['/pos', '/sales', '/shifts'].includes(pathname)
  const isStock = ['/products', '/orders', '/purchases'].includes(pathname)
  const isExpenses = pathname === '/expenses'
  const isMore = ['/reports/profit', '/business', '/customers'].includes(pathname)

  const bottomBtn = (active: boolean) => ({
    flex: '1 1 0',
    display: 'flex', flexDirection: 'column' as const,
    alignItems: 'center', justifyContent: 'center',
    gap: 2, textDecoration: 'none',
    color: active ? '#008080' : '#64748b',
    fontWeight: active ? '800' : '600', fontSize: 11,
    background: 'none', border: 'none', cursor: 'pointer',
    padding: '6px 0 2px', minWidth: 0, lineHeight: 1.2,
  } as const)

  return (
    <>
      <div className="mobile-topbar">
        <button onClick={() => setOpen(true)} className="menu-btn" aria-label="Open menu">☰ Menu</button>
        <b>My Shop</b>
        {userEmail ? (
          <button onClick={handleLogout} style={{ background: 'none', border: '1px solid #DCECE7', borderRadius: 999, padding: '6px 10px', fontSize: 12, fontWeight: '700', cursor: 'pointer' }}>Log out</button>
        ) : (
          <Link href="/login" style={{ background: '#008080', color: 'white', borderRadius: 999, padding: '6px 12px', fontSize: 12, fontWeight: '800', textDecoration: 'none' }}>Log in</Link>
        )}
      </div>

      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 12px 16px' }}>
          <div style={{ fontSize: 20, fontWeight: '800' }}>My Shop</div>
          <button onClick={() => setOpen(false)} className="close-btn" aria-label="Close menu">✕</button>
        </div>

        {userEmail && (
          <div style={{ margin: '0 12px 8px', padding: '10px 12px', background: 'rgba(255,255,255,0.08)', borderRadius: 10, fontSize: 13, color: '#DCECE7', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Logged in as<br /><b style={{ color: 'white' }}>{userEmail}</b>
          </div>
        )}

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

          <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.15)' }}>
            {userEmail ? (
              <button onClick={handleLogout} style={{ width: '100%', padding: '13px', borderRadius: 10, background: 'white', color: '#dc2626', fontWeight: '800', border: 'none', cursor: 'pointer', fontSize: 14 }}>Log out</button>
            ) : (
              <Link href="/login" onClick={() => setOpen(false)} style={{ display: 'block', padding: '13px', borderRadius: 10, background: 'white', color: '#008080', fontWeight: '800', textAlign: 'center', textDecoration: 'none' }}>Log in</Link>
            )}
          </div>
        </nav>
      </aside>
      {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}

      <nav className="bottom-nav bottom-nav-fixed">
        <Link href="/" style={bottomBtn(isToday)}><span style={{ fontSize: 20, lineHeight: 1 }}>🏠</span><span>Today</span></Link>
        <Link href="/pos" style={bottomBtn(isSell)}><span style={{ fontSize: 20, lineHeight: 1 }}>🛒</span><span>Sell</span></Link>
        <Link href="/products" style={bottomBtn(isStock)}><span style={{ fontSize: 20, lineHeight: 1 }}>📦</span><span>Stock</span></Link>
        <Link href="/expenses" style={bottomBtn(isExpenses)}><span style={{ fontSize: 20, lineHeight: 1 }}>💸</span><span>Expenses</span></Link>
        <button onClick={() => setOpen(true)} style={bottomBtn(isMore)}><span style={{ fontSize: 20, lineHeight: 1 }}>☰</span><span>More</span></button>
      </nav>

      <style>{`
        .bottom-nav-fixed {
          position: fixed; left: 0; right: 0; bottom: 0; z-index: 40;
          display: flex; justify-content: space-evenly; align-items: center;
          background: white; border-top: 1px solid #E2E8F0;
          padding: 6px 4px calc(6px + env(safe-area-inset-bottom));
          height: 64; box-shadow: 0 -2px 10px rgba(0,0,0,0.05);
        }
        /* DESKTOP: sidebar permanent, body shifts right, no overlap */
        @media (min-width: 900px) {
          body { padding-left: 260px !important; padding-bottom: 0 !important; }
          .bottom-nav-fixed { display: none !important; }
          .mobile-topbar { display: none !important; }
          .sidebar {
            transform: none !important;
            position: fixed !important;
            left: 0; top: 0; bottom: 0;
            width: 260px !important;
            height: 100vh !important;
            overflow-y: auto !important;
            z-index: 30;
          }
          .sidebar .close-btn { display: none !important; }
          .sidebar-backdrop { display: none !important; }
        }
        /* MOBILE: overlay sidebar, bottom bar visible */
        @media (max-width: 899px) {
          body { padding-bottom: 72px; padding-left: 0 !important; }
          .sidebar { overflow-y: auto; height: 100vh; }
        }
      `}</style>
    </>
  )
}