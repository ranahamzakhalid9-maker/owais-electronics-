import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Banknote, MessageCircle } from 'lucide-react'
import type { Customer, Order } from '../lib/types'
import { backend } from '../lib/backend'
import { useCart, useCartView, useShop } from '../lib/store'
import { useMeta } from '../lib/meta'
import { deliveryFee, orderId, orderMessage, pkMobile, rs, src, waLink } from '../lib/util'
import { Field, Qty } from '../components/ui'

const DRAFT = 'taar-customer'
const CITIES = ['Islamabad', 'Rawalpindi', 'Lahore', 'Karachi', 'Faisalabad', 'Multan', 'Peshawar', 'Sialkot', 'Gujranwala', 'Hyderabad', 'Quetta', 'Abbottabad', 'Sargodha', 'Bahawalpur', 'Sukkur']
const blank: Customer = { name: '', phone: '', city: '', address: '', note: '' }

export default function Checkout() {
  useMeta({ title: 'Checkout', noindex: true })
  const { settings, status } = useShop()
  const { items, subtotal } = useCartView()
  const { setQty, clear } = useCart()
  const nav = useNavigate()
  const form = useRef<HTMLFormElement>(null)
  const [c, setC] = useState<Customer>(() => { try { return { ...blank, ...JSON.parse(localStorage.getItem(DRAFT) || '{}') } } catch { return blank } })
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  // One number per checkout, so pressing the button twice cannot make two orders.
  const id = useMemo(orderId, [])
  const fee = deliveryFee(settings, c.city, subtotal)
  const errors: Partial<Record<keyof Customer, string>> = {
    ...(c.name.trim().length < 2 && { name: 'Enter your name.' }),
    ...(!pkMobile(c.phone) && { phone: 'Enter a Pakistani mobile number, such as 0300 1234567.' }),
    ...(c.city.trim().length < 2 && { city: 'Enter your city.' }),
    ...(c.address.trim().length < 8 && { address: 'Enter your house, street and area so the rider can find you.' }),
  }
  const err = (k: keyof Customer) => (tried ? errors[k] : undefined)
  const on = (k: keyof Customer) => (e: { target: { value: string } }) => setC({ ...c, [k]: e.target.value })

  const place = async () => {
    setTried(true)
    if (Object.keys(errors).length) return void setTimeout(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    setBusy(true)
    const order: Order = {
      id, createdAt: Date.now(), status: 'new', payment: 'cod', subtotal, delivery: fee!, total: subtotal + fee!,
      customer: { name: c.name.trim(), phone: `+${pkMobile(c.phone)}`, city: c.city.trim(), address: c.address.trim(), note: c.note.trim() },
      items: items.map((i) => ({ productId: i.id, name: i.product.name, color: i.color, price: i.product.price, qty: i.qty, image: i.image.startsWith('data:') ? '' : i.image })),
    }
    // Save first, but never let a slow connection block the WhatsApp message: it carries the full order.
    const saved = await Promise.race([backend.then((b) => b.createOrder(order)).then(() => true), new Promise<boolean>((r) => setTimeout(() => r(false), 7000))]).catch((e) => { console.error(e); return false })
    const url = waLink(settings.whatsapp, orderMessage(order, settings.name))
    try { localStorage.setItem(DRAFT, JSON.stringify({ ...c, note: '' })) } catch { /* not remembered */ }
    try { window.open(url, '_blank', 'noopener') } catch { /* the next page has the button */ }
    nav('/order', { replace: true, state: { order, url, saved } })
    clear()
  }

  if (!items.length) return <div className="wrap py-28 text-center"><h1 className="text-4xl">{status === 'loading' ? 'Loading your cart' : 'Your cart is empty'}</h1>{status !== 'loading' && <Link to="/shop" className="btn btn-ink mt-7">Browse the shop</Link>}</div>
  return (
    <div className="wrap py-8 lg:py-12">
      <h1 className="text-[clamp(2rem,4.5vw,3.4rem)]">Checkout</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
        <form id="checkout" ref={form} noValidate className="space-y-5" onSubmit={(e) => { e.preventDefault(); if (!busy) place() }}>
          <h2 className="text-2xl">Where should it go?</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" error={err('name')}>{(a) => <input {...a} className="input" autoComplete="name" maxLength={80} value={c.name} onChange={on('name')} />}</Field>
            <Field label="Mobile number" error={err('phone')}>{(a) => <input {...a} className="input" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="0300 1234567" value={c.phone} onChange={on('phone')} />}</Field>
          </div>
          <Field label="City" error={err('city')}>{(a) => <><input {...a} className="input" list="cities" autoComplete="address-level2" maxLength={60} value={c.city} onChange={on('city')} /><datalist id="cities">{CITIES.map((x) => <option key={x} value={x} />)}</datalist></>}</Field>
          <Field label="Delivery address" error={err('address')} hint="House or flat, street, area, and a landmark if it helps">{(a) => <textarea {...a} className="input" rows={3} autoComplete="street-address" maxLength={400} value={c.address} onChange={on('address')} />}</Field>
          <Field label="Note for the shop (optional)">{(a) => <input {...a} className="input" maxLength={300} value={c.note} onChange={on('note')} />}</Field>
          <fieldset className="pt-3"><legend className="wide mb-3 text-2xl">Payment</legend>
            <label className="flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-ink p-4"><input type="radio" name="pay" defaultChecked className="size-5 accent-tang" /><Banknote /><span><b className="block">Cash on delivery</b><span className="text-mute">Pay the rider when your order arrives.</span></span></label></fieldset>
        </form>
        <aside className="h-fit rounded-3xl bg-field p-5 lg:sticky lg:top-24 lg:p-7" aria-label="Order summary">
          <h2 className="text-2xl">Your order</h2>
          <ul className="my-4 divide-y divide-line">{items.map((i) => (
            <li key={i.id + i.color} className="flex gap-3 py-4"><img src={src(i.image)} alt="" className="size-18 rounded-xl bg-bg object-cover" />
              <div className="min-w-0 flex-1"><p className="font-semibold leading-snug">{i.product.name}</p><p className="text-sm text-mute">{i.color && `${i.color}, `}{rs(i.product.price)} each</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><Qty label={`Quantity of ${i.product.name}`} value={i.qty} max={i.max} onChange={(n) => setQty(i.id, i.color, n)} /><span className="price font-semibold">{rs(i.product.price * i.qty)}</span></div></div></li>
          ))}</ul>
          <dl className="price space-y-2 border-t border-line pt-4">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{rs(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd>{fee === null ? <span className="text-mute">Enter your city</span> : fee ? rs(fee) : 'Free'}</dd></div>
            <div className="flex justify-between border-t border-line pt-3 text-2xl font-semibold"><dt>Total</dt><dd aria-live="polite">{rs(subtotal + (fee ?? 0))}</dd></div>
          </dl>
          <button form="checkout" className="btn btn-wa mt-5 min-h-14 w-full text-lg" disabled={busy}><MessageCircle size={22} />{busy ? 'Placing order' : 'Place order on WhatsApp'}</button>
          <p className="mt-3 text-center text-sm text-mute">WhatsApp opens with your order written out. Press send to finish.</p>
        </aside>
      </div>
    </div>
  )
}
