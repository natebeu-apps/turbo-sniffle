'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

const card = { background: 'white', borderRadius: '16px', padding: '16px', border: '1px solid #DCECE7' } as const

export default function Business() {
  const [store, setStore] = useState<any>(null)
  const [userEmail, setUserEmail] = useState('')
  const [userName, setUserName] = useState('')

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserEmail(user.email || '')
      setUserName(user.user_metadata?.full_name || user.user_metadata?.name || '')
      const { data } = await supabase.from('stores').select('*').eq('owner_id', user.id).single()
      setStore(data)
    }
    load()
  }, [])

  return (
    <div style={{ color: '#243B38' }}>
      <h1 style={{ fontSize: 22, margin: 0 }}>Business</h1>
      <p style={{ color: '#64748b', margin: '4px 0 0', fontSize: 13 }}>Your shop profile</p>

      <div style={{ ...card, marginTop: 14 }}>
        <small style={{ color: '#64748b', fontWeight: '700', fontSize: 12 }}>STORE</small>
        <h2 style={{ margin: '4px 0', fontSize: 20 }}>{store?.name || 'My Shop'}</h2>
        <p style={{ color: '#64748b', fontSize: 14, margin: '4px 0' }}>Owner: {userName || '—'}</p>
        <p style={{ color: '#64748b', fontSize: 14, margin: 0 }}>Email: {userEmail}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 12 }}>
        <Link href="/customers" style={{ ...card, textDecoration: 'none', color: '#243B38', textAlign: 'center' }}>
          <div style={{ fontSize: 24 }}>👥</div><b style={{ fontSize: 14 }}>Customers</b><div style={{ color: '#64748b', fontSize: 12 }}>View customers</div>
        </Link>
        <Link href="/shifts" style={{ ...card, textDecoration: 'none', color: '#243B38', textAlign: 'center' }}>
          <div style={{ fontSize: 24 }}>🕒</div><b style={{ fontSize: 14 }}>Shifts</b><div style={{ color: '#64748b', fontSize: 12 }}>Staff shifts</div>
        </Link>
        <Link href="/reports/profit" style={{ ...card, textDecoration: 'none', color: '#243B38', textAlign: 'center' }}>
          <div style={{ fontSize: 24 }}>📊</div><b style={{ fontSize: 14 }}>Reports</b><div style={{ color: '#64748b', fontSize: 12 }}>Profit report</div>
        </Link>
        <Link href="/products" style={{ ...card, textDecoration: 'none', color: '#243B38', textAlign: 'center' }}>
          <div style={{ fontSize: 24 }}>📦</div><b style={{ fontSize: 14 }}>Stock</b><div style={{ color: '#64748b', fontSize: 12 }}>Manage products</div>
        </Link>
      </div>

      <div style={{ ...card, marginTop: 12 }}>
        <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>Settings coming soon</h3>
        <p style={{ color: '#64748b', fontSize: 14, margin: 0 }}>Currency, receipt, and shop details will live here.</p>
      </div>
    </div>
  )
}