import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import QuoteForm from '@/components/QuoteForm'
import { money, km } from '@/lib/format'
import { haversineKm } from '@/lib/geo'
import { bridgeEnabled } from '@/lib/bridge/client'

export const dynamic = 'force-dynamic'

export default async function ShopDashboard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const canRead = bridgeEnabled()
  const shops = await prisma.shop.findMany({ orderBy: { name: 'asc' } })
  const shopId = typeof sp.shop === 'string' ? sp.shop : shops[0]?.id
  const shop = shops.find((s) => s.id === shopId) ?? shops[0]

  if (!shop) {
    return <div className="mx-auto max-w-3xl px-4 py-10 text-sm text-muted">No shops seeded.</div>
  }

  const requests = await prisma.repairRequest.findMany({
    where: {
      status: { in: ['OPEN', 'QUOTED'] },
      partType: { slug: { in: shop.specialties } },
    },
    include: {
      device: { include: { brand: true } },
      partType: true,
      quotes: { where: { shopId: shop.id } },
    },
    orderBy: { createdAt: 'desc' },
    take: 25,
  })

  const pins = await prisma.pincode.findMany()
  const pinMap = new Map(pins.map((p) => [p.code, p]))

  // suggest a price from the market reference so the shop can quote in one click
  const refs = await prisma.partPriceRef.findMany({
    where: {
      deviceId: { in: requests.map((r) => r.deviceId) },
      partTypeId: { in: requests.map((r) => r.partTypeId) },
      grade: 'OEM',
    },
  })
  const labours = await prisma.labourRate.findMany()
  const refKey = (d: string, p: string) => d + '|' + p
  const refMap = new Map(refs.map((r) => [refKey(r.deviceId, r.partTypeId), r]))
  const labourMap = new Map(labours.map((l) => [l.partTypeId + '|' + l.category, l]))

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Shop dashboard</h1>
      <p className="mt-1.5 text-sm text-muted">
        Repair requests from customers near you. Send a price and the customer compares it with the
        other shops.
      </p>

      <div className="card mt-5 flex flex-wrap items-center gap-3 p-4">
        <span className="text-xs font-medium text-muted">Viewing as</span>
        <div className="flex flex-wrap gap-1.5">
          {shops.map((s) => (
            <Link
              key={s.id}
              href={`/shop?shop=${s.id}`}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                s.id === shop.id
                  ? 'bg-pink text-background'
                  : 'border border-line text-muted hover:text-foreground'
              }`}
            >
              {s.name}
            </Link>
          ))}
        </div>
        <p className="w-full text-[11px] text-muted">
          Login comes in a later phase — pick a shop to see its queue. Alerts for these requests
          are listed in the{' '}
          <Link href="/outbox" className="underline hover:text-foreground">outbox</Link>.
        </p>
      </div>

      <section className="mt-6">
        <h2 className="mb-3 text-base font-semibold">
          {requests.length} open {requests.length === 1 ? 'request' : 'requests'} matching your
          services
        </h2>

        {requests.length === 0 ? (
          <div className="card p-6 text-center text-sm text-muted">
            No open requests yet. Create one from the{' '}
            <Link href="/" className="underline hover:text-foreground">customer side</Link> to test
            this screen.
          </div>
        ) : (
          <ul className="space-y-3">
            {requests.map((r) => {
              const origin = pinMap.get(r.pincode)
              const dist = origin ? haversineKm(origin.lat, origin.lng, shop.lat, shop.lng) : null
              const ref = refMap.get(refKey(r.deviceId, r.partTypeId))
              const lab = labourMap.get(r.partTypeId + '|' + r.device.category)
              const suggestPart = ref ? Math.round((ref.minPrice + ref.maxPrice) / 2 * 1.2) : 1000
              const suggestLabour = lab ? Math.round((lab.minPrice + lab.maxPrice) / 2) : 400
              const mine = r.quotes[0]

              return (
                <li key={r.id} className="card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold">
                        {r.device.brand.name} {r.device.name}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {r.partType.name} &middot; {r.pincode}
                        {dist !== null ? ` · ${km(dist)} away` : ''}
                        {r.urgency === 'SAME_DAY' ? ' · needs it today' : ''}
                        {r.inWarranty ? ' · under warranty' : ''}
                      </p>
                    </div>
                    <span className="rounded-lg border border-line px-2 py-0.5 font-mono text-[11px]">
                      {r.publicId}
                    </span>
                  </div>

                  {r.description && (
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      &ldquo;{r.description}&rdquo;
                    </p>
                  )}

                  {mine ? (
                    <p className="mt-3 border-t border-line pt-3 text-xs">
                      <span className="font-medium text-yellowsoft">
                        Quote sent: {money(mine.totalPrice)}
                      </span>
                      <span className="text-muted"> · {mine.warrantyMonths} month warranty</span>
                    </p>
                  ) : (
                    <QuoteForm
                      requestId={r.id}
                      shopId={shop.id}
                      suggestPart={suggestPart}
                      suggestLabour={suggestLabour}
                      canRead={canRead}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
