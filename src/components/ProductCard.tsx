import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import type { Product } from '../lib/types'
import { useCart } from '../lib/store'
import { Pic, Price, tilt } from './ui'

export function ProductCard({ p, tone = 'bg-field', sizes }: { p: Product; tone?: string; sizes?: string }) {
  const [color, setColor] = useState(p.colors[0]?.name ?? '')
  const { add, setOpen } = useCart()
  const c = p.colors.find((x) => x.name === color)
  const to = `/product/${p.slug}${c && c !== p.colors[0] ? `?color=${encodeURIComponent(c.name)}` : ''}`
  const gone = p.stock === 0
  return (
    <article className="group flex h-full flex-col">
      <div className="tilt relative" {...tilt}>
        <Link to={to} tabIndex={-1} aria-hidden className={`tilt-in block aspect-square rounded-2xl ${tone}`}>
          <Pic img={p.images[c?.image ?? 0]} alt="" sizes={sizes} className={`tilt-pop size-full rounded-2xl ${gone ? 'opacity-50' : ''}`} />
        </Link>
        {p.sample && <span className="absolute left-3 top-3 rounded-md bg-bg/85 px-2 py-0.5 text-[.8rem] font-medium">Sample image</span>}
        <button disabled={gone} onClick={() => { add(p, color); setOpen(true) }} aria-label={gone ? `${p.name} is out of stock` : `Add ${p.name} to cart`}
          className="absolute bottom-3 right-3 grid size-11 place-items-center rounded-xl bg-tang text-night shadow-md transition-transform hover:scale-110 disabled:hidden"><Plus size={21} strokeWidth={2.4} /></button>
      </div>
      <div className="flex flex-1 flex-col gap-1 pt-3">
        <h3 className="text-[1rem] !font-semibold !leading-snug !tracking-normal [font-stretch:100%]"><Link to={to} className="hover:underline">{p.name}</Link></h3>
        <p className="truncate text-sm text-mute">{gone ? 'Out of stock' : !p.fits.length ? p.brand : p.fits.length > 3 ? `Fits ${p.fits.length} phone makes` : `Fits ${p.models.length === 1 ? p.models[0] : p.fits.join(', ')}`}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
          <Price p={p} />
          {p.colors.length > 1 && (
            <div className="-mr-1 flex" role="group" aria-label="Colour">
              {p.colors.slice(0, 4).map((x) => (
                <button key={x.name} onClick={() => setColor(x.name)} aria-label={x.name} aria-pressed={x.name === color} className="grid size-7 place-items-center rounded-full">
                  <span className={`size-4 rounded-full border border-ink/25 ${x.name === color ? 'ring-2 ring-ink ring-offset-2 ring-offset-bg' : ''}`} style={{ background: x.hex }} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
