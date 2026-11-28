import './globals.css'
import Shell from './Shell'

export const metadata = {
  title: 'ShapTrack - Every sale counted. Every business empowered.',
  description: 'Simple business management for informal traders, microbusinesses and small shops in Namibia and Africa.',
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
        <Shell>{children}</Shell>
      </body>
    </html>
  )
}