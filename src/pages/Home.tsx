import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Category, Product, Review } from '../lib/types'
import { backend } from '../lib/backend'
import { useShop } from '../lib/store'
import { useMeta } from '../lib/meta'
import { off, rs, src } from '../lib/util'
import { ProductCard } from '../components/ProductCard'
import { CardSkeletons, ErrorBox, Newsletter, Pic, Price, SeeAll, Stars, tilt } from '../components/ui'

function PhoneFinder({ products }: { products: Product[] }) {
  const nav = useNavigate()
  const [pick, setPick] = useState('')
  const [model, setModel] = useState('')
  const makes = useMemo(() => [...new Set(products.flatMap((p) => p.fits))], [products])
  const make = makes.length === 1 ? makes[0] : pick
  // A product for one make tells us which of the models belong to that make.
  const models = useMemo(() => [...new Set(products.filter((p) => p.fits.length === 1 && p.fits[0] === make).flatMap((p) => p.models))].sort((a, b) => b.localeCompare(a, 'en', { numeric: true })), [products, make])
  return (
    <form className="mt-8 max-w-lg rounded-2xl border border-white/20 bg-white/12 p-4 backdrop-blur-xl" onSubmit={(e) => {
      e.preventDefault()
      const hits = products.filter((p) => p.models.includes(model))
      nav(hits.length === 1 ? `/product/${hits[0].slug}` : `/shop?make=${encodeURIComponent(make)}${model ? `&model=${encodeURIComponent(model)}` : ''}`)
    }}>
      <p className="mb-3 font-semibold">Which phone do you have?</p>
      <div className={`grid gap-2 ${makes.length > 1 ? 'sm:grid-cols-[1fr_1fr_auto]' : 'grid-cols-[1fr_auto]'}`}>
        {makes.length > 1 && <select required aria-label="Phone make" className="input" value={make} onChange={(e) => { setPick(e.target.value); setModel('') }}><option value="">Make</option>{makes.map((m) => <option key={m}>{m}</option>)}</select>}
        <select aria-label="Phone model" required={makes.length < 2} className="input" value={model} disabled={!models.length} onChange={(e) => setModel(e.target.value)}><option value="">{makes.length > 1 ? 'Any model' : 'Choose your model'}</option>{models.map((m) => <option key={m}>{m}</option>)}</select>
        <button className="btn btn-hot">Show price</button>
      </div>
    </form>
  )
}

function Hero({ products }: { products: Product[] }) {
  const { settings, categories } = useShop()
  const img = useRef<HTMLDivElement>(null)
  return (
    <section className="overflow-hidden bg-petrol text-white" onPointerMove={(e) => {
      if (e.pointerType !== 'mouse' || !img.current) return
      img.current.style.transform = `translate(${(0.5 - e.clientX / innerWidth) * 26}px, ${(0.5 - e.clientY / innerHeight) * 16}px)`
    }}>
      <div className="wrap grid items-center gap-x-6 pb-12 pt-10 lg:min-h-[min(44rem,calc(100dvh-7rem))] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:py-8">
        <div className="relative z-10">
          <h1 className="text-[clamp(2.5rem,5.4vw,4.6rem)]">{settings.tagline}</h1>
          <p className="mt-5 max-w-md text-lg text-mist">DD panels from iPhone 13 Pro to 17 Pro Max, and Anker adapters. Order on WhatsApp and pay cash when it arrives.</p>
          <div className="mt-7 hidden flex-wrap gap-3 sm:flex"><Link to="/shop" className="btn btn-hot px-6 text-lg">Shop all</Link>{categories[0] && <Link to={`/shop/${categories[0].id}`} className="btn border-[1.5px] border-white/40 px-6 text-lg hover:border-white">{categories[0].name}</Link>}</div>
          <PhoneFinder products={products} />
        </div>
        <div ref={img} className="order-first -mx-6 -mb-4 -mt-6 transition-transform duration-500 ease-out sm:mx-0 lg:order-none lg:-mr-[max(2rem,calc((100vw-84rem)/2))] lg:my-0">
          <img src={src('/products/hero-m.webp')} srcSet={`${src('/products/hero-m.webp')} 1000w, ${src('/products/hero.webp')} 2000w`} sizes="(min-width: 1024px) 62vw, 100vw" width={2000} height={1460} fetchPriority="high"
            alt="Front and back of a phone display panel beside three wall adapters, one with a braided cable" className="w-full animate-[hero-in_.9s_cubic-bezier(.2,.8,.2,1)]" />
        </div>
      </div>
    </section>
  )
}

const Head = ({ title, note, children }: { title: string; note?: string; children?: ReactNode }) => (
  <div className="mb-7 flex items-end justify-between gap-4"><div><h2 className="text-[clamp(1.75rem,3.2vw,2.6rem)]">{title}</h2>{note && <p className="mt-2 max-w-xl text-mute">{note}</p>}</div>{children}</div>
)

const TILES = ['bg-sand text-night', 'bg-mist text-night', 'bg-field', 'bg-petrol text-white', 'bg-field', 'bg-mist text-night']
function Categories({ items }: { items: Category[] }) {
  if (items.length <= 3) return (
    <section className="wrap py-16 lg:py-24">
      <Head title="Shop by category"><SeeAll to="/shop">See everything</SeeAll></Head>
      <ul className={`grid gap-4 ${items.length === 2 ? 'md:grid-cols-[7fr_5fr]' : 'md:grid-cols-3'}`}>
        {items.map((c, i) => (
          <li key={c.id}><Link to={`/shop/${c.id}`} className={`group flex h-full items-end justify-between overflow-hidden rounded-3xl ${['bg-mist text-night', 'bg-sand text-night', 'bg-field'][i]}`}>
            <span className="wide shrink-0 self-start p-6 text-3xl lg:p-9 lg:text-5xl">{c.name}</span>
            {c.image && <img src={src(c.image.replace('-s.webp', '.webp'))} alt="" loading="lazy" width={820} height={820} className="-ml-24 mt-16 aspect-square w-[62%] max-w-96 object-contain transition-transform duration-500 ease-out group-hover:-translate-y-2 group-hover:scale-[1.03]" />}
          </Link></li>
        ))}
      </ul>
    </section>
  )
  return (
    <section className="wrap py-16 lg:py-24">
      <Head title="Shop by category"><SeeAll to="/shop">See everything</SeeAll></Head>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4">
        {items.map((c, i) => (
          <li key={c.id} className={i < 2 ? 'sm:max-lg:first:col-span-2 lg:col-span-2 lg:row-span-2' : ''}>
            <Link to={`/shop/${c.id}`} className={`group relative flex h-full min-h-44 flex-col overflow-hidden rounded-2xl ${TILES[i % TILES.length]}`}>
              <span className={`wide relative z-10 p-4 pb-0 ${i < 2 ? 'text-xl lg:p-6 lg:pb-0 lg:text-3xl' : 'text-[1.06rem]'}`}>{c.name}</span>
              <span className="relative mt-auto block flex-1">
                {c.image && <img src={src(i < 2 ? c.image.replace('-s.webp', '.webp') : c.image)} alt="" loading="lazy" width={420} height={420} className={`mx-auto aspect-square object-contain transition-transform duration-500 ease-out group-hover:-translate-y-1.5 group-hover:scale-105 ${i < 2 ? 'w-[88%]' : 'w-[92%] max-w-52'}`} />}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Three real steps, joined by one cable that draws itself as the section scrolls in. */
function HowItWorks() {
  const box = useRef<HTMLDivElement>(null)
  const line = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const draw = () => {
      const r = box.current!.getBoundingClientRect()
      const k = still ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.92 - r.top) / (innerHeight * 0.55)))
      line.current!.style.clipPath = `inset(-20px ${(1 - k) * 100}% -20px -20px)`
    }
    draw()
    addEventListener('scroll', draw, { passive: true })
    return () => removeEventListener('scroll', draw)
  }, [])
  const steps = [['Pick your items', 'Find your phone model and add what you need to the cart.'], ['Send it on WhatsApp', 'Checkout writes the whole order as a message. You press send.'], ['Pay at the door', 'Hand over cash when the parcel reaches you.']]
  return (
    <section className="bg-field py-16 lg:py-24">
      <div className="wrap" ref={box}>
        <h2 className="text-[clamp(1.75rem,3.2vw,2.6rem)]">How ordering works</h2>
        <div className="relative mt-10">
          <svg ref={line} aria-hidden viewBox="0 0 1200 90" preserveAspectRatio="none" className="hidden h-22 w-full overflow-visible md:block">
            <path d="M8 45 C140 45 170 8 260 8 S330 82 408 45 S520 45 600 60 S690 5 745 30 S760 85 815 45 S980 45 1060 45 L1192 45" fill="none" stroke="#ff7a2f" strokeWidth="9" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <ol className="grid gap-8 border-l-[6px] border-tang pl-6 md:mt-5 md:grid-cols-3 md:border-0 md:pl-0">
            {steps.map(([t, d]) => <li key={t}><h3 className="text-xl">{t}</h3><p className="mt-2 max-w-xs text-mute">{d}</p></li>)}
          </ol>
        </div>
      </div>
    </section>
  )
}

/** A price list you can read at a glance: one line per phone model. */
function ModelPrices({ products }: { products: Product[] }) {
  const rows = products.filter((p) => p.models.length === 1).sort((a, b) => b.models[0].localeCompare(a.models[0], 'en', { numeric: true })).slice(0, 12)
  if (rows.length < 4) return null
  return (
    <section className="wrap pb-16 lg:pb-24">
      <Head title="Find your model" note="Pro and Pro Max panels are different sizes, so pick the exact name of your phone." />
      <ul className="gap-x-14 border-t-2 border-ink md:columns-2 md:border-0">
        {rows.map((p) => (
          <li key={p.id} className="break-inside-avoid border-b border-line"><Link to={`/product/${p.slug}`} className="group flex items-center justify-between gap-3 py-2 transition-colors hover:bg-field">
            <span className="wide flex items-center gap-3 text-xl lg:text-2xl"><Pic img={p.images[0]} alt="" sizes="64px" className="size-16 shrink-0 transition-transform duration-300 group-hover:scale-110" />{p.models[0]}</span>
            <span className={`price shrink-0 pr-2 text-lg font-semibold ${p.stock === 0 ? 'text-mute line-through' : ''}`}>{rs(p.price)}</span>
          </Link></li>
        ))}
      </ul>
    </section>
  )
}

function Trending({ items }: { items: Product[] }) {
  const [lead, ...rest] = items
  return (
    <section className="wrap py-16 lg:py-24">
      <Head title="Trending accessories" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Link to={`/product/${lead.slug}`} className="tilt group block" {...tilt}>
          <div className="tilt-in relative flex h-full min-h-96 flex-col rounded-3xl bg-petrol p-6 text-white lg:p-8">
            <h3 className="relative z-10 max-w-sm text-3xl lg:text-4xl">{lead.name}</h3>
            <div className="relative z-10 mt-3 [&_s]:text-mist [&_.text-hot]:text-tang"><Price p={lead} /></div>
            <Pic img={lead.images[0]} alt="" sizes="(min-width:1024px) 45vw, 100vw" className="tilt-pop mx-auto mt-auto w-full max-w-md rounded-2xl" />
          </div>
        </Link>
        <ul className="grid gap-4">
          {rest.slice(0, 4).map((p) => (
            <li key={p.id}><Link to={`/product/${p.slug}`} className="group flex h-full items-center gap-5 rounded-2xl bg-field pr-5">
              <Pic img={p.images[0]} alt="" sizes="160px" className="size-32 shrink-0 rounded-2xl transition-transform duration-300 group-hover:scale-105 lg:size-40" />
              <div className="min-w-0"><h3 className="text-lg lg:text-xl">{p.name}</h3><div className="mt-1.5"><Price p={p} /></div></div>
            </Link></li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Reviews() {
  const [list, setList] = useState<Review[] | null>(null)
  useEffect(() => { backend.then((b) => b.listReviews()).then((r) => setList(r.slice(0, 6)), () => setList([])) }, [])
  if (!list) return null
  return (
    <section className="wrap py-16 lg:py-24">
      <Head title="Customer reviews" />
      {list.length ? (
        <ul className="grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-3">{list.map((r) => <li key={r.id} className="border-t-2 border-ink pt-4"><Stars n={r.rating} /><blockquote className="mt-2 text-lg">{r.text}</blockquote><p className="mt-3 text-mute">{r.name}, on {r.productName}</p></li>)}</ul>
      ) : (
        <p className="max-w-xl text-lg text-mute">No reviews yet. Bought something here? Open its page and <Link to="/shop" className="link text-ink">write the first one</Link>.</p>
      )}
    </section>
  )
}

export default function Home() {
  const { products, categories, status, reload, settings } = useShop()
  useMeta({
    title: 'iPhone panels and Anker adapters in Pakistan', image: src('/og.jpg'),
    jsonLd: { '@context': 'https://schema.org', '@type': 'Store', name: settings.name, url: location.origin, currenciesAccepted: 'PKR', paymentAccepted: 'Cash on delivery' },
  })
  const sets = useMemo(() => {
    const sold = products.filter((p) => p.sold > 0).sort((a, b) => b.sold - a.sold)
    return {
      sold, picks: (sold.length ? sold : products.filter((p) => p.featured).sort((a, b) => b.createdAt - a.createdAt)).slice(0, 4),
      fresh: [...products].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8),
      trend: products.filter((p) => p.trending).slice(0, 5),
      deals: products.filter((p) => off(p)).sort((a, b) => off(b) - off(a)).slice(0, 4),
      brands: [...new Set(products.map((p) => p.brand).filter(Boolean))],
    }
  }, [products])
  if (status === 'error') return <ErrorBox onRetry={reload} />
  const loading = status === 'loading'
  const grid = 'grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-5'
  return (
    <>
      <Hero products={products} />
      {categories.length > 0 && <Categories items={categories} />}
      {(loading || sets.picks.length > 0) && (
        <section className="wrap pb-16 lg:pb-24">
          <Head title="Best sellers" note={!loading && !sets.sold.length ? 'Showing the shop’s own picks until the first orders come in. After that, real sales decide this list.' : undefined}><SeeAll to="/shop?sort=best">See all</SeeAll></Head>
          <div className={grid}>{loading ? <CardSkeletons n={4} /> : sets.picks.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      )}
      <ModelPrices products={products} />
      <HowItWorks />
      {sets.trend.length > 1 && <Trending items={sets.trend} />}
      {sets.deals.length > 0 && (
        <section className="bg-tang py-16 text-night lg:py-20">
          <div className="wrap">
            <div className="mb-7 flex items-end justify-between gap-4"><h2 className="text-[clamp(2rem,4.6vw,3.6rem)]">Up to {off(sets.deals[0])}% off</h2><Link to="/shop?sale=1" className="btn bg-night text-white hover:bg-petrol">All offers</Link></div>
            <div className={`${grid} [&_.text-mute]:text-night/75 [&_.text-hot]:text-night`}>{sets.deals.map((p) => <ProductCard key={p.id} p={p} tone="bg-[#ffb387]" />)}</div>
          </div>
        </section>
      )}
      {sets.fresh.length > 0 && (
        <section className="py-16 lg:py-24">
          <div className="wrap"><Head title="New arrivals"><SeeAll to="/shop">See all</SeeAll></Head></div>
          <ul className="no-bar flex snap-x snap-mandatory scroll-px-[max(clamp(1rem,4vw,2.5rem),calc((100vw-84rem)/2+2.5rem))] gap-4 overflow-x-auto px-[max(clamp(1rem,4vw,2.5rem),calc((100vw-84rem)/2+2.5rem))]" tabIndex={0} aria-label="New arrivals, scrolls sideways">
            {sets.fresh.map((p) => <li key={p.id} className="w-[62vw] max-w-72 shrink-0 snap-start py-2"><ProductCard p={p} sizes="288px" /></li>)}
          </ul>
        </section>
      )}
      {sets.brands.length > 1 && (
        <section className="border-y border-line">
          <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-3 py-8"><h2 className="text-xl">Featured brands</h2>
            <ul className="flex flex-wrap gap-x-10 gap-y-2">{sets.brands.map((b) => <li key={b}><Link to={`/shop?brand=${encodeURIComponent(b)}`} className="wide inline-block py-1 text-2xl text-mute transition-colors hover:text-ink">{b}</Link></li>)}</ul></div>
        </section>
      )}
      <Reviews />
      <section className="bg-mist text-night"><div className="wrap flex flex-col justify-between gap-6 py-14 lg:flex-row lg:items-center"><div><h2 className="text-3xl lg:text-4xl">Hear about new stock first</h2><p className="mt-2">One email when new accessories or offers arrive.</p></div><Newsletter /></div></section>
    </>
  )
}
