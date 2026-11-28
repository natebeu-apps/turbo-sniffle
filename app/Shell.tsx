'use client'
import { usePathname } from 'next/navigation'
import MobileNav from './MobileNav'

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isPublicPage = pathname === '/' || pathname === '/login'

  // PUBLIC - sales page + login - NO sidebar/nav
  if (isPublicPage) {
    return (
      <div className="app-shell">
        <main className="main-content" style={{ marginLeft: 0, width: '100%', maxWidth: 'none', padding: 0 }}>{children}</main>
      </div>
    )
  }

  // APP - normal sidebar
  return (
    <div className="app-shell">
      <MobileNav />
      <main className="main-content">{children}</main>
    </div>
  )
}