import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { backend } from './backend'
import { defaultSettings } from './defaults'
import type { Category, Product, Settings } from './types'

/* Catalogue: loaded once per visit, then every search and filter is instant. */
type Shop = { settings: Settings; products: Product[]; categories: Category[]; status: 'loading' | 'ready' | 'error'; reload: () => Promise<void> }
const Ctx = createContext<Shop>(null!)
export const useShop = () => useContext(Ctx)

const CACHE = 'taar-catalog'
type Cached = { v: number; products: Product[]; categories: Category[] }
const readCache = (): Cached | null => { try { return JSON.parse(localStorage.getItem(CACHE) || 'null') } catch { return null } }

export function ShopProvider({ children }: { children: ReactNode }) {
  const [s, set] = useState<Omit<Shop, 'reload'>>({ settings: defaultSettings, products: [], categories: [], status: 'loading' })
  const reload = useCallback(async () => {
    try {
      const b = await backend
      const settings = { ...defaultSettings, ...(await b.getSettings()) }
      const v = settings.catalogVersion
      // One read tells us whether the saved catalogue is still current, which keeps the Firestore bill low.
      const hit = b.mode === 'firebase' && v > 0 ? readCache() : null
      const [products, categories] = hit?.v === v ? [hit.products, hit.categories] : await Promise.all([b.listProducts(), b.listCategories()])
      if (b.mode === 'firebase' && hit?.v !== v) try { localStorage.setItem(CACHE, JSON.stringify({ v, products, categories })) } catch { /* no cache, no problem */ }
      set({ settings, products, categories, status: 'ready' })
      useCart.getState().sync(products)
    } catch (e) {
      console.error(e)
      set((x) => ({ ...x, status: x.products.length ? 'ready' : 'error' }))
    }
  }, [])
  useEffect(() => { reload() }, [reload])
  const value = useMemo(() => ({ ...s, reload }), [s, reload])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/* Cart: only ids and quantities are saved. Prices always come from the live catalogue. */
export type Line = { id: string; color: string; qty: number }
type Cart = {
  lines: Line[]
  open: boolean
  setOpen: (o: boolean) => void
  add: (p: Product, color: string, qty?: number) => void
  setQty: (id: string, color: string, qty: number) => void
  clear: () => void
  sync: (products: Product[]) => void
}
const MAX = 20
/** Most units of this product that one order can hold. */
export const cap = (p: Product) => Math.min(MAX, p.stock ?? MAX)
const same = (l: Line, id: string, color: string) => l.id === id && l.color === color

export const useCart = create<Cart>()(
  persist(
    (set) => ({
      lines: [],
      open: false,
      setOpen: (open) => set({ open }),
      add: (p, color, qty = 1) =>
        set(({ lines }) => {
          const others = lines.filter((l) => l.id === p.id && l.color !== color).reduce((n, l) => n + l.qty, 0)
          const room = cap(p) - others
          const had = lines.find((l) => same(l, p.id, color))
          const n = Math.min(room, (had?.qty ?? 0) + qty)
          if (n <= 0) return { lines }
          return { lines: had ? lines.map((l) => (l === had ? { ...l, qty: n } : l)) : [...lines, { id: p.id, color, qty: n }] }
        }),
      setQty: (id, color, qty) => set(({ lines }) => ({ lines: qty < 1 ? lines.filter((l) => !same(l, id, color)) : lines.map((l) => (same(l, id, color) ? { ...l, qty } : l)) })),
      clear: () => set({ lines: [] }),
      // Drops deleted products and trims quantities that no longer fit the stock.
      sync: (products) =>
        set(({ lines }) => {
          const left = new Map(products.map((p) => [p.id, cap(p)]))
          return { lines: lines.flatMap((l) => { const n = Math.min(l.qty, left.get(l.id) ?? 0); left.set(l.id, (left.get(l.id) ?? 0) - n); return n > 0 ? [{ ...l, qty: n }] : [] }) }
        }),
    }),
    { name: 'taar-cart', partialize: (s) => ({ lines: s.lines }) },
  ),
)

export function useCartView() {
  const { products } = useShop()
  const lines = useCart((s) => s.lines)
  return useMemo(() => {
    const items = lines.flatMap((l) => {
      const p = products.find((x) => x.id === l.id)
      if (!p) return []
      const c = p.colors.find((x) => x.name === l.color)
      const others = lines.filter((x) => x.id === l.id && x.color !== l.color).reduce((n, x) => n + x.qty, 0)
      return [{ ...l, product: p, image: p.images[c?.image ?? 0]?.thumb ?? '', max: cap(p) - others }]
    })
    return { items, count: items.reduce((n, i) => n + i.qty, 0), subtotal: items.reduce((n, i) => n + i.qty * i.product.price, 0) }
  }, [lines, products])
}

/* Short confirmation messages. */
export const useToast = create<{ text: string; bad: boolean }>(() => ({ text: '', bad: false }))
let timer = 0
export const toast = (text: string, bad = false) => { useToast.setState({ text, bad }); clearTimeout(timer); timer = window.setTimeout(() => useToast.setState({ text: '' }), bad ? 6000 : 3000) }
