import { useState } from 'react'
import { STATUSES, type Order, type Status } from '../lib/types'
import { backend } from '../lib/backend'
import { toast, useShop } from '../lib/store'
import { errText, rs, waLink, when } from '../lib/util'
import { SearchInput } from '../components/ui'

const NAME: Record<Status, string> = { new: 'New', confirmed: 'Confirmed', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' }
const TONE: Record<Status, string> = { new: 'bg-tang text-night', confirmed: 'bg-mist text-night', packed: 'bg-mist text-night', shipped: 'bg-mist text-night', delivered: 'bg-emerald-700 text-white', cancelled: 'bg-field text-mute' }

function Row({ o, reload }: { o: Order; reload: () => Promise<void> }) {
  const { products, settings, reload: refresh } = useShop()
  const [busy, setBusy] = useState(false)
  const c = o.customer
  // Orders come from the shopper's browser, so compare every price with the catalogue before trusting it.
  const odd = o.items.filter((i) => { const p = products.find((x) => x.id === i.productId); return !p || p.price !== i.price })
  const sum = o.items.reduce((s, i) => s + i.price * i.qty, 0)
  const change = async (next: Status) => {
    setBusy(true)
    try { await (await backend).setOrderStatus(o.id, next); await reload(); await refresh(); toast(`Order ${o.id} is now ${NAME[next].toLowerCase()}`) } catch (e) { toast(errText(e), true) }
    setBusy(false)
  }
  return (
    <details className="group rounded-2xl border border-line open:bg-field/50">
      <summary className="flex cursor-pointer flex-wrap items-center gap-x-5 gap-y-1 p-4">
        <span className={`rounded-md px-2.5 py-0.5 text-sm font-semibold ${TONE[o.status]}`}>{NAME[o.status]}</span><b>{c.name}</b><span className="text-mute">{c.city}</span><span className="text-sm text-mute">{when(o.createdAt)}</span><span className="price ml-auto font-semibold">{rs(o.total)}</span>
      </summary>
      <div className="grid gap-6 border-t border-line p-4 md:grid-cols-2">
        <div>
          <p className="text-sm text-mute">Order {o.id}</p>
          <ul className="mt-2 divide-y divide-line">{o.items.map((i) => <li key={i.productId + i.color} className="flex justify-between gap-3 py-2"><span>{i.qty} x {i.name}{i.color && ` (${i.color})`}</span><span className="price">{rs(i.price * i.qty)}</span></li>)}</ul>
          <p className="price mt-2 flex justify-between border-t border-line pt-2 text-mute"><span>Delivery</span><span>{o.delivery ? rs(o.delivery) : 'Free'}</span></p><p className="price flex justify-between font-semibold"><span>To collect in cash</span><span>{rs(o.total)}</span></p>
          {(odd.length > 0 || sum !== o.subtotal) && <p className="mt-3 rounded-xl bg-tang p-3 font-medium text-night">Check the price before you confirm. {odd.length ? `Not the same as your catalogue now: ${odd.map((i) => i.name).join(', ')}.` : 'The items do not add up to the subtotal.'}</p>}
        </div>
        <div className="space-y-3">
          <p><a className="link font-semibold" href={`tel:${c.phone}`}>{c.phone}</a><br />{c.address}, {c.city}{c.note && <><br /><span className="text-mute">Note: {c.note}</span></>}</p>
          <label className="block"><span className="mb-1.5 block font-semibold">Status</span><select className="input" value={o.status} disabled={busy} onChange={(e) => change(e.target.value as Status)}>{STATUSES.map((s) => <option key={s} value={s}>{NAME[s]}</option>)}</select></label>
          <p className="text-sm text-mute">Confirming takes the items out of stock. Cancelling puts them back.</p>
          <a className="btn btn-wa w-full" target="_blank" rel="noopener" href={waLink(c.phone, `Assalam o Alaikum ${c.name}, your ${settings.name} order ${o.id} (${rs(o.total)}, cash on delivery) is ${o.status === 'new' ? 'received' : o.status}.`)}>Message customer on WhatsApp</a>
        </div>
      </div>
    </details>
  )
}

export default function Orders({ orders, reload }: { orders: Order[] | null; reload: () => Promise<void> }) {
  const [tab, setTab] = useState<Status | 'all'>('all')
  const [q, setQ] = useState('')
  if (!orders) return <div className="skeleton h-96" aria-busy="true" />
  const t = q.trim().toLowerCase()
  const list = orders.filter((o) => (tab === 'all' || o.status === tab) && (!t || [o.id, o.customer.name, o.customer.phone, o.customer.city].join(' ').toLowerCase().includes(t.replace(/^0(?=3)/, ''))))
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Orders</h1><button className="btn btn-line" onClick={reload}>Check for new orders</button></div>
      <div className="mb-4 max-w-md"><SearchInput value={q} onChange={setQ} placeholder="Name, phone, city or order number" aria-label="Search orders" /></div>
      <div className="no-bar mb-5 flex gap-2 overflow-x-auto">{(['all', ...STATUSES] as const).map((s) => <button key={s} className="chip" aria-pressed={tab === s} onClick={() => setTab(s)}>{s === 'all' ? 'All' : NAME[s]} {s === 'all' ? orders.length : orders.filter((o) => o.status === s).length}</button>)}</div>
      {list.length ? <div className="space-y-3">{list.map((o) => <Row key={o.id} o={o} reload={reload} />)}</div> : <p className="rounded-3xl bg-field px-6 py-14 text-center text-lg text-mute">{orders.length ? 'No orders match.' : 'No orders yet. Place a test order from the shop to see how it arrives here.'}</p>}
    </>
  )
}
