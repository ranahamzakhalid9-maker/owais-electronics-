export type Img = { url: string; thumb: string }
/** `image` is the position in `images` to show when this colour is picked. */
export type Color = { name: string; hex: string; image: number }

export type Product = {
  id: string
  slug: string
  name: string
  category: string
  brand: string
  price: number
  /** Original price. null = no discount. */
  compareAt: number | null
  description: string
  images: Img[]
  colors: Color[]
  /** Phone makes, e.g. "iPhone", "Samsung". Drives the phone filter. */
  fits: string[]
  /** Exact models, e.g. "iPhone 15". Drives search by phone model. */
  models: string[]
  /** null = the shop has not entered a count yet, so none is shown. */
  stock: number | null
  /** Units on confirmed orders. Only order confirmation changes it. */
  sold: number
  featured: boolean
  trending: boolean
  active: boolean
  createdAt: number
  sample?: boolean
}

export type Category = { id: string; name: string; image: string; order: number }

export type Settings = {
  name: string
  tagline: string
  whatsapp: string
  phone: string
  email: string
  address: string
  hours: string
  facebook: string
  instagram: string
  tiktok: string
  announcements: string[]
  homeCity: string
  homeFee: number
  otherFee: number
  freeOver: number | null
  deliveryInfo: string
  returnsInfo: string
  /** Goes up on every catalogue change so shoppers' cached catalogue refreshes. */
  catalogVersion: number
}

export const STATUSES = ['new', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'] as const
export type Status = (typeof STATUSES)[number]
/** Statuses in which the order's units have left the shop's stock. */
export const holdsStock = (s: Status) => s !== 'new' && s !== 'cancelled'

export type OrderItem = { productId: string; name: string; color: string; price: number; qty: number; image: string }
export type Customer = { name: string; phone: string; city: string; address: string; note: string }
export type Order = {
  id: string
  createdAt: number
  status: Status
  customer: Customer
  items: OrderItem[]
  subtotal: number
  delivery: number
  total: number
  payment: 'cod'
}

export type Review = {
  id: string
  productId: string
  productName: string
  name: string
  rating: number
  text: string
  status: 'pending' | 'approved'
  createdAt: number
}
export type Subscriber = { id: string; email: string; createdAt: number }
export type AdminUser = { email: string; isAdmin: boolean }

/** Everything the app needs from storage. Firebase and the browser demo both implement it. */
export interface Backend {
  mode: 'firebase' | 'demo'
  getSettings(): Promise<Settings | null>
  saveSettings(s: Settings): Promise<void>
  listProducts(includeHidden?: boolean): Promise<Product[]>
  saveProduct(p: Product): Promise<void>
  deleteProduct(p: Product): Promise<void>
  listCategories(): Promise<Category[]>
  saveCategory(c: Category): Promise<void>
  deleteCategory(id: string): Promise<void>
  uploadImage(file: File): Promise<Img>
  createOrder(o: Order): Promise<void>
  listOrders(): Promise<Order[]>
  setOrderStatus(id: string, next: Status): Promise<void>
  listReviews(all?: boolean): Promise<Review[]>
  addReview(r: Omit<Review, 'id' | 'status' | 'createdAt'>): Promise<void>
  approveReview(id: string): Promise<void>
  deleteReview(id: string): Promise<void>
  subscribe(email: string): Promise<void>
  listSubscribers(): Promise<Subscriber[]>
  onUser(cb: (u: AdminUser | null) => void): Promise<() => void>
  signIn(email: string, password: string): Promise<void>
  signOut(): Promise<void>
}
