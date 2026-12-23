import { useCallback, useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import type { Review, Settings, Subscriber } from '../lib/types'
import { backend } from '../lib/backend'
import { slugify } from '../lib/defaults'
import { toast, useShop } from '../lib/store'
import { day, errText, pkMobile, src } from '../lib/util'
import { Field, Stars } from '../components/ui'

const attempt = async (fn: () => Promise<unknown>, done: string) => { try { await fn(); toast(done); return true } catch (e) { toast(errText(e), true); return false } }

export function Categories() {
  const { categories, products, reload } = useShop()
  const [name, setName] = useState('')
  const used = (id: string) => products.filter((p) => p.category === id).length
  const move = (i: number, by: number) => {
    const a = [...categories]; [a[i], a[i + by]] = [a[i + by], a[i]]
    attempt(async () => { const b = await backend; for (const [order, c] of a.entries()) if (c.order !== order) await b.saveCategory({ ...c, order }); await reload() }, 'Order saved')
  }
  const btn = 'grid size-11 place-items-center rounded-lg hover:bg-field disabled:opacity-30'
  return (
    <>
      <h1 className="mb-5 text-3xl">Categories</h1>
      <form className="mb-6 flex max-w-lg gap-2" onSubmit={(e) => { e.preventDefault(); const id = slugify(name); if (!id) return; if (categories.some((c) => c.id === id)) return toast('This category already exists', true); attempt(async () => { await (await backend).saveCategory({ id, name: name.trim(), image: '', order: categories.length }); setName(''); await reload() }, 'Category added') }}>
        <input className="input" aria-label="New category name" placeholder="New category name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} /><button className="btn btn-hot" disabled={!name.trim()}>Add</button></form>
      <ul className="divide-y divide-line border-y border-line">
        {categories.map((c, i) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3 py-2.5">
            <label className="cursor-pointer has-focus-visible:outline-2" title="Change photo">{c.image ? <img src={src(c.image)} alt="" className="size-14 rounded-lg bg-field object-cover" /> : <span className="grid size-14 place-items-center rounded-lg bg-field text-center text-sm text-mute">Add photo</span>}<input type="file" accept="image/*" aria-label={`Photo for ${c.name}`} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) attempt(async () => { const b = await backend; await b.saveCategory({ ...c, image: (await b.uploadImage(f)).url }); await reload() }, 'Photo updated') }} /></label>
            <input key={c.name} className="input min-w-40 flex-1" aria-label="Category name" defaultValue={c.name} maxLength={40} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== c.name) attempt(async () => { await (await backend).saveCategory({ ...c, name: v }); await reload() }, 'Name saved') }} />
            <span className="w-24 text-sm text-mute">{used(c.id)} products</span>
            <div className="flex"><button className={btn} disabled={!i} aria-label={`Move ${c.name} up`} onClick={() => move(i, -1)}><ArrowUp size={18} /></button><button className={btn} disabled={i === categories.length - 1} aria-label={`Move ${c.name} down`} onClick={() => move(i, 1)}><ArrowDown size={18} /></button><button className={btn} aria-label={`Delete ${c.name}`} onClick={() => used(c.id) ? toast(`Move its ${used(c.id)} products to another category first`, true) : attempt(async () => { await (await backend).deleteCategory(c.id); await reload() }, 'Category deleted')}><Trash2 size={18} /></button></div>
          </li>
        ))}
      </ul>
    </>
  )
}

function useList<T>(get: () => Promise<T[]>) {
  const [list, setList] = useState<T[] | null>(null)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(() => get().then(setList, (e) => { toast(errText(e), true); setList([]) }), [])
  useEffect(() => { load() }, [load])
  return [list, load] as const
}

export function Reviews() {
  const [list, load] = useList<Review>(async () => (await backend).listReviews(true))
  if (!list) return <div className="skeleton h-96" aria-busy="true" />
  return (
    <>
      <h1 className="mb-2 text-3xl">Reviews</h1><p className="mb-6 text-mute">A review shows in the shop only after you approve it.</p>
      {!list.length && <p className="rounded-3xl bg-field px-6 py-14 text-center text-lg text-mute">No reviews yet. Shoppers can write one on any product page.</p>}
      <ul className="divide-y divide-line border-y border-line empty:hidden">{[...list].sort((a, b) => Number(a.status === 'approved') - Number(b.status === 'approved')).map((r) => (
        <li key={r.id} className="flex flex-wrap items-start justify-between gap-4 py-4"><div className="min-w-60 max-w-2xl flex-1"><Stars n={r.rating} /><p className="mt-1 whitespace-pre-line">{r.text}</p><p className="mt-1 text-sm text-mute">{r.name}, on {r.productName}, {day(r.createdAt)}</p></div>
          <div className="flex gap-2">{r.status === 'pending' ? <button className="btn btn-hot" onClick={() => attempt(async () => (await backend).approveReview(r.id), 'Review approved').then(load)}>Approve</button> : <span className="self-center text-mute">Approved</span>}<button className="btn btn-line" onClick={() => attempt(async () => (await backend).deleteReview(r.id), 'Review deleted').then(load)}>Delete</button></div></li>
      ))}</ul>
    </>
  )
}

export function Subscribers() {
  const [list] = useList<Subscriber>(async () => (await backend).listSubscribers())
  if (!list) return <div className="skeleton h-96" aria-busy="true" />
  const emails = [...new Set(list.map((s) => s.email))]
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Subscribers</h1>{emails.length > 0 && <button className="btn btn-ink" onClick={() => attempt(() => navigator.clipboard.writeText(emails.join('\n')), 'Emails copied')}>Copy all {emails.length} emails</button>}</div>
      {emails.length ? <ul className="divide-y divide-line border-y border-line">{list.map((s) => <li key={s.id} className="flex justify-between gap-4 py-3"><span className="break-all">{s.email}</span><span className="shrink-0 text-mute">{day(s.createdAt)}</span></li>)}</ul> : <p className="rounded-3xl bg-field px-6 py-14 text-center text-lg text-mute">No one has joined the email list yet.</p>}
    </>
  )
}

export function SettingsPage() {
  const { settings, status, reload } = useShop()
  if (status === 'loading') return <div className="skeleton h-96" aria-busy="true" />
  return <SettingsForm key={settings.catalogVersion} start={settings} reload={reload} />
}
function SettingsForm({ start, reload }: { start: Settings; reload: () => Promise<void> }) {
  const [s, setS] = useState(start)
  const [free, setFree] = useState(start.freeOver === null ? '' : String(start.freeOver))
  const [news, setNews] = useState(start.announcements.join('\n'))
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)
  const badWa = s.whatsapp.trim() !== '' && !pkMobile(s.whatsapp)
  const badLink = (u: string) => u.trim() !== '' && !/^https:\/\/\S+$/.test(u.trim())
  type K = { [P in keyof Settings]: Settings[P] extends string ? P : never }[keyof Settings]
  const text = (k: K, label: string, hint?: string, error?: string, area?: boolean) => (
    <Field label={label} hint={hint} error={tried ? error : undefined}>{(a) => area ? <textarea {...a} rows={4} className="input" maxLength={3000} value={s[k]} onChange={(e) => setS({ ...s, [k]: e.target.value })} /> : <input {...a} className="input" maxLength={200} value={s[k]} onChange={(e) => setS({ ...s, [k]: e.target.value })} />}</Field>
  )
  const fee = (k: 'homeFee' | 'otherFee', label: string) => <Field label={label}>{(a) => <input {...a} className="input" type="number" min={0} inputMode="numeric" value={s[k]} onChange={(e) => setS({ ...s, [k]: Math.max(0, +e.target.value || 0) })} />}</Field>
  const link = 'Start with https:// or leave empty.'
  const two = 'grid gap-4 sm:grid-cols-2', head = 'text-xl'
  return (
    <form className="max-w-3xl space-y-9" noValidate onSubmit={async (e) => {
      e.preventDefault(); setTried(true)
      if (badWa || !s.name.trim() || [s.facebook, s.instagram, s.tiktok].some(badLink)) return toast('Some details need fixing first', true)
      setBusy(true)
      await attempt(async () => { await (await backend).saveSettings({ ...s, name: s.name.trim(), whatsapp: pkMobile(s.whatsapp) ?? '', freeOver: free === '' ? null : Math.max(0, +free), announcements: news.split('\n').map((x) => x.trim()).filter(Boolean) }); await reload() }, 'Settings saved')
      setBusy(false)
    }}>
      <h1 className="text-3xl">Settings</h1>
      <section className="space-y-4"><h2 className={head}>Shop</h2><div className={two}>{text('name', 'Shop name', undefined, s.name.trim() ? undefined : 'Enter your shop name.')}{text('whatsapp', 'WhatsApp number for orders', 'Orders go to this number. Example: 0300 1234567', badWa ? 'Enter a Pakistani mobile number, such as 0300 1234567.' : undefined)}</div>{text('tagline', 'Homepage headline')}
        <Field label="Announcement bar" hint="One message per line. They take turns.">{(a) => <textarea {...a} rows={3} className="input" value={news} onChange={(e) => setNews(e.target.value)} />}</Field></section>
      <section className="space-y-4"><h2 className={head}>Contact</h2><div className={two}>{text('phone', 'Phone')}{text('email', 'Email')}{text('hours', 'Opening hours')}{text('address', 'Address')}{text('facebook', 'Facebook link', undefined, badLink(s.facebook) ? link : undefined)}{text('instagram', 'Instagram link', undefined, badLink(s.instagram) ? link : undefined)}{text('tiktok', 'TikTok link', undefined, badLink(s.tiktok) ? link : undefined)}</div></section>
      <section className="space-y-4"><h2 className={head}>Delivery</h2><div className={two}>{text('homeCity', 'Your city')}{fee('homeFee', 'Delivery in your city (Rs)')}{fee('otherFee', 'Delivery to other cities (Rs)')}<Field label="Free delivery from (Rs)" hint="Leave empty for never">{(a) => <input {...a} className="input" type="number" min={0} inputMode="numeric" value={free} onChange={(e) => setFree(e.target.value)} />}</Field></div>{text('deliveryInfo', 'Delivery information', undefined, undefined, true)}{text('returnsInfo', 'Returns and warranty', undefined, undefined, true)}</section>
      <button className="btn btn-hot px-8" disabled={busy}>{busy ? 'Saving' : 'Save settings'}</button>
    </form>
  )
}
