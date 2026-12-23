import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import type { Product as P, Review } from '../lib/types'
import { backend } from '../lib/backend'
import { cap, useCart, useShop } from '../lib/store'
import { useMeta } from '../lib/meta'
import { day, errText, rs, src } from '../lib/util'
import { ProductCard } from '../components/ProductCard'
import { ErrorBox, Field, Pic, Price, Qty, Stars, Stock } from '../components/ui'
import NotFound from './NotFound'

function ReviewForm({ p }: { p: P }) {
  const [f, setF] = useState({ name: '', rating: 0, text: '' })
  const [msg, setMsg] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  if (state === 'done') return <p role="status" className="rounded-2xl bg-field p-5 font-semibold">Review sent. It appears here once the shop approves it.</p>
  return (
    <form className="space-y-4 rounded-2xl bg-field p-5" onSubmit={async (e) => {
      e.preventDefault()
      if (!f.rating) return setMsg('Choose a star rating.')
      setState('busy'); setMsg('')
      try { await (await backend).addReview({ productId: p.id, productName: p.name, name: f.name.trim(), rating: f.rating, text: f.text.trim() }); setState('done') } catch (x) { setMsg(errText(x)); setState('idle') }
    }}>
      <h3 className="text-xl">Write a review</h3>
      <fieldset><legend className="mb-1 font-semibold">Rating</legend><div className="flex">{[1, 2, 3, 4, 5].map((n) => <label key={n} className="cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-tang"><input type="radio" name="rating" className="sr-only" checked={f.rating === n} onChange={() => setF({ ...f, rating: n })} aria-label={`${n} stars`} /><span aria-hidden className={`block px-1 text-3xl ${n <= f.rating ? 'text-tang' : 'text-mute/50'}`}>★</span></label>)}</div></fieldset>
      <Field label="Your name">{(a) => <input {...a} required maxLength={60} className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</Field>
      <Field label="Your review">{(a) => <textarea {...a} required minLength={5} maxLength={800} rows={4} className="input" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />}</Field>
      {msg && <p role="alert" className="font-semibold text-red-600 dark:text-red-400">{msg}</p>}
      <button className="btn btn-ink" disabled={state === 'busy'}>{state === 'busy' ? 'Sending' : 'Send review'}</button>
    </form>
  )
}

function Detail({ p }: { p: P }) {
  const { products, categories, settings } = useShop()
  const { add, setOpen } = useCart()
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const [color, setColor] = useState(p.colors.find((c) => c.name === sp.get('color'))?.name ?? p.colors[0]?.name ?? '')
  const [shot, setShot] = useState(p.colors.find((c) => c.name === color)?.image ?? 0)
  const [qty, setQty] = useState(1)
  const [reviews, setReviews] = useState<Review[]>([])
  useEffect(() => { backend.then((b) => b.listReviews()).then((r) => setReviews(r.filter((x) => x.productId === p.id)), () => {}) }, [p.id])
  const cat = categories.find((c) => c.id === p.category)
  const related = useMemo(() => {
    // A part for one exact phone goes with that phone's other items, not with the same part for another phone.
    const score = (x: P) => (x.models.some((m) => p.models.includes(m)) ? 4 : 0) + ((x.category === p.category) === !p.models.length ? 2 : 0)
    return products.filter((x) => x.id !== p.id).sort((a, b) => score(b) - score(a)).slice(0, 4)
  }, [products, p])
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0
  useMeta({
    title: `${p.name}, ${rs(p.price)}`, description: `${p.name} for ${rs(p.price)}. ${p.description}`.slice(0, 158), image: src(p.images[0]?.url ?? '/og.jpg'),
    jsonLd: {
      '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description, brand: { '@type': 'Brand', name: p.brand }, image: p.images.map((i) => new URL(src(i.url), location.href).href),
      offers: { '@type': 'Offer', price: p.price, priceCurrency: 'PKR', url: location.href.split('?')[0], ...(p.stock === null ? {} : { availability: `https://schema.org/${p.stock ? 'InStock' : 'OutOfStock'}` }) },
      ...(reviews.length ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: avg.toFixed(1), reviewCount: reviews.length } } : {}),
    },
  })
  const gone = p.stock === 0
  const buy = (now: boolean) => { add(p, color, qty); now ? nav('/checkout') : setOpen(true) }
  const buttons = <><button className="btn btn-line flex-1 bg-bg" disabled={gone} onClick={() => buy(false)}>Add to cart</button><button className="btn btn-hot flex-1" disabled={gone} onClick={() => buy(true)}>Buy now</button></>
  return (
    <div className="wrap py-6 lg:py-10">
      <nav aria-label="Breadcrumb" className="mb-5 text-mute"><Link to="/shop" className="hover:text-ink">Shop</Link>{cat && <> / <Link to={`/shop/${cat.id}`} className="hover:text-ink">{cat.name}</Link></>}</nav>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="relative overflow-hidden rounded-3xl bg-field"><Pic key={shot} eager img={p.images[shot]} alt={`${p.name}${color ? ` in ${color}` : ''}`} sizes="(min-width:1024px) 55vw, 100vw" className="mx-auto aspect-square w-full animate-[rise_.3s_ease-out] lg:max-h-[72dvh]" />{p.sample && <span className="absolute left-4 top-4 rounded-md bg-bg/85 px-2.5 py-1 text-sm font-medium">Sample image</span>}</div>
          {p.images.length > 1 && <ul className="mt-3 flex gap-3 overflow-auto p-1">{p.images.map((im, i) => <li key={im.url}><button onClick={() => setShot(i)} aria-label={`Photo ${i + 1}`} aria-current={i === shot} className={`block size-20 overflow-hidden rounded-xl bg-field ${i === shot ? 'ring-2 ring-ink' : ''}`}><Pic img={im} alt="" sizes="80px" className="size-full" /></button></li>)}</ul>}
        </div>
        <div>
          <p className="text-mute">{p.brand}</p>
          <h1 className="mt-1 text-[clamp(1.9rem,3.4vw,2.9rem)]">{p.name}</h1>
          {reviews.length > 0 && <a href="#reviews" onClick={(e) => { e.preventDefault(); document.getElementById('reviews')?.scrollIntoView() }} className="mt-3 inline-flex gap-2"><Stars n={Math.round(avg)} />{avg.toFixed(1)} from {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</a>}
          <div className="mt-4"><Price p={p} big /></div>
          <p className="mt-2"><Stock p={p} /></p>
          {p.colors.length > 0 && (
            <fieldset className="mt-7"><legend className="mb-2.5"><b>Colour:</b> {color}</legend><div className="flex flex-wrap gap-2">{p.colors.map((c) => <button key={c.name} onClick={() => { setColor(c.name); setShot(c.image) }} aria-label={c.name} aria-pressed={c.name === color} className={`grid size-12 place-items-center rounded-full border-2 ${c.name === color ? 'border-ink' : 'border-transparent hover:border-line'}`}><span className="size-8 rounded-full border border-ink/20" style={{ background: c.hex }} /></button>)}</div></fieldset>
          )}
          <div className="mt-7 flex items-center gap-4"><Qty label="Quantity" value={qty} max={cap(p)} onChange={(n) => setQty(Math.max(1, n))} />{qty > 1 && <span className="price text-mute">{rs(p.price * qty)} in total</span>}</div>
          <div className="mt-5 hidden gap-3 md:flex">{buttons}</div>
          {p.fits.length > 0 && <section className="mt-9 border-t border-line pt-6"><h2 className="text-xl">Fits these phones</h2><p className="mt-2 text-mute">{p.fits.join(', ')}</p>{p.models.length > 0 && <ul className="mt-3 flex flex-wrap gap-2">{p.models.map((m) => <li key={m}><Link className="chip" to={`/shop?model=${encodeURIComponent(m)}`}>{m}</Link></li>)}</ul>}</section>}
          <section className="mt-7 border-t border-line pt-6"><h2 className="text-xl">About this product</h2><p className="mt-2 whitespace-pre-line text-mute">{p.description}</p></section>
          <section className="mt-7 border-t border-line pt-6"><h2 className="text-xl">Delivery and returns</h2><p className="mt-2 text-mute">{rs(settings.homeFee)} in {settings.homeCity}, {rs(settings.otherFee)} in other cities{settings.freeOver !== null && `, free from ${rs(settings.freeOver)}`}. Pay cash on delivery.</p><p className="mt-2 text-mute">{settings.returnsInfo || 'Ask us on WhatsApp about returns and warranty before you order.'}</p></section>
        </div>
      </div>
      <section id="reviews" className="mt-20"><h2 className="mb-6 text-3xl">Reviews</h2>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          {reviews.length ? <ul className="space-y-6">{reviews.map((r) => <li key={r.id} className="border-t border-line pt-5"><Stars n={r.rating} /><p className="mt-1.5 whitespace-pre-line">{r.text}</p><p className="mt-2 text-sm text-mute">{r.name}, {day(r.createdAt)}</p></li>)}</ul> : <p className="text-lg text-mute">No reviews for this product yet.</p>}
          <ReviewForm p={p} />
        </div></section>
      {related.length > 0 && <section className="mt-20"><h2 className="mb-6 text-3xl">You may also need</h2><div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">{related.map((x) => <ProductCard key={x.id} p={x} />)}</div></section>}
      <div className="glass fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t border-line p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] md:hidden">{buttons}</div>
    </div>
  )
}

export default function Product() {
  const { slug } = useParams()
  const { products, status, reload } = useShop()
  const p = products.find((x) => x.slug === slug)
  if (p) return <Detail key={p.id} p={p} />
  if (status === 'error') return <ErrorBox onRetry={reload} />
  if (status === 'loading') return <div className="wrap grid gap-10 py-10 lg:grid-cols-2" aria-busy="true"><div className="skeleton aspect-square" /><div className="space-y-4"><div className="skeleton h-12" /><div className="skeleton h-8 w-1/2" /><div className="skeleton h-40" /></div></div>
  return <NotFound what="This product is no longer in the shop" />
}
