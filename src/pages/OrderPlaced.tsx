import { Link, useLocation } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import type { Order } from '../lib/types'
import { useMeta } from '../lib/meta'
import { useShop } from '../lib/store'
import { orderMessage } from '../lib/util'
import NotFound from './NotFound'

export default function OrderPlaced() {
  const st = useLocation().state as { order: Order; url: string; saved: boolean } | null
  const { settings } = useShop()
  useMeta({ title: 'Send your order', noindex: true })
  if (!st) return <NotFound what="There is no order to show here" />
  return (
    <div className="wrap grid max-w-6xl gap-10 py-12 lg:grid-cols-2 lg:py-20">
      <div>
        <h1 className="text-[clamp(2rem,4.5vw,3.4rem)]">One step left: press send</h1>
        <p className="mt-4 max-w-md text-lg text-mute">Your order {st.order.id} is written out in WhatsApp. The shop starts on it once you send the message.</p>
        {!st.saved && <p role="alert" className="mt-4 max-w-md rounded-xl bg-field p-4 font-semibold">The connection was too slow to save a copy with the shop, so the WhatsApp message is the only record. Make sure you send it.</p>}
        {!settings.whatsapp && <p className="mt-4 max-w-md rounded-xl bg-field p-4">The shop has not added its WhatsApp number yet, so WhatsApp will ask you to choose a chat.</p>}
        <div className="mt-7 flex flex-wrap gap-3"><a href={st.url} target="_blank" rel="noopener" className="btn btn-wa min-h-14 px-6 text-lg"><MessageCircle size={22} />Open WhatsApp</a><Link to="/shop" className="btn btn-line min-h-14">Keep shopping</Link></div>
      </div>
      <figure className="rounded-3xl bg-field p-5"><figcaption className="mb-3 font-semibold">Your message</figcaption><pre className="whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-[#d9f2dd] p-5 font-sans text-[.98rem] text-night">{orderMessage(st.order, settings.name).replace(/\*/g, '')}</pre></figure>
    </div>
  )
}
