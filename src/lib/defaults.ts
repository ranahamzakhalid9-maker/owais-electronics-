import type { Category, Img, Product, Settings } from './types'

/** Shown until the shop owner saves real details in Admin > Settings. */
export const defaultSettings: Settings = {
  name: 'Owais Electronics',
  tagline: 'Panels and adapters for your iPhone.',
  whatsapp: '923165842818',
  phone: 'Add your phone number',
  email: 'Add your email',
  address: 'Add your shop address',
  hours: 'Add your opening hours',
  facebook: '',
  instagram: '',
  tiktok: '',
  announcements: ['Pay cash when your order arrives', 'Order in a minute on WhatsApp'],
  homeCity: 'Islamabad',
  homeFee: 200,
  otherFee: 300,
  freeOver: null,
  deliveryInfo: 'Write your delivery areas and delivery times here, in Admin > Settings.',
  returnsInfo: 'Write your return and warranty policy here, in Admin > Settings.',
  catalogVersion: 0,
}

const im = (n: string): Img => ({ url: `/products/${n}.webp`, thumb: `/products/${n}-s.webp` })

export const starterCategories: Category[] = [
  { id: 'iphone-panels', name: 'iPhone panels', image: im('panel-17-pro-max').thumb, order: 0 },
  { id: 'adapters', name: 'Adapters', image: im('adapter-45w').thumb, order: 1 },
]

export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// Newest first. Prices as given by the shop owner.
const PANELS: [model: string, price: number][] = [
  ['iPhone 17 Pro Max', 35000], ['iPhone 17 Pro', 30000], ['iPhone 16 Pro Max', 26000], ['iPhone 16 Pro', 24000], ['iPhone 15 Pro Max', 22000],
  ['iPhone 15 Pro', 20000], ['iPhone 14 Pro Max', 18000], ['iPhone 14 Pro', 16000], ['iPhone 13 Pro Max', 15000], ['iPhone 13 Pro', 13000],
]
const ADAPTERS: [watts: number, price: number][] = [[45, 5000], [30, 3500], [20, 2000]]

/** The shop's real catalogue. Only the pictures are samples, until real photos are uploaded. */
export const starterProducts = (): Product[] => {
  const t = Date.UTC(2026, 11, 23)
  const base = { compareAt: null, colors: [], stock: null, sold: 0, trending: false, active: true, sample: true }
  return [
    ...PANELS.map(([model, price], i) => ({
      ...base, id: `panel-${slugify(model)}`, slug: `dd-panel-${slugify(model)}`, name: `DD panel for ${model}`, category: 'iphone-panels', brand: 'DD', price,
      description: `Replacement DD display panel for ${model}. Check the exact model of your phone before you order: Pro and Pro Max panels are different sizes.`,
      images: [im(`panel-${slugify(model.replace('iPhone ', ''))}`), im('panel-back')], fits: ['iPhone'], models: [model], featured: i === 0, createdAt: t - i * 3600_000,
    })),
    ...ADAPTERS.map(([w, price], i) => ({
      ...base, id: `anker-${w}w`, slug: `anker-${w}w-adapter`, name: `Anker ${w}W adapter`, category: 'adapters', brand: 'Anker', price,
      description: `Anker wall adapter rated at ${w} watts. Ask us on WhatsApp if you are not sure which wattage your phone needs.`,
      images: [im(`adapter-${w}w`)], fits: [], models: [], featured: true, createdAt: t - (20 + i) * 3600_000,
    })),
  ]
}
