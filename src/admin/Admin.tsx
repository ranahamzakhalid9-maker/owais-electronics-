import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import { Boxes, ChartNoAxesColumn, LogOut, Mail, MessageSquareText, Settings as Cog, ShoppingCart, Store, Tags } from 'lucide-react'
import type { AdminUser, Order } from '../lib/types'
import { backend, isDemo } from '../lib/backend'
import { useMeta } from '../lib/meta'
import { useShop } from '../lib/store'
import { errText } from '../lib/util'
import { Logo } from '../components/Layout'
import { Field } from '../components/ui'
import Dashboard from './Dashboard'
import Orders from './Orders'
import Products from './Products'
import { Categories, Reviews, SettingsPage, Subscribers } from './More'

function SignIn({ user }: { user: AdminUser | null }) {
  const [f, setF] = useState({ email: '', password: '' })
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const { settings } = useShop()
  const go = async () => { setBusy(true); setMsg(''); try { await (await backend).signIn(f.email.trim(), f.password) } catch (e) { setMsg(errText(e)) } setBusy(false) }
  return (
    <main className="grid min-h-dvh place-items-center bg-petrol p-4">
      <div className="w-full max-w-md rounded-3xl bg-bg p-7">
        <Link to="/"><Logo name={settings.name} /></Link>
        <h1 className="mb-5 mt-6 text-3xl">Shop admin</h1>
        {isDemo ? (
          <><p className="text-mute">This is a demo, so there is no password. Changes stay in this browser only. Once Firebase is connected, this page asks for the owner’s email and password.</p><button className="btn btn-hot mt-6 w-full" onClick={go}>Open demo admin</button></>
        ) : user ? (
          <><p>{user.email} is signed in but is not an admin of this shop.</p><p className="mt-2 text-mute">Add this account to the “admins” collection in Firestore, or use another account.</p><button className="btn btn-ink mt-6 w-full" onClick={async () => (await backend).signOut()}>Use another account</button></>
        ) : (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); go() }}>
            <Field label="Email">{(a) => <input {...a} type="email" required autoComplete="username" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}</Field>
            <Field label="Password">{(a) => <input {...a} type="password" required autoComplete="current-password" className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />}</Field>
            {msg && <p role="alert" className="font-semibold text-red-600 dark:text-red-400">{msg}</p>}
            <button className="btn btn-hot w-full" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</button>
          </form>
        )}
      </div>
    </main>
  )
}

const NAV = [['', 'Dashboard', ChartNoAxesColumn], ['orders', 'Orders', ShoppingCart], ['products', 'Products', Boxes], ['categories', 'Categories', Tags], ['reviews', 'Reviews', MessageSquareText], ['subscribers', 'Subscribers', Mail], ['settings', 'Settings', Cog]] as const

export default function Admin() {
  useMeta({ title: 'Shop admin', noindex: true })
  const [user, setUser] = useState<AdminUser | null | undefined>()
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [failed, setFailed] = useState('')
  const { settings } = useShop()
  useEffect(() => {
    let off = () => {}, dead = false
    backend.then((b) => b.onUser(setUser)).then((f) => { dead ? f() : (off = f) }, (e) => setFailed(errText(e)))
    return () => { dead = true; off() }
  }, [])
  const load = useCallback(async () => { try { setOrders(await (await backend).listOrders()); setFailed('') } catch (e) { setFailed(errText(e)) } }, [])
  const ok = !!user?.isAdmin
  useEffect(() => {
    if (!ok) return
    load()
    // New orders show up within half a minute without a refresh.
    const t = setInterval(() => document.visibilityState === 'visible' && load(), 30000)
    return () => clearInterval(t)
  }, [ok, load])

  if (user === undefined) return <p className="grid min-h-dvh place-items-center text-mute">{failed || 'Opening admin'}</p>
  if (!ok) return <SignIn user={user} />
  const fresh = orders?.filter((o) => o.status === 'new').length ?? 0
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="bg-night text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:p-4">
        <div className="flex items-center justify-between px-4 py-3 lg:px-2 lg:py-3"><Link to="/"><Logo name={settings.name} /></Link>
          <div className="flex lg:hidden"><Link to="/" className="grid size-11 place-items-center" aria-label="View shop"><Store size={20} /></Link><button className="grid size-11 place-items-center" aria-label="Sign out" onClick={async () => (await backend).signOut()}><LogOut size={20} /></button></div></div>
        <nav aria-label="Admin" className="no-bar flex gap-1 overflow-x-auto px-3 pb-3 lg:mt-5 lg:flex-1 lg:flex-col lg:px-0">
          {NAV.map(([to, label, Icon]) => <NavLink key={to} end={!to} to={`/admin${to && `/${to}`}`} className={({ isActive }) => `flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 font-medium ${isActive ? 'bg-white text-night' : 'text-mist hover:bg-white/10'}`}><Icon size={19} />{label}{to === 'orders' && fresh > 0 && <span className="price rounded-full bg-tang px-2 text-sm font-bold text-night lg:ml-auto">{fresh}</span>}</NavLink>)}
        </nav>
        <div className="hidden space-y-1 text-mist lg:block"><Link to="/" className="flex min-h-11 items-center gap-3 rounded-xl px-3 hover:bg-white/10"><Store size={19} />View shop</Link><button className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 hover:bg-white/10" onClick={async () => (await backend).signOut()}><LogOut size={19} />Sign out</button></div>
      </aside>
      <main className="min-w-0 p-4 pb-24 lg:p-9">
        {isDemo && <p className="mb-5 rounded-xl bg-field px-4 py-2.5 text-[.95rem]">Demo mode: everything you change here is saved in this browser only.</p>}
        {failed && <p role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-700 px-4 py-2.5 font-semibold text-white">{failed}<button className="underline" onClick={load}>Try again</button></p>}
        <Routes>
          <Route index element={<Dashboard orders={orders} />} />
          <Route path="orders" element={<Orders orders={orders} reload={load} />} />
          <Route path="products" element={<Products />} />
          <Route path="categories" element={<Categories />} />
          <Route path="reviews" element={<Reviews />} />
          <Route path="subscribers" element={<Subscribers />} />
          <Route path="settings" element={<SettingsPage />} />
        </Routes>
      </main>
    </div>
  )
}
