// Reads public shop data over Firestore's REST API, under the same security rules as any visitor.
const plain = (v) =>
  'stringValue' in v ? v.stringValue : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue
    : 'arrayValue' in v ? (v.arrayValue.values ?? []).map(plain) : 'mapValue' in v ? doc(v.mapValue) : null
const doc = (d) => Object.fromEntries(Object.entries(d.fields ?? {}).map(([k, v]) => [k, plain(v)]))
const base = () => `https://firestore.googleapis.com/v1/projects/${process.env.VITE_FIREBASE_PROJECT_ID}/databases/(default)/documents`
const key = () => `?key=${process.env.VITE_FIREBASE_API_KEY}`
export const configured = () => !!process.env.VITE_FIREBASE_PROJECT_ID

export async function products(slug) {
  const filters = [['active', { booleanValue: true }], ...(slug ? [['slug', { stringValue: slug }]] : [])]
    .map(([fieldPath, value]) => ({ fieldFilter: { field: { fieldPath }, op: 'EQUAL', value } }))
  const r = await fetch(`${base()}:runQuery${key()}`, { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'products' }], where: { compositeFilter: { op: 'AND', filters } } } }) })
  if (!r.ok) throw new Error(`Firestore ${r.status}`)
  return (await r.json()).filter((x) => x.document).map((x) => doc(x.document))
}
export async function settings() {
  const r = await fetch(`${base()}/settings/store${key()}`)
  return r.ok ? doc(await r.json()) : {}
}
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
