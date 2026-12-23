import { Link } from 'react-router-dom'
import { useMeta } from '../lib/meta'
export default function NotFound({ what = 'There is no page at this address' }) {
  useMeta({ title: 'Page not found', noindex: true })
  return <div className="wrap py-28 text-center"><h1 className="mx-auto max-w-2xl text-4xl">{what}</h1><Link to="/shop" className="btn btn-ink mt-7">Browse the shop</Link></div>
}
