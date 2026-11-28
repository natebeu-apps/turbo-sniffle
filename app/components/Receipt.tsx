'use client'
export default function Receipt({ sale, store, cashier }: any) {
  const items = sale.items || []
  const subtotal = Number(sale.total || 0) / 1.15
  const vat = Number(sale.total || 0) - subtotal
  return (
    <div id="receipt" style={{ background: 'white', color: '#111', padding: 20, maxWidth: 380, margin: '0 auto', fontFamily: 'monospace', fontSize: 13 }}>
      <div style={{ textAlign: 'center' }}>
        <h2 style={{ margin: 0, fontFamily: 'sans-serif' }}>{store?.name || 'My Shop'}</h2>
        <div>{store?.address || ''}</div>
        <div>Tel: {store?.phone || ''} {store?.email ? `• ${store.email}` : ''}</div>
        {store?.vat_number && <div>VAT No: {store.vat_number}</div>}
        <div>--------------------------------</div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Receipt:</span><b>INV-{String(sale.id).slice(0, 8).toUpperCase()}</b></div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Date:</span><span>{new Date(sale.created_at).toLocaleString()}</span></div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Cashier:</span><span>{cashier || 'Owner'}</span></div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Payment:</span><span>{sale.payment_method || 'Cash'}</span></div>
      <div>--------------------------------</div>
      {items.map((it: any, i: number) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
          <span>{it.name} x{it.quantity}</span>
          <span>N${(Number(it.price) * Number(it.quantity)).toFixed(2)}</span>
        </div>
      ))}
      <div>--------------------------------</div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal (ex VAT)</span><span>N${subtotal.toFixed(2)}</span></div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>VAT 15%</span><span>N${vat.toFixed(2)}</span></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '800', fontSize: 15, marginTop: 6 }}><span>TOTAL</span><span>N${Number(sale.total).toFixed(2)}</span></div>
      <div style={{ textAlign: 'center', marginTop: 14, fontFamily: 'sans-serif' }}>
        <div>Thank you for shopping with us!</div>
        <div style={{ fontSize: 11, color: '#666', marginTop: 4 }}>Goods sold are not refundable without this receipt</div>
      </div>
    </div>
  )
}