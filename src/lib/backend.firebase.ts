import { initializeApp } from 'firebase/app'
// The "lite" Firestore client is a fraction of the size, which matters on mobile data.
import { collection, deleteDoc, doc, getDoc, getDocs, getFirestore, increment, limit, orderBy, query, runTransaction, setDoc, where, writeBatch } from 'firebase/firestore/lite'
import type { Backend, Category, Img, Order, Product, Review, Settings, Subscriber } from './types'
import { holdsStock } from './types'
import { shrink } from './image'

const env = import.meta.env
const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET, messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID, appId: env.VITE_FIREBASE_APP_ID,
})
const db = getFirestore(app)
const col = (n: string) => collection(db, n)
const settingsRef = doc(db, 'settings', 'store')
const bump = { catalogVersion: increment(1) }
// Auth and Storage load only when an admin needs them.
const auth = () => import('firebase/auth').then((m) => ({ m, a: m.getAuth(app) }))
const storage = () => import('firebase/storage').then((m) => ({ m, s: m.getStorage(app) }))

async function rows<T>(q: Parameters<typeof getDocs>[0]): Promise<T[]> {
  return (await getDocs(q)).docs.map((d) => ({ ...(d.data() as object), id: d.id }) as T)
}
/** Writes a catalogue change and tells shoppers' browsers to refetch, in one step. */
async function change(fn: (b: ReturnType<typeof writeBatch>) => void) {
  const b = writeBatch(db)
  fn(b)
  b.set(settingsRef, bump, { merge: true })
  await b.commit()
}
async function removeFile(url: string) {
  if (!url.includes('firebasestorage')) return
  const { m, s } = await storage()
  await m.deleteObject(m.ref(s, url)).catch(() => {})
}

export const firebase: Backend = {
  mode: 'firebase',
  getSettings: async () => ((await getDoc(settingsRef)).data() as Settings | undefined) ?? null,
  saveSettings: async ({ catalogVersion: _, ...s }) => setDoc(settingsRef, { ...s, ...bump }, { merge: true }),
  listProducts: (hidden) => rows<Product>(hidden ? col('products') : query(col('products'), where('active', '==', true))),
  saveProduct: (p) => change((b) => b.set(doc(db, 'products', p.id), p)),
  deleteProduct: async (p) => {
    await change((b) => b.delete(doc(db, 'products', p.id)))
    await Promise.all(p.images.flatMap((i: Img) => [removeFile(i.url), removeFile(i.thumb)]))
  },
  listCategories: () => rows<Category>(query(col('categories'), orderBy('order'))),
  saveCategory: (c) => change((b) => b.set(doc(db, 'categories', c.id), c)),
  deleteCategory: (id) => change((b) => b.delete(doc(db, 'categories', id))),
  uploadImage: async (file) => {
    const { m, s } = await storage()
    const id = crypto.randomUUID()
    const up = async (max: number, name: string) => {
      const r = m.ref(s, `products/${name}.webp`)
      await m.uploadBytes(r, await shrink(file, max), { contentType: 'image/webp', cacheControl: 'public,max-age=31536000,immutable' })
      return m.getDownloadURL(r)
    }
    const [url, thumb] = await Promise.all([up(1200, id), up(480, `${id}-s`)])
    return { url, thumb }
  },
  createOrder: (o) => setDoc(doc(db, 'orders', o.id), o),
  listOrders: () => rows<Order>(query(col('orders'), orderBy('createdAt', 'desc'), limit(500))),
  setOrderStatus: (id, next) =>
    runTransaction(db, async (t) => {
      const ref = doc(db, 'orders', id)
      const order = (await t.get(ref)).data() as Order | undefined
      if (!order) throw new Error('This order no longer exists.')
      const dir = Number(holdsStock(next)) - Number(holdsStock(order.status))
      if (dir) {
        const units = new Map<string, number>()
        order.items.forEach((i) => units.set(i.productId, (units.get(i.productId) ?? 0) + i.qty))
        const snaps = await Promise.all([...units.keys()].map((pid) => t.get(doc(db, 'products', pid))))
        snaps.forEach((s) => {
          if (!s.exists()) return
          const p = s.data() as Product
          const n = units.get(s.id)! * dir
          t.update(s.ref, { sold: Math.max(0, p.sold + n), stock: p.stock === null ? null : Math.max(0, p.stock - n) })
        })
        t.set(settingsRef, bump, { merge: true })
      }
      t.update(ref, { status: next })
    }),
  listReviews: async (all) =>
    (await rows<Review>(all ? col('reviews') : query(col('reviews'), where('status', '==', 'approved'), limit(300)))).sort((a, b) => b.createdAt - a.createdAt),
  addReview: (r) => setDoc(doc(col('reviews')), { ...r, status: 'pending', createdAt: Date.now() }),
  approveReview: (id) => setDoc(doc(db, 'reviews', id), { status: 'approved' }, { merge: true }),
  deleteReview: (id) => deleteDoc(doc(db, 'reviews', id)),
  subscribe: (email) => setDoc(doc(col('subscribers')), { email, createdAt: Date.now() }),
  listSubscribers: () => rows<Subscriber>(query(col('subscribers'), orderBy('createdAt', 'desc'))),
  onUser: async (cb) => {
    const { m, a } = await auth()
    return m.onAuthStateChanged(a, async (u) => {
      if (!u) return cb(null)
      const isAdmin = await getDoc(doc(db, 'admins', u.uid)).then((d) => d.exists(), () => false)
      cb({ email: u.email ?? '', isAdmin })
    })
  },
  signIn: async (email, password) => {
    const { m, a } = await auth()
    await m.signInWithEmailAndPassword(a, email, password).catch((e) => {
      const known: Record<string, string> = {
        'auth/invalid-credential': 'Email or password is wrong.',
        'auth/too-many-requests': 'Too many tries. Wait a few minutes, then sign in again.',
        'auth/network-request-failed': 'No connection. Check your internet and sign in again.',
      }
      throw new Error(known[e.code] ?? 'Could not sign in. Check your email address and try again.')
    })
  },
  signOut: async () => { const { m, a } = await auth(); await m.signOut(a) },
}
