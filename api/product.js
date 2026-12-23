import { configured, esc, products, settings } from './_firestore.js'

/** Puts the product's name, price and photo in the page itself, so links shared on WhatsApp and Facebook show a preview. */
export async function GET(req) {
  const url = new URL(req.url)
  let html = await (await fetch(new URL('/index.html', url))).text()
  let status = 200
  try {
    const slug = url.searchParams.get('slug')
    if (configured() && slug) {
      const [[p], s] = await Promise.all([products(slug), settings()])
      if (p) {
        const page = `${url.origin}/product/${encodeURIComponent(p.slug)}`
        const title = `${p.name}, Rs ${p.price.toLocaleString('en-PK')} | ${s.name ?? 'Owais Electronics'}`
        const text = String(p.description ?? '').slice(0, 155)
        const img = p.images?.[0]?.url ? new URL(p.images[0].url, url.origin).href : `${url.origin}/og.jpg`
        html = html
          .replace(/<title>[^]*?<\/title>/, () => `<title>${esc(title)}</title>`)
          .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${esc(text)}" />`)
          .replace('<!--meta-->', () => `<link rel="canonical" href="${esc(page)}" /><meta property="og:type" content="website" /><meta property="og:title" content="${esc(title)}" /><meta property="og:description" content="${esc(text)}" /><meta property="og:image" content="${esc(img)}" /><meta property="og:url" content="${esc(page)}" />`)
      } else status = 404
    }
  } catch (e) { console.error(e) } // The page still works without the preview tags.
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, s-maxage=300, stale-while-revalidate=86400' } })
}
