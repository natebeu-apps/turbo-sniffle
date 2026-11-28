import './globals.css'
import MobileNav from './MobileNav'

export const metadata = {
  title: 'My Shop',
  description: 'Shop POS',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <MobileNav />
          <main className="main-content">{children}</main>
        </div>
      </body>
    </html>
  )
}