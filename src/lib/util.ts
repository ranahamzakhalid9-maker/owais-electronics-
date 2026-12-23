import type { Order, Product, Settings } from './types'

const nf = new Intl.NumberFormat('en-PK')
export const rs = (n: number) => `Rs ${nf.format(Math.round(n))}`
export const off = (p: Product) => (p.compareAt && p.compareAt > p.price ? Math.round((1 - p.price / p.compareAt) * 100) : 0)
/** Bundled images are stored as "/products/..." and must follow the site's base path. */
export const src = (u: string) => (u.startsWith('/') ? import.meta.env.BASE_URL + u.slice(1) : u)
export const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
export const when = (t: number) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true })

/** Accepts 0300 1234567, +92 300 1234567, 92300... and returns 923001234567, or null. */
export function pkMobile(raw: string): string | null {
  const d = raw.replace(/\D/g, '').replace(/^00/, '').replace(/^92/, '').replace(/^0/, '')
  return /^3\d{9}$/.test(d) ? `92${d}` : null
}

/** 923001234567 becomes 0300 1234567, the way people write it. */
export const localPhone = (n: string) => n.replace(/^92(\d{3})(\d{7})$/, '0$1 $2')
/** Contact lines the owner has filled in. Empty ones never show to shoppers. */
export const contactLines = (s: Settings) => [s.address, s.phone, s.whatsapp && `WhatsApp ${localPhone(s.whatsapp)}`, s.email, s.hours].filter(Boolean)

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
export function deliveryFee(s: Settings, city: string, subtotal: number): number | null {
  if (s.freeOver !== null && subtotal >= s.freeOver) return 0
  if (!city.trim()) return null
  return same(city, s.homeCity) ? s.homeFee : s.otherFee
}

export function orderId() {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  const d = new Date()
  const r = [...crypto.getRandomValues(new Uint8Array(5))].map((x) => abc[x % abc.length]).join('')
  return `OE${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${r}`
}

/** With no number saved, WhatsApp opens and asks which chat to send to. */
export const waLink = (number: string, text: string) => `https://wa.me/${pkMobile(number) ?? number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`

export function orderMessage(o: Order, shop: string) {
  const c = o.customer
  return [
    `*New order for ${shop}*`, `Order no: ${o.id}`, '',
    `*Customer*`, `Name: ${c.name}`, `Phone: ${c.phone}`, `Address: ${c.address}, ${c.city}`, ...(c.note ? [`Note: ${c.note}`] : []), '',
    `*Items*`,
    ...o.items.flatMap((i, n) => [`${n + 1}. ${i.name}${i.color ? ` (${i.color})` : ''}`, `    ${i.qty} x ${rs(i.price)} = ${rs(i.price * i.qty)}`]), '',
    `Subtotal: ${rs(o.subtotal)}`, `Delivery: ${o.delivery ? rs(o.delivery) : 'Free'}`, `*Total: ${rs(o.total)}*`, 'Payment: Cash on delivery',
  ].join('\n')
}

/** Every word must match somewhere: name, brand, category, phone make or model. */
export function matches(p: Product, q: string) {
  const hay = [p.name, p.brand, p.category, ...p.fits, ...p.models].join(' ').toLowerCase()
  const flat = hay.replace(/\s/g, '')
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  return words.every((w) => hay.includes(w)) || flat.includes(words.join(''))
}
export const errText = (e: unknown) =>
  (e as { code?: string })?.code === 'permission-denied' ? 'You do not have permission for this. Sign in with the admin account.'
    : e instanceof Error && !('code' in e) ? e.message : 'That did not go through. Check your connection and try again.'
