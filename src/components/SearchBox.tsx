import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Smartphone } from 'lucide-react'
import { useShop } from '../lib/store'
import { matches, rs } from '../lib/util'
import { Pic, SearchInput } from './ui'

/** Search with suggestions: products first, then phone models that match the words. */
export function SearchBox({ onDone, autoFocus }: { onDone?: () => void; autoFocus?: boolean }) {
  const { products } = useShop()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(-1)
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { if (autoFocus) input.current?.focus() }, [autoFocus])
  useEffect(() => {
    const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', out)
    return () => document.removeEventListener('pointerdown', out)
  }, [])
  const term = q.trim()
  const options = useMemo(() => {
    if (term.length < 2) return []
    const models = [...new Set(products.flatMap((p) => p.models))].filter((m) => m.toLowerCase().replace(/\s/g, '').includes(term.toLowerCase().replace(/\s/g, ''))).slice(0, 3)
    return [
      ...products.filter((p) => matches(p, term)).slice(0, 5).map((p) => ({ key: p.id, to: `/product/${p.slug}`, p, model: '' })),
      ...models.map((m) => ({ key: m, to: `/shop?model=${encodeURIComponent(m)}`, p: null, model: m })),
    ]
  }, [term, products])
  const go = (to: string) => { setOpen(false); setQ(''); setAt(-1); input.current?.blur(); nav(to); onDone?.() }
  const show = open && term.length >= 2
  return (
    <div ref={box} className="relative w-full" role="search">
      <SearchInput inputRef={input} value={q} placeholder="Search a product or phone model" aria-label="Search products or phone models" aria-expanded={show} aria-controls="suggest" aria-autocomplete="list" aria-activedescendant={at >= 0 ? `s-${at}` : undefined}
        onChange={(v) => { setQ(v); setOpen(true); setAt(-1) }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(a + 1, options.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(a - 1, -1)) }
          if (e.key === 'Escape') setOpen(false)
          if (e.key === 'Enter' && term) go(options[at]?.to ?? `/shop?q=${encodeURIComponent(term)}`)
        }} />
      {show && (
        <ul id="suggest" role="listbox" className="absolute inset-x-0 top-full z-50 mt-2 max-h-[70dvh] overflow-auto rounded-2xl border border-line bg-surface p-2 text-ink shadow-2xl animate-[rise_.18s_ease-out]">
          {options.map((o, i) => (
            <li key={o.key} id={`s-${i}`} role="option" aria-selected={i === at} onClick={() => go(o.to)} onPointerMove={() => setAt(i)} className={`flex cursor-pointer items-center gap-3 rounded-xl p-2 ${i === at ? 'bg-field' : ''}`}>
              {o.p ? <><Pic img={o.p.images[0]} alt="" sizes="52px" className="size-13 rounded-lg bg-field" /><span className="min-w-0 flex-1 truncate font-medium">{o.p.name}</span><span className="price text-sm">{rs(o.p.price)}</span></>
                : <><span className="grid size-13 place-items-center rounded-lg bg-field"><Smartphone size={20} /></span><span>Everything for <b>{o.model}</b></span></>}
            </li>
          ))}
          {!options.length && <li className="p-3 text-mute">Nothing matches “{term}”. Try a phone model, such as 15 Pro Max.</li>}
        </ul>
      )}
    </div>
  )
}
