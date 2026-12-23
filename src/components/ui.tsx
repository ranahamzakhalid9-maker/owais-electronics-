import { useEffect, useId, useRef, type PointerEvent, type ReactNode, type Ref } from 'react'
import { Link } from 'react-router-dom'
import { Minus, Plus, Search, X } from 'lucide-react'
import type { Img, Product } from '../lib/types'
import { backend } from '../lib/backend'
import { rs, off, src } from '../lib/util'
import { useToast } from '../lib/store'
import { useState } from 'react'

export function Pic({ img, alt, className = '', sizes = '(min-width: 1024px) 25vw, 50vw', eager }: { img?: Img; alt: string; className?: string; sizes?: string; eager?: boolean }) {
  const [bad, setBad] = useState(false)
  useEffect(() => setBad(false), [img?.url])
  if (!img?.url || bad) return <div className={`grid place-items-center text-sm text-mute ${className}`}>No photo yet</div>
  // Uploaded photos fill their tray; the bundled cut-out renders keep their soft shadow around them.
  const cutout = img.url.startsWith('/products/')
  const set = img.url.startsWith('data:') ? undefined : `${src(img.thumb)} 420w, ${src(img.url)} 820w`
  return <img src={src(img.thumb)} srcSet={set} sizes={sizes} alt={alt} width={820} height={820} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setBad(true)} className={`${cutout ? 'object-contain' : 'object-cover'} ${className}`} />
}

export function Price({ p, big }: { p: Product; big?: boolean }) {
  const d = off(p)
  return (
    <p className={`price flex flex-wrap items-baseline gap-x-2 ${big ? 'text-3xl' : 'text-[1.06rem]'}`}>
      <span className="font-semibold">{rs(p.price)}</span>
      {d > 0 && <><s className={`text-mute ${big ? 'text-lg' : 'text-sm'}`}><span className="sr-only">Original price </span>{rs(p.compareAt!)}</s><span className={`font-semibold text-hot ${big ? 'text-lg' : 'text-sm'}`}>{d}% off</span></>}
    </p>
  )
}

export function Stock({ p }: { p: Product }) {
  if (p.stock === null) return <span className="text-mute">Shop confirms availability when you order</span>
  if (p.stock === 0) return <span className="font-semibold text-red-600 dark:text-red-400">Out of stock</span>
  return <span className="font-semibold text-emerald-700 dark:text-emerald-400">{p.stock <= 5 ? `Only ${p.stock} left` : `In stock, ${p.stock} available`}</span>
}

export function Qty({ value, max, onChange, label }: { value: number; max: number; onChange: (n: number) => void; label: string }) {
  const b = 'grid size-11 place-items-center rounded-lg hover:bg-field disabled:opacity-35'
  return (
    <div role="group" aria-label={label} className="inline-flex items-center rounded-xl border-[1.5px] border-line">
      <button type="button" className={b} onClick={() => onChange(value - 1)} aria-label="Decrease quantity"><Minus size={17} /></button>
      <span className="price w-7 text-center font-semibold" aria-live="polite">{value}</span>
      <button type="button" className={b} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="Increase quantity"><Plus size={17} /></button>
    </div>
  )
}

export function Stars({ n }: { n: number }) {
  return <span role="img" aria-label={`${n} out of 5 stars`} className="tracking-widest text-tang">{'★'.repeat(n)}<span className="text-line">{'★'.repeat(5 - n)}</span></span>
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: (a: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode }) {
  const id = useId()
  const note = error || hint
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': note ? `${id}-n` : undefined })}
      {note && <p id={`${id}-n`} className={`mt-1.5 text-sm ${error ? 'font-semibold text-red-600 dark:text-red-400' : 'text-mute'}`}>{note}</p>}
    </div>
  )
}

/** Side sheet or centred dialog on the native <dialog>, which handles focus and Escape. */
export function Sheet({ open, onClose, title, children, side = true }: { open: boolean; onClose: () => void; title: string; children: ReactNode; side?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (open && !d.open) { d.showModal(); document.body.style.overflow = 'hidden' }
    if (!open && d.open) d.close()
    return () => { document.body.style.overflow = '' }
  }, [open])
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}
      className={`bg-bg text-ink backdrop:bg-night/55 backdrop:backdrop-blur-sm ${side ? 'ml-auto h-dvh max-h-none w-full max-w-md open:animate-[sheet_.3s_cubic-bezier(.2,.8,.2,1)]' : 'm-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-2xl rounded-3xl open:animate-[rise_.25s_ease-out]'}`}>
      {open && (
        <div className={`flex flex-col ${side ? 'h-full' : 'max-h-[92dvh]'}`}>
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h2 className="text-xl">{title}</h2>
            <button className="grid size-11 place-items-center rounded-xl hover:bg-field" onClick={onClose} aria-label="Close"><X /></button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}

export function Toast() {
  const { text, bad } = useToast()
  return <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-6 z-[80] flex justify-center">{text && <p className={`rounded-xl px-5 py-3 font-semibold shadow-xl animate-[rise_.2s_ease-out] ${bad ? 'bg-red-700 text-white' : 'bg-ink text-bg'}`}>{text}</p>}</div>
}

export function ErrorBox({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="wrap py-24 text-center" role="alert">
      <h2 className="text-3xl">The shop did not load</h2>
      <p className="mx-auto mt-3 max-w-md text-mute">Check your internet connection, then load it again.</p>
      <button className="btn btn-ink mt-6" onClick={onRetry}>Load again</button>
    </div>
  )
}
export const CardSkeletons = ({ n = 8 }: { n?: number }) => <>{Array.from({ length: n }, (_, i) => <div key={i} aria-hidden><div className="skeleton aspect-square" /><div className="skeleton mt-3 h-4 w-3/4" /><div className="skeleton mt-2 h-4 w-1/3" /></div>)}</>

/** Points the card's 3D tilt at the cursor. Mouse only, so scrolling on a phone stays smooth. */
export const tilt = {
  onPointerMove(e: PointerEvent<HTMLElement>) {
    if (e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`)
    e.currentTarget.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 12}deg`)
  },
  onPointerLeave(e: PointerEvent<HTMLElement>) { e.currentTarget.style.removeProperty('--rx'); e.currentTarget.style.removeProperty('--ry') },
}

export function SearchInput({ inputRef, ...p }: { inputRef?: Ref<HTMLInputElement>; value: string; onChange: (v: string) => void; onKeyDown?: (e: React.KeyboardEvent) => void; placeholder: string; id?: string } & Record<`aria-${string}`, string | boolean | undefined>) {
  const { onChange, ...rest } = p
  return (
    <div className="relative">
      <Search size={19} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
      <input ref={inputRef} type="search" autoComplete="off" className="input pl-11" onChange={(e) => onChange(e.target.value)} {...rest} />
    </div>
  )
}

export function Newsletter() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  if (state === 'done') return <p className="text-lg font-semibold" role="status">You are on the list.</p>
  return (
    <form className="w-full max-w-lg" onSubmit={async (e) => {
      e.preventDefault(); setState('busy')
      try { await (await backend).subscribe(email.trim().toLowerCase()); setState('done') } catch { setState('error') }
    }}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input type="email" required maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email address" placeholder="Email address" className="input border-transparent" />
        <button className="btn bg-night text-white hover:bg-petrol" disabled={state === 'busy'}>{state === 'busy' ? 'Joining' : 'Join the list'}</button>
      </div>
      {state === 'error' && <p role="alert" className="mt-2 font-semibold">That did not save. Check your connection and join again.</p>}
    </form>
  )
}
export const SeeAll = ({ to, children }: { to: string; children: ReactNode }) => <Link to={to} className="link shrink-0 py-2 font-semibold">{children}</Link>
