import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { holdsStock, type Order } from '../lib/types'
import { useShop } from '../lib/store'
import { rs } from '../lib/util'

const DAY = 86400_000
const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0)

export default function Dashboard({ orders }: { orders: Order[] | null }) {
  const { products } = useShop()
  const [days, setDays] = useState(30)
  const [at, setAt] = useState<number | null>(null)
  const d = useMemo(() => {
    const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - days + 1)
    const inRange = (orders ?? []).filter((o) => o.createdAt >= start.getTime())
    const real = inRange.filter((o) => holdsStock(o.status))
    const bars = Array.from({ length: days }, (_, i) => { const x = new Date(start); x.setDate(x.getDate() + i); return { t: x.getTime(), sum: 0, n: 0 } })
    real.forEach((o) => { const b = bars[Math.round((midnight(o.createdAt) - start.getTime()) / DAY)]; if (b) { b.sum += o.subtotal; b.n++ } })
    const top = new Map<string, { name: string; qty: number; sum: number }>()
    real.forEach((o) => o.items.forEach((i) => { const x = top.get(i.productId) ?? { name: i.name, qty: 0, sum: 0 }; x.qty += i.qty; x.sum += i.qty * i.price; top.set(i.productId, x) }))
    const sales = real.reduce((s, o) => s + o.subtotal, 0)
    return { inRange, real, bars, sales, max: Math.max(...bars.map((b) => b.sum), 1), top: [...top.values()].sort((a, b) => b.qty - a.qty).slice(0, 5) }
  }, [orders, days])
  const waiting = (orders ?? []).filter((o) => o.status === 'new').length
  const low = products.filter((p) => p.stock !== null && p.stock <= 5).sort((a, b) => a.stock! - b.stock!)
  const label = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  const hot = at === null ? null : d.bars[at]
  if (!orders) return <div className="skeleton h-96" aria-busy="true" />
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Dashboard</h1><select aria-label="Period" className="input w-auto" value={days} onChange={(e) => { setDays(+e.target.value); setAt(null) }}>{[7, 30, 90].map((n) => <option key={n} value={n}>Last {n} days</option>)}</select></div>
      {waiting > 0 && <Link to="/admin/orders" className="mb-5 flex items-center justify-between rounded-2xl bg-tang px-5 py-4 text-lg font-semibold text-night"><span>{waiting} {waiting === 1 ? 'order is' : 'orders are'} waiting for you to confirm</span><span className="underline">Open orders</span></Link>}
      <section className="rounded-3xl bg-petrol p-5 text-white lg:p-7">
        <div className="flex flex-wrap gap-x-12 gap-y-4">
          <div><p className="text-mist">Product sales, without delivery</p><p className="wide price text-4xl lg:text-5xl">{rs(d.sales)}</p></div>
          <div><p className="text-mist">Confirmed orders</p><p className="wide price text-2xl">{d.real.length}</p></div>
          <div><p className="text-mist">Average order</p><p className="wide price text-2xl">{d.real.length ? rs(d.sales / d.real.length) : 'None yet'}</p></div>
          <div><p className="text-mist">Cancelled</p><p className="wide price text-2xl">{d.inRange.filter((o) => o.status === 'cancelled').length}</p></div>
        </div>
        {d.real.length ? (
          <figure className="mt-7"><figcaption className="mb-2 min-h-6 text-mist" aria-live="polite">{hot ? `${label(hot.t)}: ${rs(hot.sum)} from ${hot.n} ${hot.n === 1 ? 'order' : 'orders'}` : `Sales per day. Highest day: ${rs(d.max)}`}</figcaption>
            <div className="flex h-44 items-end gap-[2px] border-b border-white/30" onPointerLeave={() => setAt(null)}>{d.bars.map((b, i) => <button key={b.t} aria-label={`${label(b.t)}: ${rs(b.sum)}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} className="flex h-full min-w-0 flex-1 cursor-default items-end"><span className={`block w-full rounded-t ${i === at ? 'bg-white' : 'bg-tang'}`} style={{ height: b.sum ? `${Math.max(2, (b.sum / d.max) * 100)}%` : 0 }} /></button>)}</div>
            <div className="mt-1.5 flex justify-between text-sm text-mist"><span>{label(d.bars[0].t)}</span><span>Today</span></div></figure>
        ) : <p className="mt-7 max-w-lg text-mist">No confirmed orders in this period. Sales appear here when you change an order from New to Confirmed.</p>}
      </section>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section><h2 className="mb-3 text-xl">Top products</h2>{d.top.length ? <ul className="divide-y divide-line border-y border-line">{d.top.map((t) => <li key={t.name} className="flex justify-between gap-4 py-3"><span>{t.name}</span><span className="price shrink-0 text-mute">{t.qty} sold, {rs(t.sum)}</span></li>)}</ul> : <p className="text-mute">Nothing sold in this period yet.</p>}</section>
        <section><h2 className="mb-3 text-xl">Running low</h2>{low.length ? <ul className="divide-y divide-line border-y border-line">{low.slice(0, 8).map((p) => <li key={p.id} className="flex justify-between gap-4 py-3"><span>{p.name}</span><span className={`price shrink-0 font-semibold ${p.stock ? '' : 'text-red-600 dark:text-red-400'}`}>{p.stock || 'None'} left</span></li>)}</ul> : <p className="text-mute">Products with 5 or fewer in stock appear here. Enter your stock counts in Products.</p>}</section>
      </div>
    </>
  )
}
