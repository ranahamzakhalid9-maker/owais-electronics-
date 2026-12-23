import { useShop } from '../lib/store'
import { useMeta } from '../lib/meta'
import { contactLines, rs, waLink } from '../lib/util'
export default function Help() {
  const { settings: s } = useShop()
  useMeta({ title: 'Delivery, returns and contact' })
  const row = 'grid gap-2 border-t border-line py-7 md:grid-cols-[16rem_1fr]'
  return (
    <div className="wrap max-w-5xl py-12 lg:py-16">
      <h1 className="mb-10 text-[clamp(2rem,4.5vw,3.4rem)]">Delivery, returns and contact</h1>
      <section className={row}><h2 className="text-2xl">Delivery</h2><div className="space-y-3"><p>{s.homeCity}: <b>{rs(s.homeFee)}</b>. Other cities: <b>{rs(s.otherFee)}</b>.{s.freeOver !== null && <> Free from <b>{rs(s.freeOver)}</b>.</>}</p><p className="whitespace-pre-line text-mute">{s.deliveryInfo}</p></div></section>
      <section className={row}><h2 className="text-2xl">Payment</h2><p>Cash on delivery.</p></section>
      <section className={row}><h2 className="text-2xl">Returns and warranty</h2><p className="whitespace-pre-line text-mute">{s.returnsInfo || 'Ask us on WhatsApp about returns and warranty before you order.'}</p></section>
      <section className={row}><h2 className="text-2xl">Contact</h2><div><address className="space-y-1 not-italic">{contactLines(s).map((l) => <p key={l}>{l}</p>)}</address><a className="btn btn-wa mt-5" target="_blank" rel="noopener" href={waLink(s.whatsapp, `Hello ${s.name}, I have a question.`)}>Chat on WhatsApp</a></div></section>
    </div>
  )
}
