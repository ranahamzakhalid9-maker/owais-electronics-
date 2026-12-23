import { useCallback, useEffect, useState } from 'react'
import { ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react'
import type { Img, Product } from '../lib/types'
import { backend, isDemo } from '../lib/backend'
import { starterCategories, starterProducts, slugify } from '../lib/defaults'
import { toast, useShop } from '../lib/store'
import { errText, matches, off, rs, src } from '../lib/util'
import { Field, SearchInput, Sheet } from '../components/ui'

const MAKES = ['iPhone', 'Samsung', 'Oppo', 'Vivo', 'Xiaomi', 'Infinix', 'Tecno', 'Realme', 'OnePlus', 'Google Pixel']
const empty = (category: string): Product => ({ id: crypto.randomUUID(), slug: '', name: '', category, brand: '', price: 0, compareAt: null, description: '', images: [], colors: [], fits: [], models: [], stock: null, sold: 0, featured: false, trending: false, active: true, createdAt: Date.now() })
const num = (s: string) => (s === '' ? null : Math.max(0, Math.round(Number(s) || 0)))

function Editor({ start, all, onClose, onSaved }: { start: Product; all: Product[]; onClose: () => void; onSaved: () => Promise<void> }) {
  const { categories } = useShop()
  const isNew = !all.some((p) => p.id === start.id)
  const [p, setP] = useState(start)
  const [was, setWas] = useState(String(start.compareAt ?? start.price ?? ''))
  const [now, setNow] = useState(start.compareAt ? String(start.price) : '')
  const [models, setModels] = useState(start.models.join(', '))
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState('')
  const up = (x: Partial<Product>) => setP((o) => ({ ...o, ...x }))
  const pct = Number(was) > Number(now) && Number(now) > 0 ? Math.round((1 - Number(now) / Number(was)) * 100) : 0

  const upload = async (files: FileList | null) => {
    if (!files?.length) return
    setMsg('')
    const list = [...files]
    for (const [i, f] of list.entries()) {
      setBusy(`Uploading photo ${i + 1} of ${list.length}`)
      try { const im: Img = await (await backend).uploadImage(f); setP((o) => ({ ...o, images: [...o.images, im] })) } catch (e) { setMsg(`${f.name}: ${errText(e)}`) }
    }
    setBusy('')
  }
  const dropImage = (i: number) => up({ images: p.images.filter((_, k) => k !== i), colors: p.colors.map((c) => ({ ...c, image: c.image === i ? 0 : c.image > i ? c.image - 1 : c.image })) })
  const save = async () => {
    const w = num(was) ?? 0, n = num(now)
    const bad = !p.name.trim() ? 'Enter a product name.' : !p.category ? 'Choose a category.' : !w ? 'Enter the price.' : n !== null && n >= w ? 'The discounted price must be lower than the original price.' : n === 0 ? 'The discounted price cannot be 0. Leave it empty for no discount.' : p.colors.some((c) => !c.name.trim()) ? 'Name every colour, or remove it.' : new Set(p.colors.map((c) => c.name.trim())).size < p.colors.length ? 'Two colours have the same name.' : ''
    if (bad) return setMsg(bad)
    // Links stay the same after a rename, so links already shared on WhatsApp keep working.
    let slug = p.slug || slugify(p.name) || p.id.slice(0, 8)
    if (!p.slug) for (let k = 2, base = slug; all.some((x) => x.slug === slug && x.id !== p.id); k++) slug = `${base}-${k}`
    setBusy('Saving'); setMsg('')
    try {
      const { sample, ...rest } = p
      // The "sample image" note goes once every bundled picture has been replaced.
      const still = sample && p.images.some((i) => i.url.startsWith('/products/')) ? { sample } : {}
      await (await backend).saveProduct({ ...rest, ...still, slug, name: p.name.trim(), brand: p.brand.trim(), description: p.description.trim(), price: n ?? w, compareAt: n === null ? null : w, colors: p.colors.map((c) => ({ ...c, name: c.name.trim() })), models: models.split(/[,\n]/).map((m) => m.trim()).filter(Boolean) })
      await onSaved(); toast('Product saved'); onClose()
    } catch (e) { setMsg(errText(e)); setBusy('') }
  }
  return (
    <>
      <form id="pe" className="space-y-6 overflow-auto p-5" noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
        <fieldset><legend className="mb-2 font-semibold">Photos</legend>
          <div className="flex flex-wrap gap-3">
            {p.images.map((im, i) => <div key={im.url} className="relative"><img src={src(im.thumb)} alt={`Photo ${i + 1}`} className="size-24 rounded-xl bg-field object-cover" /><button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => dropImage(i)} className="absolute -right-2 -top-2 grid size-8 place-items-center rounded-full bg-ink text-bg"><X size={16} /></button><span className="block text-center text-sm text-mute">{i ? i + 1 : 'Main'}</span></div>)}
            <label className="grid size-24 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line text-mute hover:border-ink has-focus-visible:border-tang"><ImagePlus /><span className="sr-only">Add photos</span><input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { upload(e.target.files); e.target.value = '' }} /></label>
          </div></fieldset>
        <Field label="Product name">{(a) => <input {...a} className="input" maxLength={120} value={p.name} onChange={(e) => up({ name: e.target.value })} />}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category">{(a) => <select {...a} className="input" value={p.category} onChange={(e) => up({ category: e.target.value })}><option value="">Choose</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</Field>
          <Field label="Brand">{(a) => <><input {...a} className="input" list="brands" maxLength={60} value={p.brand} onChange={(e) => up({ brand: e.target.value })} /><datalist id="brands">{[...new Set(all.map((x) => x.brand))].map((b) => <option key={b} value={b} />)}</datalist></>}</Field>
          <Field label="Original price (Rs)">{(a) => <input {...a} className="input" type="number" min={0} inputMode="numeric" value={was} onChange={(e) => setWas(e.target.value)} />}</Field>
          <Field label="Discounted price (Rs)" hint={pct ? `Shoppers see ${pct}% off` : 'Leave empty for no discount'}>{(a) => <input {...a} className="input" type="number" min={0} inputMode="numeric" value={now} onChange={(e) => setNow(e.target.value)} />}</Field>
          <Field label="Stock" hint="Leave empty if you do not count stock">{(a) => <input {...a} className="input" type="number" min={0} inputMode="numeric" value={p.stock ?? ''} onChange={(e) => up({ stock: num(e.target.value) })} />}</Field>
        </div>
        <Field label="Description" hint="Material, wattage or capacity, what is in the box, warranty">{(a) => <textarea {...a} rows={4} className="input" maxLength={3000} value={p.description} onChange={(e) => up({ description: e.target.value })} />}</Field>
        <fieldset><legend className="mb-2 font-semibold">Colours</legend><div className="space-y-2">{p.colors.map((c, i) => { const set = (x: object) => up({ colors: p.colors.map((y, k) => (k === i ? { ...y, ...x } : y)) }); return (
          <div key={i} className="flex gap-2"><input type="color" aria-label="Colour" className="h-12 w-12 shrink-0 cursor-pointer rounded-lg border border-line bg-surface p-1" value={c.hex} onChange={(e) => set({ hex: e.target.value })} /><input className="input" aria-label="Colour name" placeholder="Black" maxLength={30} value={c.name} onChange={(e) => set({ name: e.target.value })} /><select className="input w-auto" aria-label="Photo for this colour" value={c.image} onChange={(e) => set({ image: +e.target.value })}>{(p.images.length ? p.images : [0]).map((_, k) => <option key={k} value={k}>Photo {k + 1}</option>)}</select><button type="button" aria-label="Remove colour" className="grid size-12 shrink-0 place-items-center rounded-lg hover:bg-field" onClick={() => up({ colors: p.colors.filter((_, k) => k !== i) })}><X size={18} /></button></div>) })}</div>
          <button type="button" className="btn btn-line mt-2" onClick={() => up({ colors: [...p.colors, { name: '', hex: '#222222', image: 0 }] })}><Plus size={17} />Add colour</button></fieldset>
        <fieldset><legend className="mb-2 font-semibold">Fits which phones?</legend><div className="flex flex-wrap gap-2">{[...new Set([...MAKES, ...p.fits])].map((m) => <button type="button" key={m} className="chip" aria-pressed={p.fits.includes(m)} onClick={() => up({ fits: p.fits.includes(m) ? p.fits.filter((x) => x !== m) : [...p.fits, m] })}>{m}</button>)}</div></fieldset>
        <Field label="Exact models" hint="Separate with commas. Leave empty if it fits every model of the makes above.">{(a) => <textarea {...a} rows={2} className="input" placeholder="iPhone 15, iPhone 15 Pro" value={models} onChange={(e) => setModels(e.target.value)} />}</Field>
        <fieldset className="space-y-1"><legend className="mb-1 font-semibold">Where it shows</legend>{([['active', 'Visible in the shop'], ['featured', 'Shop pick on the homepage'], ['trending', 'Trending on the homepage']] as const).map(([k, l]) => <label key={k} className="flex min-h-10 cursor-pointer items-center gap-3"><input type="checkbox" className="size-5 accent-tang" checked={p[k]} onChange={(e) => up({ [k]: e.target.checked })} />{l}</label>)}</fieldset>
      </form>
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line p-4">{msg && <p role="alert" className="mr-auto font-semibold text-red-600 dark:text-red-400">{msg}</p>}<button className="btn btn-line" onClick={onClose}>Cancel</button><button form="pe" className="btn btn-hot" disabled={!!busy}>{busy || (isNew ? 'Add product' : 'Save changes')}</button></div>
    </>
  )
}

export default function Products() {
  const { categories, reload } = useShop()
  const [list, setList] = useState<Product[] | null>(null)
  const [err, setErr] = useState('')
  const [edit, setEdit] = useState<Product | null>(null)
  const [del, setDel] = useState<Product | null>(null)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [sel, setSel] = useState<string[]>([])
  const [pct, setPct] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => { try { setList((await (await backend).listProducts(true)).sort((a, b) => b.createdAt - a.createdAt)); setErr('') } catch (e) { setErr(errText(e)) } }, [])
  useEffect(() => { load() }, [load])
  const refresh = async () => { await load(); await reload() }
  const run = async (what: () => Promise<void>, done: string) => { setBusy(true); try { await what(); await refresh(); toast(done) } catch (e) { toast(errText(e), true) } setBusy(false) }
  const bulk = (percent: number) => run(async () => {
    const b = await backend
    for (const p of list!.filter((x) => sel.includes(x.id))) {
      const full = p.compareAt ?? p.price
      await b.saveProduct(percent ? { ...p, compareAt: full, price: Math.max(1, Math.round((full * (1 - percent / 100)) / 10) * 10) } : { ...p, price: full, compareAt: null })
    }
    setSel([]); setPct('')
  }, percent ? `${percent}% discount applied` : 'Discount removed')
  if (err) return <p role="alert">{err} <button className="link" onClick={load}>Try again</button></p>
  if (!list) return <div className="skeleton h-96" aria-busy="true" />
  const view = list.filter((p) => (!cat || p.category === cat) && (!q.trim() || matches(p, q)))
  const pc = Number(pct)
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Products</h1><button className="btn btn-hot" onClick={() => setEdit(empty(cat))}><Plus size={19} />Add product</button></div>
      <div className="mb-4 flex flex-wrap gap-3"><div className="min-w-60 max-w-md flex-1"><SearchInput value={q} onChange={setQ} placeholder="Name, brand or phone model" aria-label="Search products" /></div><select className="input w-auto" aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      {sel.length > 0 && <div className="sticky top-2 z-20 mb-4 flex flex-wrap items-center gap-3 rounded-2xl bg-ink p-3 pl-5 text-bg"><b>{sel.length} selected</b><input className="input w-28" type="number" min={1} max={90} placeholder="% off" aria-label="Discount percent" value={pct} onChange={(e) => setPct(e.target.value)} /><button className="btn btn-hot" disabled={busy || !(pc >= 1 && pc <= 90)} onClick={() => bulk(pc)}>Apply discount</button><button className="btn underline" disabled={busy} onClick={() => bulk(0)}>Remove discount</button><button className="btn ml-auto" onClick={() => setSel([])}>Clear selection</button></div>}
      {!list.length ? (
        <div className="rounded-3xl bg-field px-6 py-14 text-center"><h2 className="text-2xl">Your catalogue is empty</h2><p className="mt-2 text-mute">Add your first product, or load the starter list (DD panels and Anker adapters).</p>{!isDemo && <button className="btn btn-ink mt-5" disabled={busy} onClick={() => run(async () => { const b = await backend; for (const c of starterCategories) await b.saveCategory(c); for (const p of starterProducts()) await b.saveProduct(p) }, 'Products loaded')}>{busy ? 'Loading products' : 'Load starter products'}</button>}</div>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {view.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <input type="checkbox" className="size-5 accent-tang" aria-label={`Select ${p.name}`} checked={sel.includes(p.id)} onChange={(e) => setSel(e.target.checked ? [...sel, p.id] : sel.filter((x) => x !== p.id))} />
              {p.images[0] ? <img src={src(p.images[0].thumb)} alt="" loading="lazy" className="size-15 rounded-lg bg-field object-cover" /> : <span className="size-15 rounded-lg bg-field" />}
              <div className="min-w-40 flex-1"><p className="font-semibold leading-snug">{p.name}</p><p className="text-sm text-mute">{categories.find((c) => c.id === p.category)?.name ?? 'No category'}{p.sample && ', sample photo'}{!p.active && ', hidden'}{p.sold > 0 && `, ${p.sold} sold`}</p></div>
              <p className="price w-28 text-right font-semibold">{rs(p.price)}{off(p) > 0 && <span className="block text-sm text-hot">{off(p)}% off</span>}</p>
              <label className="flex items-center gap-2 text-sm text-mute">Stock<input key={p.stock} className="input w-20 text-ink" type="number" min={0} placeholder="Not set" defaultValue={p.stock ?? ''} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} onBlur={(e) => { const v = num(e.target.value); if (v !== p.stock) run(async () => (await backend).saveProduct({ ...p, stock: v }), 'Stock updated') }} /></label>
              <div className="flex"><button className="grid size-11 place-items-center rounded-lg hover:bg-field" aria-label={`Edit ${p.name}`} onClick={() => setEdit(p)}><Pencil size={18} /></button><button className="grid size-11 place-items-center rounded-lg hover:bg-field" aria-label={`Delete ${p.name}`} onClick={() => setDel(p)}><Trash2 size={18} /></button></div>
            </li>
          ))}
          {!view.length && <li className="py-10 text-center text-mute">No products match.</li>}
        </ul>
      )}
      <Sheet side={false} open={!!edit} onClose={() => setEdit(null)} title={edit?.name ? 'Edit product' : 'Add product'}>{edit && <Editor start={edit} all={list} onClose={() => setEdit(null)} onSaved={refresh} />}</Sheet>
      <Sheet side={false} open={!!del} onClose={() => setDel(null)} title="Delete product">{del && <div className="p-5"><p>Delete <b>{del.name}</b> and its photos? This cannot be undone. To take it off the shop for a while, edit it and turn off “Visible in the shop”.</p><div className="mt-6 flex justify-end gap-3"><button className="btn btn-line" onClick={() => setDel(null)}>Keep it</button><button className="btn bg-red-700 text-white" disabled={busy} onClick={() => run(async () => { await (await backend).deleteProduct(del); setDel(null) }, 'Product deleted')}>Delete product</button></div></div>}</Sheet>
    </>
  )
}
