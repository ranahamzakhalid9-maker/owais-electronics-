import type { AdminUser, Backend, Category, Order, Product, Review, Settings, Subscriber } from './types'
import { holdsStock } from './types'
import { defaultSettings, starterCategories, starterProducts } from './defaults'
import { shrink } from './image'

/** Demo storage: this browser only. Used until Firebase keys are added. */
type Db = { settings: Settings; products: Product[]; categories: Category[]; orders: Order[]; reviews: Review[]; subscribers: Subscriber[] }
const KEY = 'taar-demo-v1'
const fresh = (): Db => ({ settings: defaultSettings, products: starterProducts(), categories: starterCategories, orders: [], reviews: [], subscribers: [] })

let db: Db
try {
  db = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }
} catch {
  db = fresh()
}
// Demo data saved before the shop had its name and number.
if (db.settings.name === 'Taar') db.settings = { ...db.settings, name: defaultSettings.name }
if (!db.settings.whatsapp) db.settings = { ...db.settings, whatsapp: defaultSettings.whatsapp }
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* storage full or blocked: keep working in memory */ }
}
const put = <T extends { id: string }>(list: T[], x: T) => (list.some((y) => y.id === x.id) ? list.map((y) => (y.id === x.id ? x : y)) : [...list, x])
const uid = () => crypto.randomUUID()
const dataUrl = (b: Blob) => new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.readAsDataURL(b) })

let user: AdminUser | null = null
const watchers = new Set<(u: AdminUser | null) => void>()
const setUser = (u: AdminUser | null) => { user = u; watchers.forEach((w) => w(u)) }

export const demo: Backend = {
  mode: 'demo',
  getSettings: async () => db.settings,
  saveSettings: async (s) => { db.settings = s; save() },
  listProducts: async (hidden) => structuredClone(hidden ? db.products : db.products.filter((p) => p.active)),
  saveProduct: async (p) => { db.products = put(db.products, p); save() },
  deleteProduct: async (p) => { db.products = db.products.filter((x) => x.id !== p.id); save() },
  listCategories: async () => [...db.categories].sort((a, b) => a.order - b.order),
  saveCategory: async (c) => { db.categories = put(db.categories, c); save() },
  deleteCategory: async (id) => { db.categories = db.categories.filter((c) => c.id !== id); save() },
  uploadImage: async (f) => ({ url: await dataUrl(await shrink(f, 900)), thumb: await dataUrl(await shrink(f, 420)) }),
  createOrder: async (o) => { db.orders = [o, ...db.orders]; save() },
  listOrders: async () => structuredClone(db.orders),
  setOrderStatus: async (id, next) => {
    const o = db.orders.find((x) => x.id === id)
    if (!o) return
    const dir = Number(holdsStock(next)) - Number(holdsStock(o.status))
    if (dir) db.products = db.products.map((p) => {
      const n = o.items.filter((i) => i.productId === p.id).reduce((s, i) => s + i.qty, 0) * dir
      return n ? { ...p, sold: Math.max(0, p.sold + n), stock: p.stock === null ? null : Math.max(0, p.stock - n) } : p
    })
    db.orders = db.orders.map((x) => (x.id === id ? { ...x, status: next } : x))
    save()
  },
  listReviews: async (all) => db.reviews.filter((r) => all || r.status === 'approved'),
  addReview: async (r) => { db.reviews = [{ ...r, id: uid(), status: 'pending', createdAt: Date.now() }, ...db.reviews]; save() },
  approveReview: async (id) => { db.reviews = db.reviews.map((r) => (r.id === id ? { ...r, status: 'approved' } : r)); save() },
  deleteReview: async (id) => { db.reviews = db.reviews.filter((r) => r.id !== id); save() },
  subscribe: async (email) => { if (!db.subscribers.some((s) => s.email === email)) db.subscribers = [{ id: uid(), email, createdAt: Date.now() }, ...db.subscribers]; save() },
  listSubscribers: async () => db.subscribers,
  onUser: async (cb) => { watchers.add(cb); cb(user); return () => watchers.delete(cb) },
  signIn: async () => setUser({ email: 'demo', isAdmin: true }),
  signOut: async () => setUser(null),
}
