import { useEffect } from 'react'
import { useShop } from './store'

const tag = (sel: string, make: () => HTMLElement) => {
  let el = document.head.querySelector<HTMLElement>(sel)
  if (!el) document.head.append((el = make()))
  return el
}
const meta = (attr: 'name' | 'property', key: string, content: string) => tag(`meta[${attr}="${key}"]`, () => { const m = document.createElement('meta'); m.setAttribute(attr, key); return m }).setAttribute('content', content)

/** Title, description, canonical link, share tags and structured data for the current page. */
export function useMeta(o: { title: string; description?: string; image?: string; jsonLd?: object; noindex?: boolean }) {
  const { settings } = useShop()
  const title = `${o.title} | ${settings.name}`
  const description = o.description ?? 'DD display panels for iPhone 13 Pro to 17 Pro Max and Anker adapters. Order on WhatsApp and pay cash on delivery.'
  const ld = o.jsonLd ? JSON.stringify(o.jsonLd) : ''
  useEffect(() => {
    document.title = title
    const url = location.origin + location.pathname
    meta('name', 'description', description)
    meta('name', 'robots', o.noindex ? 'noindex' : 'index,follow')
    meta('property', 'og:title', title)
    meta('property', 'og:description', description)
    meta('property', 'og:url', url)
    meta('property', 'og:type', 'website')
    if (o.image) meta('property', 'og:image', new URL(o.image, location.href).href)
    tag('link[rel="canonical"]', () => { const l = document.createElement('link'); l.setAttribute('rel', 'canonical'); return l }).setAttribute('href', url)
    document.getElementById('ld')?.remove()
    if (ld) { const s = document.createElement('script'); s.id = 'ld'; s.type = 'application/ld+json'; s.textContent = ld; document.head.append(s) }
  }, [title, description, ld, o.image, o.noindex])
}
