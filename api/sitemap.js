import { configured, esc, products } from './_firestore.js'

export async function GET(req) {
  const { origin } = new URL(req.url)
  const list = configured() ? await products().catch(() => []) : []
  const paths = ['/', '/shop', '/help', ...new Set(list.map((p) => `/shop/${p.category}`)), ...list.map((p) => `/product/${p.slug}`)]
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${esc(origin + p)}</loc></url>`).join('')}</urlset>`, { headers: { 'content-type': 'application/xml', 'cache-control': 'public, s-maxage=3600' } })
}
