import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { SlidersHorizontal } from 'lucide-react'
import { useShop } from '../lib/store'
import { useMeta } from '../lib/meta'
import { matches, off } from '../lib/util'
import { ProductCard } from '../components/ProductCard'
import { CardSkeletons, ErrorBox, SearchInput, Sheet } from '../components/ui'

const SORTS = [['', 'Newest'], ['best', 'Best selling'], ['low', 'Lowest price'], ['high', 'Highest price']]
const FILTERS = ['q', 'make', 'model', 'brand', 'min', 'max', 'sale', 'stock']

export default function Shop() {
  const { category } = useParams()
  const { products, categories, status, reload } = useShop()
  const [sp, setSp] = useSearchParams()
  const [open, setOpen] = useState(false)
  const get = (k: string) => sp.get(k) ?? ''
  const set = (k: string, v: string) => setSp((p) => { v ? p.set(k, v) : p.delete(k); if (k === 'make') p.delete('model'); return p }, { replace: true })
  const cat = categories.find((c) => c.id === category)
  const inCat = useMemo(() => products.filter((p) => !category || p.category === category), [products, category])
  const brands = useMemo(() => [...new Set(inCat.map((p) => p.brand).filter(Boolean))].sort(), [inCat])
  const makes = useMemo(() => [...new Set(inCat.flatMap((p) => p.fits))], [inCat])

  const models = useMemo(() => [...new Set(inCat.filter((p) => !sp.get('make') || p.fits.includes(sp.get('make')!)).flatMap((p) => p.models))].sort((a, b) => b.localeCompare(a, 'en', { numeric: true })), [inCat, sp])

  const list = useMemo(() => {
    const g = (k: string) => sp.get(k) ?? ''
    const picked = g('brand').split(',').filter(Boolean)
    const min = Number(g('min')) || 0, max = Number(g('max')) || Infinity
    const out = inCat.filter((p) =>
      (!g('q') || matches(p, g('q'))) && (!g('make') || p.fits.includes(g('make'))) &&
      (!g('model') || p.models.includes(g('model')) || (!p.models.length && (!g('make') || p.fits.includes(g('make'))))) &&
      (!picked.length || picked.includes(p.brand)) && p.price >= min && p.price <= max && (!g('sale') || off(p) > 0) && (!g('stock') || p.stock !== 0))
    const by: Record<string, (a: typeof out[0], b: typeof out[0]) => number> = { '': (a, b) => b.createdAt - a.createdAt, best: (a, b) => b.sold - a.sold, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price }
    return out.sort(by[g('sort')] ?? by[''])
  }, [inCat, sp])

  const title = cat?.name ?? (get('model') ? `Made for ${get('model')}` : get('make') ? `Fits ${get('make')}` : get('sale') ? 'Offers' : 'All products')
  useMeta({ title: `${title} in Pakistan`, description: `${title}: compare prices in rupees, filter by phone model and order with cash on delivery.` })
  if (status === 'error') return <ErrorBox onRetry={reload} />
  const active = FILTERS.filter((k) => get(k)).length
  const picked = get('brand').split(',').filter(Boolean)
  const reset = () => setSp((p) => { FILTERS.forEach((k) => p.delete(k)); return p }, { replace: true })
  const legend = 'mb-2.5 text-lg font-semibold'

  const filters = (
    <div className="space-y-7">
      <SearchInput value={get('q')} onChange={(v) => set('q', v)} placeholder="Search in this list" aria-label="Search in this list" />
      {makes.length > 1 && <fieldset><legend className={legend}>Phone make</legend><div className="flex flex-wrap gap-2">{makes.map((m) => <button key={m} className="chip" aria-pressed={get('make') === m} onClick={() => set('make', get('make') === m ? '' : m)}>{m}</button>)}</div></fieldset>}
      {models.length > 1 && <label className="block"><span className={`block ${legend}`}>Phone model</span><select className="input" value={get('model')} onChange={(e) => set('model', e.target.value)}><option value="">Every model</option>{models.map((m) => <option key={m}>{m}</option>)}</select></label>}
      <fieldset><legend className={legend}>Price in rupees</legend><div className="grid grid-cols-2 gap-2">
        <input className="input" type="number" inputMode="numeric" min={0} step={100} placeholder="From" aria-label="Lowest price" value={get('min')} onChange={(e) => set('min', e.target.value)} />
        <input className="input" type="number" inputMode="numeric" min={0} step={100} placeholder="To" aria-label="Highest price" value={get('max')} onChange={(e) => set('max', e.target.value)} /></div></fieldset>
      {brands.length > 1 && <fieldset><legend className={legend}>Brand</legend>{brands.map((b) => <label key={b} className="flex min-h-10 cursor-pointer items-center gap-3"><input type="checkbox" className="size-5 accent-tang" checked={picked.includes(b)} onChange={(e) => set('brand', (e.target.checked ? [...picked, b] : picked.filter((x) => x !== b)).join(','))} />{b}</label>)}</fieldset>}
      <fieldset><legend className="sr-only">More</legend>{[['sale', 'On offer'], ['stock', 'Hide out of stock']].map(([k, l]) => <label key={k} className="flex min-h-10 cursor-pointer items-center gap-3"><input type="checkbox" className="size-5 accent-tang" checked={!!get(k)} onChange={(e) => set(k, e.target.checked ? '1' : '')} />{l}</label>)}</fieldset>
      {active > 0 && <button className="btn btn-line w-full" onClick={reset}>Clear filters</button>}
    </div>
  )
  return (
    <div className="wrap py-8 lg:py-12">
      <h1 className="text-[clamp(2rem,4.5vw,3.4rem)]">{title}</h1>
      <nav aria-label="Categories" className="no-bar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1">
        <Link to="/shop" className="chip" aria-current={!category ? 'page' : undefined}>All</Link>
        {categories.map((c) => <Link key={c.id} to={`/shop/${c.id}`} className="chip" aria-current={c.id === category ? 'page' : undefined}>{c.name}</Link>)}
      </nav>
      <div className="mt-8 grid gap-10 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="hidden lg:block" aria-label="Filters"><div className="sticky top-24">{filters}</div></aside>
        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-mute">{status === 'loading' ? 'Loading products' : `${list.length} ${list.length === 1 ? 'product' : 'products'}`}</p>
            <div className="flex gap-2">
              <button className="btn btn-line lg:hidden" onClick={() => setOpen(true)}><SlidersHorizontal size={18} />Filters{active > 0 && ` (${active})`}</button>
              <select className="input w-auto" aria-label="Sort products" value={get('sort')} onChange={(e) => set('sort', e.target.value)}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </div>
          </div>
          {status === 'loading' || list.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 xl:gap-x-5">{status === 'loading' ? <CardSkeletons n={9} /> : list.map((p) => <ProductCard key={p.id} p={p} sizes="(min-width:1024px) 22vw, (min-width:768px) 32vw, 50vw" />)}</div>
          ) : (
            <div className="rounded-3xl bg-field px-6 py-16 text-center"><h2 className="text-2xl">Nothing matches these filters</h2><p className="mt-2 text-mute">Widen the price range or remove a filter.</p><button className="btn btn-ink mt-5" onClick={reset}>Clear filters</button></div>
          )}
        </div>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title="Filters"><div className="flex-1 overflow-auto p-5">{filters}</div><div className="border-t border-line p-4"><button className="btn btn-hot w-full" onClick={() => setOpen(false)}>Show {list.length} products</button></div></Sheet>
    </div>
  )
}
