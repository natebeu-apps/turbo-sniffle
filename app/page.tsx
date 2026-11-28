'use client'
export const dynamic = 'force-dynamic'
import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

const teal = '#008080'
const dark = '#243B38'
const amber = '#E8A84B'
const bg = '#F4EFE5'

export default function ShapTrackLanding() {
  const router = useRouter()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace('/dashboard')
    })
  }, [router])

  const card = { background: 'white', borderRadius: 18, padding: 18, border: '1px solid #DCECE7' } as const

  return (
    <div style={{ background: bg, color: dark, fontFamily: 'system-ui, sans-serif' }}>
      {/* TOP BAR */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ fontSize: 22, fontWeight: '900' }}>Shap<span style={{ color: teal }}>Track</span></div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/login" style={{ padding: '10px 16px', borderRadius: 999, textDecoration: 'none', color: dark, fontWeight: '800', fontSize: 14 }}>Log in</Link>
          <Link href="/login" style={{ padding: '10px 18px', borderRadius: 999, background: teal, color: 'white', textDecoration: 'none', fontWeight: '800', fontSize: 14 }}>Start Free</Link>
        </div>
      </header>

      {/* HERO */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 16px 20px', textAlign: 'center' }}>
        <div style={{ display: 'inline-block', background: '#DCECE7', color: teal, padding: '6px 12px', borderRadius: 999, fontSize: 12, fontWeight: '800' }}>MADE IN NAMIBIA • FOR AFRICAN BUSINESSES</div>
        <h1 style={{ fontSize: 38, lineHeight: 1.1, margin: '16px 0 10px', fontWeight: '900' }}>
          Every sale counted.<br />Every business empowered.
        </h1>
        <p style={{ fontSize: 17, color: '#475569', maxWidth: 600, margin: '0 auto', lineHeight: 1.5 }}>
          ShapTrack helps informal traders, microbusinesses and small shops move from paper books to organised money - without complicated accounting.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 20 }}>
          <Link href="/login" style={{ background: teal, color: 'white', padding: '14px 24px', borderRadius: 999, fontWeight: '800', textDecoration: 'none', fontSize: 15 }}>Start Free - 30 Days</Link>
          <a href="https://wa.me/264812315687?text=Hi%20ShapTrack%2C%20I%20want%20to%20try%20it" target="_blank" style={{ background: 'white', color: dark, padding: '14px 24px', borderRadius: 999, fontWeight: '800', textDecoration: 'none', fontSize: 15, border: '1px solid #DCECE7' }}>💬 WhatsApp Us</a>
        </div>
        <p style={{ fontSize: 12, color: '#64748b', marginTop: 10 }}>No card needed • Works on your phone • Set up in 5 minutes</p>

        {/* PHONE MOCK */}
        <div style={{ maxWidth: 340, margin: '26px auto 0', background: dark, borderRadius: 24, padding: 16, color: 'white', textAlign: 'left', boxShadow: '0 20px 40px rgba(36,59,56,0.2)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#DCECE7' }}><span>Today</span><span>ShapTrack</span></div>
          <div style={{ fontSize: 28, fontWeight: '900', marginTop: 10 }}>N$ 2,450.00</div>
          <div style={{ fontSize: 12, color: '#DCECE7' }}>Today&apos;s Sales • 18 sales</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 14 }}>
            <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: 10 }}><div style={{ fontSize: 11, color: '#DCECE7' }}>PROFIT</div><b>N$ 890</b></div>
            <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: 10 }}><div style={{ fontSize: 11, color: '#DCECE7' }}>STOCK LOW</div><b>3 items</b></div>
          </div>
          <div style={{ background: teal, borderRadius: 12, padding: '12px', textAlign: 'center', fontWeight: '800', marginTop: 12 }}>+ New Sale - POS</div>
        </div>
      </section>

      {/* PAIN -> SOLUTION */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '20px 16px' }}>
        <div style={{ ...card, display: 'grid', gridTemplateColumns: '1fr', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 22 }}>Tired of guessing?</h2>
          <p style={{ margin: 0, color: '#475569', lineHeight: 1.6 }}>
            Many small businesses in Namibia lose money not because they don&apos;t sell - but because they don&apos;t track.
            Money in a paper book gets lost. Stock runs out without warning. At month-end, you don&apos;t know if you made profit or loss.
          </p>
          <p style={{ margin: 0, fontWeight: '700' }}>ShapTrack fixes that. Simple, in your language, on your phone.</p>
        </div>
      </section>

      {/* FEATURES */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '10px 16px' }}>
        <h2 style={{ fontSize: 22, textAlign: 'center' }}>Everything your shop needs. Nothing complicated.</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, marginTop: 14 }}>
          {[
            { e: '🛒', t: 'Point of Sale', d: 'Sell in seconds. Cash or card. Receipt ready to print or WhatsApp.' },
            { e: '📦', t: 'Stock Control', d: 'Know what you have. Get warned before you run out. Order in one tap.' },
            { e: '💸', t: 'Expenses', d: 'Record rent, stock, transport. See where your money really goes.' },
            { e: '📊', t: 'Profit Report', d: 'Sales - Expenses = Profit. Clear numbers, no accounting degree needed.' },
            { e: '👥', t: 'Customers & Shifts', d: 'Keep customer list. Track who worked when. Build a real business.' },
            { e: '📄', t: 'Receipts & POs', d: 'Professional receipts + purchase orders with your shop name, address & VAT.' },
          ].map(f => (
            <div key={f.t} style={card}>
              <div style={{ fontSize: 28 }}>{f.e}</div>
              <h3 style={{ margin: '8px 0 4px', fontSize: 16 }}>{f.t}</h3>
              <p style={{ margin: 0, color: '#64748b', fontSize: 14, lineHeight: 1.5 }}>{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '20px 16px' }}>
        <div style={{ ...card, background: dark, color: 'white' }}>
          <h2 style={{ margin: '0 0 14px', fontSize: 22 }}>Start in 3 steps</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <div><div style={{ fontSize: 28 }}>1️⃣</div><b>Sign up free</b><p style={{ color: '#DCECE7', fontSize: 14, margin: '4px 0 0' }}>Create your account in 1 minute. No card.</p></div>
            <div><div style={{ fontSize: 28 }}>2️⃣</div><b>Add your products</b><p style={{ color: '#DCECE7', fontSize: 14, margin: '4px 0 0' }}>Add what you sell + your prices. Done.</p></div>
            <div><div style={{ fontSize: 28 }}>3️⃣</div><b>Start selling</b><p style={{ color: '#DCECE7', fontSize: 14, margin: '4px 0 0' }}>Use POS. ShapTrack tracks sales, stock & profit for you.</p></div>
          </div>
        </div>
      </section>

      {/* WHO IS IT FOR */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '0 16px 20px' }}>
        <h2 style={{ fontSize: 22, textAlign: 'center' }}>Built for real Namibian businesses</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 12 }}>
          {['Tuck Shops', 'Car Wash', 'Salons & Barbers', 'Kapana / Food', 'Clothing Shops', 'Spaza Shops', 'Market Traders', 'Small Retail'].map(t => (
            <span key={t} style={{ background: 'white', border: '1px solid #DCECE7', padding: '8px 14px', borderRadius: 999, fontSize: 13, fontWeight: '700' }}>{t}</span>
          ))}
        </div>
        <p style={{ textAlign: 'center', color: '#64748b', fontSize: 14, marginTop: 12 }}>If you sell something, ShapTrack is for you.</p>
      </section>

      {/* PRICING */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '0 16px 20px' }}>
        <div style={{ ...card, textAlign: 'center', border: `2px solid ${teal}` }}>
          <div style={{ display: 'inline-block', background: amber, padding: '6px 12px', borderRadius: 999, fontSize: 12, fontWeight: '900' }}>30 DAYS FREE</div>
          <h2 style={{ fontSize: 26, margin: '12px 0 4px' }}>Try it free. Then N$199 / month.</h2>
          <p style={{ color: '#64748b', margin: '0 0 12px' }}>That&apos;s less than N$7 a day - less than one cold drink - to know exactly how your business is doing.</p>
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 auto 16px', maxWidth: 420, textAlign: 'left', fontSize: 14, lineHeight: 1.9 }}>
            <li>✅ Unlimited sales & products</li>
            <li>✅ Stock, Expenses & Profit Reports</li>
            <li>✅ Receipts & Purchase Orders</li>
            <li>✅ Works on phone, tablet & computer</li>
            <li>✅ WhatsApp support</li>
          </ul>
          <Link href="/login" style={{ display: 'inline-block', background: teal, color: 'white', padding: '14px 28px', borderRadius: 999, fontWeight: '800', textDecoration: 'none' }}>Start My 30-Day Free Trial</Link>
          <p style={{ fontSize: 12, color: '#64748b', marginTop: 10 }}>Cancel anytime. Your data stays yours.</p>
        </div>
      </section>

      {/* FAQ */}
      <section style={{ maxWidth: 700, margin: '0 auto', padding: '0 16px 30px' }}>
        <h2 style={{ textAlign: 'center', fontSize: 22 }}>Questions?</h2>
        {[
          ['Do I need accounting knowledge?', 'No. If you can use WhatsApp, you can use ShapTrack. We show you Profit = Sales - Expenses in plain numbers.'],
          ['Does it work without internet?', 'You need internet to log in and save. It works on any phone with data - no special device needed.'],
          ['Can I use it for more than one shop?', 'Yes. Each shop gets its own account. Start with one, grow when you are ready.'],
          ['What happens after 30 days?', 'You choose: continue for N$199/month, or your account pauses. We will remind you before it ends.'],
        ].map(([q, a]) => (
          <div key={q} style={{ ...card, marginTop: 10 }}>
            <b style={{ fontSize: 15 }}>{q}</b>
            <p style={{ margin: '6px 0 0', color: '#64748b', fontSize: 14, lineHeight: 1.5 }}>{a}</p>
          </div>
        ))}
      </section>

      {/* FOOTER */}
      <footer style={{ background: dark, color: 'white', padding: '20px 16px', textAlign: 'center' }}>
        <div style={{ fontSize: 20, fontWeight: '900' }}>Shap<span style={{ color: amber }}>Track</span></div>
        <p style={{ color: '#DCECE7', fontSize: 13, margin: '6px 0' }}>Every sale counted. Every business empowered.</p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 10 }}>
          <Link href="/login" style={{ color: 'white', fontSize: 14, fontWeight: '700' }}>Start Free</Link>
          <Link href="/login" style={{ color: 'white', fontSize: 14, fontWeight: '700' }}>Log in</Link>
          <a href="https://wa.me/264812315687" target="_blank" style={{ color: 'white', fontSize: 14, fontWeight: '700' }}>WhatsApp</a>
        </div>
        <p style={{ color: '#94a3b8', fontSize: 12, marginTop: 14 }}>© 2026 ShapTrack • Made in Namibia, for Africa</p>
      </footer>
    </div>
  )
}