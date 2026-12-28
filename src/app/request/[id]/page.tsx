import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { acceptQuote } from '@/lib/actions'
import { money, km, gradeLabel } from '@/lib/format'
import { haversineKm } from '@/lib/geo'

export const dynamic = 'force-dynamic'

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const req = await prisma.repairRequest.findUnique({
    where: { publicId: id },
    include: {
      device: { include: { brand: true } },
      partType: true,
      quotes: { include: { shop: true }, orderBy: { totalPrice: 'asc' } },
    },
  })
  if (!req) notFound()

  const origin = await prisma.pincode.findUnique({ where: { code: req.pincode } })
  const matching = await prisma.shop.count({
    where: { isActive: true, specialties: { has: req.partType.slug } },
  })
  const accepted = req.quotes.find((q) => q.status === 'ACCEPTED')
  const cheapest = req.quotes[0]

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/" className="text-xs text-muted hover:text-foreground">&larr; Home</Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {req.device.brand.name} {req.device.name}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {req.partType.name} &middot; {req.pincode} {req.city}
            {req.inWarranty ? ' · under warranty' : ''}
          </p>
        </div>
        <span className="rounded-lg border border-line px-2.5 py-1 font-mono text-xs">
          {req.publicId}
        </span>
      </div>

      {req.description && (
        <p className="mt-4 rounded-xl border border-line bg-surface p-3.5 text-sm leading-relaxed">
          &ldquo;{req.description}&rdquo;
        </p>
      )}

      <section className="mt-7">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-base font-semibold">
            {req.quotes.length} {req.quotes.length === 1 ? 'quote' : 'quotes'} received
          </h2>
          {req.quotes.length > 1 && cheapest && (
            <p className="text-xs text-muted">
              Spread:{' '}
              <span className="font-medium text-foreground">
                {money(req.quotes[req.quotes.length - 1].totalPrice - cheapest.totalPrice)}
              </span>{' '}
              between cheapest and costliest
            </p>
          )}
        </div>

        {req.quotes.length === 0 ? (
          <div className="card p-6 text-center">
            <p className="text-sm font-medium">Waiting for shops to reply</p>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-muted">
              Your request went to {matching} shops that handle {req.partType.name.toLowerCase()}.
              Quotes usually arrive within a few hours.
            </p>
            {process.env.NODE_ENV !== 'production' && (
              <p className="mt-4 text-[11px] text-muted">
                Testing this build? Open the{' '}
                <Link href="/shop" className="underline hover:text-foreground">shop dashboard</Link>{' '}
                and send a quote as a shop.
              </p>
            )}
          </div>
        ) : (
          <ul className="space-y-3">
            {req.quotes.map((q, i) => {
              const dist = origin ? haversineKm(origin.lat, origin.lng, q.shop.lat, q.shop.lng) : null
              const isBest = i === 0 && !accepted
              return (
                <li
                  key={q.id}
                  className={`card p-4 ${q.status === 'ACCEPTED' ? 'border-2 border-yellow' : isBest ? 'border-2 border-pink' : ''}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
                        {q.shop.name}
                        {q.shop.verified && (
                          <span className="rounded chip chip-yellow">
                            Verified
                          </span>
                        )}
                        {q.status === 'ACCEPTED' && (
                          <span className="rounded bg-yellow px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            Accepted
                          </span>
                        )}
                        {isBest && (
                          <span className="rounded bg-pink px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            Lowest price
                          </span>
                        )}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        &#9733; {q.shop.rating.toFixed(1)} ({q.shop.ratingCount}) &middot; {q.shop.address}
                        {dist !== null ? ` · ${km(dist)}` : ''}
                      </p>
                    </div>
                    <p className="text-xl font-semibold">{money(q.totalPrice)}</p>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-4">
                    <div><span className="text-muted">Part </span><span className="font-medium">{money(q.partPrice)}</span></div>
                    <div><span className="text-muted">Labour </span><span className="font-medium">{money(q.labourPrice)}</span></div>
                    <div><span className="text-muted">Quality </span><span className="font-medium">{gradeLabel(q.partGrade)}</span></div>
                    <div><span className="text-muted">Warranty </span><span className="font-medium">{q.warrantyMonths} mo</span></div>
                  </div>

                  {q.note && <p className="mt-2.5 text-xs leading-relaxed text-muted">{q.note}</p>}

                  <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-line pt-3">
                    <p className="text-xs text-muted">Ready in ~{q.turnaroundHours} hours</p>
                    {accepted ? (
                      q.status === 'ACCEPTED' ? (
                        <a href={`tel:${q.shop.phone}`} className="rounded-lg bg-yellow px-3.5 py-1.5 text-xs font-semibold text-white ">
                          Call {q.shop.phone}
                        </a>
                      ) : null
                    ) : (
                      <form action={acceptQuote}>
                        <input type="hidden" name="quoteId" value={q.id} />
                        <button className="rounded-lg btn px-3.5 py-1.5 text-xs">
                          Accept this quote
                        </button>
                      </form>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
