import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Menu, MessageCircle, Moon, Search, ShoppingBag, Sun, Trash2 } from 'lucide-react'
import { useCart, useCartView, useShop } from '../lib/store'
import { isDemo } from '../lib/backend'
import { off, rs, src, waLink } from '../lib/util'
import { Qty, Sheet } from './ui'
import { SearchBox } from './SearchBox'

/** The shop name, underlined by a charging cable. */
export function Logo({ name }: { name: string }) {
  return (
    <span className="wide relative inline-block whitespace-nowrap pb-1.5 text-[1.16rem] !leading-none sm:text-[1.4rem]">
      {name}
      <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden className="absolute -bottom-0.5 left-0 h-2 w-full overflow-visible"><path d="M1 3h62c14 0 10 6 22 6h14" fill="none" stroke="#ff7a2f" strokeWidth="3.4" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
    </span>
  )
}

function Announcements({ items }: { items: string[] }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (items.length < 2) return
    const t = setInterval(() => setI((x) => x + 1), 5000)
    return () => clearInterval(t)
  }, [items.length])
  if (!items.length) return null
  return <div className="bg-tang text-night"><p key={i % items.length} className="wrap py-1.5 text-center text-[.92rem] font-semibold animate-[rise_.35s_ease-out]">{items[i % items.length]}</p></div>
}

function CartSheet() {
  const { open, setOpen, setQty } = useCart()
  const { items, subtotal, count } = useCartView()
  return (
    <Sheet open={open} onClose={() => setOpen(false)} title={count ? `Your cart (${count})` : 'Your cart'}>
      {!items.length ? (
        <div className="grid flex-1 place-content-center gap-4 p-8 text-center"><p className="text-lg">Your cart is empty.</p><Link to="/shop" onClick={() => setOpen(false)} className="btn btn-ink">Browse the shop</Link></div>
      ) : (
        <>
          <ul className="flex-1 divide-y divide-line overflow-auto px-5">
            {items.map((i) => (
              <li key={i.id + i.color} className="flex gap-4 py-4">
                <Link to={`/product/${i.product.slug}`} onClick={() => setOpen(false)} className="shrink-0"><img src={src(i.image)} alt="" className="size-24 rounded-xl bg-field object-cover" /></Link>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2"><p className="font-semibold leading-snug">{i.product.name}</p><button onClick={() => setQty(i.id, i.color, 0)} aria-label={`Remove ${i.product.name}`} className="-mr-2 -mt-2 grid size-10 shrink-0 place-items-center rounded-lg text-mute hover:bg-field hover:text-ink"><Trash2 size={18} /></button></div>
                  {i.color && <p className="text-sm text-mute">{i.color}</p>}
                  <div className="mt-2 flex items-center justify-between"><Qty label={`Quantity of ${i.product.name}`} value={i.qty} max={i.max} onChange={(n) => setQty(i.id, i.color, n)} /><span className="price font-semibold">{rs(i.product.price * i.qty)}</span></div>
                </div>
              </li>
            ))}
          </ul>
          <div className="border-t border-line p-5">
            <p className="flex justify-between text-lg font-semibold"><span>Subtotal</span><span className="price">{rs(subtotal)}</span></p>
            <p className="mb-4 text-sm text-mute">Delivery is added at checkout, once you enter your city.</p>
            <Link to="/checkout" onClick={() => setOpen(false)} className="btn btn-hot w-full text-lg">Go to checkout</Link>
          </div>
        </>
      )}
    </Sheet>
  )
}

export default function Layout() {
  const { settings: s, categories, products } = useShop()
  const links = [['/shop', 'Shop all'], ...categories.slice(0, 4).map((c) => [`/shop/${c.id}`, c.name]), ...(products.some(off) ? [['/shop?sale=1', 'Offers']] : [])]
  const { count } = useCartView()
  const setOpen = useCart((c) => c.setOpen)
  const [menu, setMenu] = useState(false)
  const [find, setFind] = useState(false)
  const { pathname, search } = useLocation()
  useEffect(() => { setMenu(false); setFind(false); setOpen(false) }, [pathname, search, setOpen])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const flip = () => {
    const dark = document.documentElement.classList.toggle('dark')
    try { localStorage.setItem('theme', dark ? 'dark' : 'light') } catch { /* not saved */ }
  }
  const icon = 'relative grid size-11 place-items-center rounded-xl hover:bg-field'
  const social = ([['Facebook', s.facebook], ['Instagram', s.instagram], ['TikTok', s.tiktok]] as const)
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }} className="sr-only focus:not-sr-only focus:absolute focus:z-[90] focus:bg-bg focus:p-3">Skip to content</a>
      <Announcements items={s.announcements.filter(Boolean)} />
      <header className="glass sticky top-0 z-40 border-b border-line">
        <div className="wrap flex h-17 items-center gap-2 lg:gap-6">
          <button className={`${icon} -ml-2.5 lg:hidden`} onClick={() => setMenu(true)} aria-label="Open menu"><Menu /></button>
          <Link to="/" aria-label={`${s.name} home`}><Logo name={s.name} /></Link>
          <nav aria-label="Main" className="hidden gap-1 lg:flex">
            {links.map(([to, l]) => { const on = to === pathname + search; return <NavLink key={to} to={to} className={`rounded-lg px-3 py-2 font-medium hover:bg-field ${on ? 'underline decoration-tang decoration-2 underline-offset-8' : ''}`}>{l}</NavLink> })}
          </nav>
          <div className="ml-auto hidden max-w-sm flex-1 md:block"><SearchBox /></div>
          <div className="-mr-2.5 ml-auto flex md:ml-0">
            <button className={`${icon} md:hidden`} onClick={() => setFind(!find)} aria-label="Search" aria-expanded={find}><Search size={22} /></button>
            <button className={icon} onClick={flip} aria-label="Switch between light and dark"><Moon size={21} className="dark:hidden" /><Sun size={21} className="hidden dark:block" /></button>
            <button className={icon} onClick={() => setOpen(true)} aria-label={`Open cart, ${count} items`}><ShoppingBag size={22} />{count > 0 && <span key={count} className="price absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-tang px-1 text-[.78rem] font-bold text-night animate-[rise_.25s_ease-out]">{count}</span>}</button>
          </div>
        </div>
        {find && <div className="wrap pb-3 md:hidden"><SearchBox autoFocus onDone={() => setFind(false)} /></div>}
      </header>

      <main id="main" tabIndex={-1} className="flex-1 outline-none"><Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}><Outlet /></Suspense></main>

      <footer className="bg-night pb-24 pt-16 text-white md:pb-12">
        <div className="wrap grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr]">
          <div><Logo name={s.name} /><p className="mt-4 max-w-xs text-mist">{s.tagline}</p></div>
          <div><h2 className="mb-3 text-lg">Shop</h2><ul className="space-y-1.5 text-mist">{categories.slice(0, 6).map((c) => <li key={c.id}><Link className="inline-block py-1 hover:text-white" to={`/shop/${c.id}`}>{c.name}</Link></li>)}</ul></div>
          <div><h2 className="mb-3 text-lg">Help</h2><ul className="space-y-1.5 text-mist">{[['/help', 'Delivery and returns'], ['/help', 'Contact'], ['/admin', 'Shop admin']].map(([to, l]) => <li key={l}><Link className="inline-block py-1 hover:text-white" to={to}>{l}</Link></li>)}</ul></div>
          <address className="not-italic"><h2 className="mb-3 text-lg">Visit or call</h2><ul className="space-y-2.5 text-mist"><li>{s.address}</li><li>{s.phone}</li><li>{s.email}</li><li>{s.hours}</li></ul>
            <ul className="mt-4 flex gap-4">{social.map(([l, u]) => <li key={l}>{/^https:\/\//.test(u) ? <a href={u} target="_blank" rel="noopener" className="link">{l}</a> : <span className="text-mist/70">{l}</span>}</li>)}</ul></address>
        </div>
        <div className="wrap mt-12 border-t border-white/15 pt-6 text-sm text-mist">© {new Date().getFullYear()} {s.name}.{isDemo && ' Demo mode. Product pictures are samples.'}</div>
      </footer>

      {!/^\/(checkout|order)/.test(pathname) && (
        <a href={waLink(s.whatsapp, `Hello ${s.name}, I have a question.`)} target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp"
          className={`fixed right-4 z-30 flex h-14 items-center gap-2 rounded-full bg-wa px-4 font-semibold text-white shadow-lg transition-transform hover:scale-105 ${pathname.startsWith('/product/') ? 'bottom-24 md:bottom-5' : 'bottom-5'}`}><MessageCircle size={25} /><span className="hidden sm:inline">WhatsApp</span></a>
      )}
      <CartSheet />
      <Sheet open={menu} onClose={() => setMenu(false)} title="Menu">
        <nav aria-label="Menu" className="flex-1 overflow-auto p-5">
          <ul className="wide space-y-1 text-2xl">{[...links, ['/help', 'Help and contact']].map(([to, l]) => <li key={to}><Link to={to} className="block py-2">{l}</Link></li>)}</ul>
          {categories.length > 4 && <ul className="mt-6 grid grid-cols-2 gap-2 border-t border-line pt-6">{categories.slice(4).map((c) => <li key={c.id}><Link to={`/shop/${c.id}`} className="block rounded-xl bg-field p-3 font-medium">{c.name}</Link></li>)}</ul>}
        </nav>
      </Sheet>
    </div>
  )
}
