'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

const card = { background: 'white', borderRadius: '16px', padding: '16px', border: '1px solid #DCECE7' } as const
const input = { width: '100%', padding: '11px', borderRadius: 10, border: '1px solid #DCECE7', fontSize: 14, boxSizing: 'border-box' as const }

export default function Business() {
  const [store, setStore] = useState<any>(null)
  const [userEmail, setUserEmail] = useState('')
  const [userName, setUserName] = useState('')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [vatNumber, setVatNumber] = useState('')
  const [email, setEmail] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedMsg, setSavedMsg] = useState('')

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserEmail(user.email || '')
      setUserName(user.user_metadata?.full_name || user.user_metadata?.name || '')
      const { data } = await supabase.from('stores').select('*').eq('owner_id', user.id).single()
      setStore(data)
      if (data) {
        setAddress(data.address || '')
        setPhone(data.phone || '')
        setVatNumber(data.vat_number || '')
        setEmail(data.email || user.email || '')
      }
    }
    load()
  }, [])

  async function saveDetails() {
    if (!store?.id) return alert('No store found yet. Create a store first.')
    setSaving(true); setSavedMsg('')
    const { error } = await supabase.from('stores').update({
      address: address.trim() || null,
      phone: phone.trim() || null,
      vat_number: vatNumber.trim() || null,
      email: email.trim() || null,
    }).eq('id', store.id)
    setSaving(false)
    if (error) { alert(error.message); return }
    setSavedMsg('Saved! This will show on receipts + POs.')
    setTimeout(() => setSavedMsg(''), 3000)
  }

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

      {/* SHOP DETAILS - for Receipts & POs */}
      <div style={{ ...card, marginTop: 12 }}>
        <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>Shop Details - for Receipts & POs</h3>
        <p style={{ color: '#64748b', fontSize: 13, margin: '0 0 12px' }}>These show on every receipt + PO. Fill them once.</p>

        <label style={{ fontSize: 13, fontWeight: '700', display: 'block', marginBottom: 8 }}>
          Address
          <input style={{ ...input, marginTop: 4 }} placeholder="e.g. 123 Independence Ave, Windhoek" value={address} onChange={e => setAddress(e.target.value)} />
        </label>

        <label style={{ fontSize: 13, fontWeight: '700', display: 'block', marginBottom: 8 }}>
          Phone
          <input style={{ ...input, marginTop: 4 }} placeholder="e.g. +264 81 123 4567" value={phone} onChange={e => setPhone(e.target.value)} />
        </label>

        <label style={{ fontSize: 13, fontWeight: '700', display: 'block', marginBottom: 8 }}>
          Shop Email
          <input style={{ ...input, marginTop: 4 }} placeholder="e.g. shop@email.com" value={email} onChange={e => setEmail(e.target.value)} />
        </label>

        <label style={{ fontSize: 13, fontWeight: '700', display: 'block', marginBottom: 12 }}>
          VAT / TIN Number <span style={{ fontWeight: '400', color: '#64748b' }}>(optional)</span>
          <input style={{ ...input, marginTop: 4 }} placeholder="e.g. VAT 123456" value={vatNumber} onChange={e => setVatNumber(e.target.value)} />
        </label>

        <button onClick={saveDetails} disabled={saving} style={{ width: '100%', padding: '13px', background: '#008080', color: 'white', border: 'none', borderRadius: 10, fontWeight: '800', fontSize: 14, cursor: 'pointer', opacity: saving ? 0.6 : 1 }}>
          {saving ? 'Saving...' : 'Save Shop Details'}
        </button>
        {savedMsg && <p style={{ color: '#008080', fontSize: 13, fontWeight: '700', margin: '8px 0 0', textAlign: 'center' }}>{savedMsg}</p>}

        {/* Live preview - so you see what receipt will look like */}
        <div style={{ background: '#F4EFE5', borderRadius: 10, padding: '12px', marginTop: 12, fontSize: 13, fontFamily: 'monospace' }}>
          <b style={{ fontFamily: 'sans-serif' }}>RECEIPT PREVIEW:</b><br />
          {store?.name || 'My Shop'}<br />
          {address || 'Your address will show here'}<br />
          Tel: {phone || 'Your phone'} {email ? `• ${email}` : ''}<br />
          {vatNumber && <>VAT No: {vatNumber}<br /></>}
        </div>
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
    </div>
  )
}