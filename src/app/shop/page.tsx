import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@/generated/prisma/client'
import QuoteForm from '@/components/QuoteForm'
import ShopSwitcher from '@/components/ShopSwitcher'
import PartIcon from '@/components/PartIcon'
import { money, km } from '@/lib/format'
import { haversineKm } from '@/lib/geo'
import { bridgeEnabled } from '@/lib/bridge/client'

export const dynamic = 'force-dynamic'

const VIEWS = {
  new: 'New',
  quoted: 'Quoted',
  won: 'Won',
} as const
type View = keyof typeof VIEWS

const URGENCY: Record<string, { label: string; chip: string }> = {
  SAME_DAY: { label: 'Needs it today', chip: 'chip chip-pink' },
  FEW_DAYS: { label: 'Within a few days', chip: 'chip chip-yellow' },
  FLEXIBLE: { label: 'No rush', chip: 'chip chip-cyan' },
}

function StatCard({
  label, value, hint, accent = false,
}: { label: string; value: string; hint?: string; accent?: boolean }) {
  return (
    <div className={`card p-4 ${accent ? 'border-pink/40' : ''}`}>
      <p className="text-[11px] font-medium text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tracking-tight ${accent ? 'grad' : ''}`}>
        {value}
      </p>
      {hint && <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{hint}</p>}
    </div>
  )
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg
          key={n}
          viewBox="0 0 20 20"
          className={`h-3 w-3 ${n <= Math.round(rating) ? 'text-yellow' : 'text-line'}`}
          fill="currentColor"
        >
          <path d="M10 1.8l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L2.2 7.5l5.4-.8z" />
        </svg>
      ))}
    </span>
  )
}

export default async function ShopDashboard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const canRead = bridgeEnabled()
  const view: View = (typeof sp.view === 'string' && sp.view in VIEWS ? sp.view : 'new') as View

  const shops = await prisma.shop.findMany({
    select: { id: true, name: true, city: true },
    orderBy: { name: 'asc' },
  })
  const shopId = typeof sp.shop === 'string' ? sp.shop : shops[0]?.id
  const shop = await prisma.shop.findUnique({ where: { id: shopId ?? '' } })
    ?? (shops[0] ? await prisma.shop.findUnique({ where: { id: shops[0].id } }) : null)

  if (!shop) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 text-sm text-muted">
        No shops are seeded yet.
      </div>
    )
  }

  const matching: Prisma.RepairRequestWhereInput = {
    status: { in: ['OPEN', 'QUOTED'] },
    partType: { slug: { in: shop.specialties } },
  }

  const [requests, pins, labours, quotesSent, wonCount, pipeline, wonValue, wonJobs, alerts] =
    await Promise.all([
      prisma.repairRequest.findMany({
        where: matching,
        include: {
          device: { include: { brand: true } },
          partType: true,
          quotes: { where: { shopId: shop.id } },
        },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
      prisma.pincode.findMany(),
      prisma.labourRate.findMany(),
      prisma.quote.count({ where: { shopId: shop.id } }),
      prisma.quote.count({ where: { shopId: shop.id, status: 'ACCEPTED' } }),
      prisma.quote.aggregate({
        where: { shopId: shop.id, status: 'SENT' },
        _sum: { totalPrice: true },
      }),
      prisma.quote.aggregate({
        where: { shopId: shop.id, status: 'ACCEPTED' },
        _sum: { totalPrice: true },
      }),
      prisma.quote.findMany({
        where: { shopId: shop.id, status: 'ACCEPTED' },
        include: {
          request: { include: { device: { include: { brand: true } }, partType: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.notification.count({ where: { shopId: shop.id } }),
    ])

  const pinMap = new Map(pins.map((p) => [p.code, p]))
  const labourMap = new Map(labours.map((l) => [l.partTypeId + '|' + l.category, l]))

  // market reference, so a shop can quote in one click
  const refs = await prisma.partPriceRef.findMany({
    where: {
      deviceId: { in: requests.map((r) => r.deviceId) },
      partTypeId: { in: requests.map((r) => r.partTypeId) },
      grade: 'OEM',
    },
  })
  const refKey = (d: string, p: string) => d + '|' + p
  const refMap = new Map(refs.map((r) => [refKey(r.deviceId, r.partTypeId), r]))

  const unquoted = requests.filter((r) => r.quotes.length === 0)
  const quoted = requests.filter((r) => r.quotes.length > 0)
  const shown = view === 'new' ? unquoted : view === 'quoted' ? quoted : []

  const winRate = quotesSent > 0 ? Math.round((wonCount / quotesSent) * 100) : null

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      {/* ------------------------------------------------ shop profile card */}
      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight">{shop.name}</h1>
              {shop.verified ? (
                <span className="chip chip-cyan">verified</span>
              ) : (
                <span className="chip chip-yellow">unverified</span>
              )}
              {shop.isSample && <span className="chip chip-pink">sample record</span>}
            </div>
            <p className="mt-1 text-xs text-muted">
              {shop.address}, {shop.city} {shop.pincode}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
              <Stars rating={shop.rating} />
              <span>
                {shop.rating.toFixed(1)} · {shop.ratingCount} ratings
              </span>
              <span>·</span>
              <span>serves {shop.serviceRadiusKm} km</span>
              <span>·</span>
              <span>{shop.specialties.length} services</span>
            </div>
          </div>
          <ShopSwitcher shops={shops} current={shop.id} />
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line pt-3">
          {shop.specialties.map((s) => (
            <span key={s} className="rounded-lg border border-line px-2 py-0.5 text-[10px] text-muted">
              {s.replace(/-/g, ' ')}
            </span>
          ))}
        </div>
      </div>

      {/* ---------------------------------------------------- stat cards */}
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard
          label="New requests"
          value={String(unquoted.length)}
          hint="matching your services, not yet quoted"
          accent={unquoted.length > 0}
        />
        <StatCard label="Awaiting reply" value={String(quoted.length)} hint="you have quoted" />
        <StatCard
          label="Jobs won"
          value={String(wonCount)}
          hint={winRate === null ? 'no quotes sent yet' : `${winRate}% of quotes accepted`}
        />
        <StatCard
          label="Quoted value"
          value={money(pipeline._sum.totalPrice ?? 0)}
          hint="still open"
        />
        <StatCard
          label="Won value"
          value={money(wonValue._sum.totalPrice ?? 0)}
          hint={`${alerts} alerts received`}
        />
      </div>

      {/* --------------------------------------------------------- tabs */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {(Object.keys(VIEWS) as View[]).map((v) => {
          const count = v === 'new' ? unquoted.length : v === 'quoted' ? quoted.length : wonCount
          return (
            <Link
              key={v}
              href={`/shop?shop=${shop.id}&view=${v}`}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                view === v
                  ? 'bg-pink text-white'
                  : 'border border-line text-muted hover:text-foreground'
              }`}
            >
              {VIEWS[v]}
              <span className={view === v ? 'ml-1.5 opacity-80' : 'ml-1.5 text-muted'}>
                {count}
              </span>
            </Link>
          )
        })}
        <Link
          href="/outbox"
          className="ml-auto text-[11px] text-muted underline hover:text-foreground"
        >
          See the alerts sent to shops
        </Link>
      </div>

      {/* ------------------------------------------------------ won jobs */}
      {view === 'won' && (
        <section className="mt-4">
          {wonJobs.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="text-sm font-medium">No jobs won yet.</p>
              <p className="mt-1.5 text-xs text-muted">
                When a customer accepts your quote it appears here, with their contact details.
              </p>
            </div>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {wonJobs.map((q) => (
                <li key={q.id} className="card border-cyan/40 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {q.request.device.brand.name} {q.request.device.name}
                      </p>
                      <p className="text-xs text-muted">{q.request.partType.name}</p>
                    </div>
                    <span className="chip chip-cyan shrink-0">won</span>
                  </div>
                  <p className="mt-2 text-lg font-semibold tracking-tight">
                    {money(q.totalPrice)}
                  </p>
                  <div className="mt-2 rounded-lg bg-surface-2 p-2.5 text-xs">
                    <p className="font-medium">{q.request.customerName}</p>
                    <p className="font-mono text-[11px] text-muted">{q.request.phone}</p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {q.request.pincode} · {q.request.city}
                    </p>
                  </div>
                  <p className="mt-2 font-mono text-[10px] text-muted">{q.request.publicId}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* ------------------------------------------------ request cards */}
      {view !== 'won' && (
        <section className="mt-4">
          {shown.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="text-sm font-medium">
                {view === 'new'
                  ? 'No new requests matching your services.'
                  : 'You have not quoted on anything yet.'}
              </p>
              <p className="mt-1.5 text-xs text-muted">
                Requests appear here automatically when a customer near you needs a repair you
                handle. Create one from the{' '}
                <Link href="/" className="underline hover:text-foreground">customer side</Link> to
                see this screen working.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {shown.map((r) => {
                const origin = pinMap.get(r.pincode)
                const dist = origin
                  ? haversineKm(origin.lat, origin.lng, shop.lat, shop.lng)
                  : null
                const ref = refMap.get(refKey(r.deviceId, r.partTypeId))
                const lab = labourMap.get(r.partTypeId + '|' + r.device.category)
                const suggestPart = ref
                  ? Math.round(((ref.minPrice + ref.maxPrice) / 2) * 1.2)
                  : 1000
                const suggestLabour = lab ? Math.round((lab.minPrice + lab.maxPrice) / 2) : 400
                const mine = r.quotes[0]
                const urgency = URGENCY[r.urgency] ?? URGENCY.FEW_DAYS

                return (
                  <li key={r.id} className="card p-4">
                    <div className="flex flex-wrap items-start gap-3">
                      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-surface-2 text-pinksoft">
                        <PartIcon kind={r.partType.illustration} className="h-7 w-7" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {r.device.brand.name} {r.device.name}
                        </p>
                        <p className="truncate text-xs text-muted">{r.partType.name}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className={urgency.chip}>{urgency.label}</span>
                          {dist !== null && (
                            <span className="chip chip-cyan">{km(dist)} away</span>
                          )}
                          {r.inWarranty && (
                            <span className="chip chip-yellow">under warranty</span>
                          )}
                          <span className="text-[10px] text-muted">{r.pincode}</span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="rounded-lg border border-line px-2 py-0.5 font-mono text-[10px]">
                          {r.publicId}
                        </span>
                        <p className="mt-1.5 text-[10px] text-muted">
                          market ≈ {money(suggestPart + suggestLabour)}
                        </p>
                      </div>
                    </div>

                    {r.description && (
                      <p className="mt-3 rounded-lg bg-surface-2 p-2.5 text-xs leading-relaxed text-muted">
                        &ldquo;{r.description}&rdquo;
                      </p>
                    )}

                    {mine ? (
                      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3">
                        <span className="chip chip-yellow">quote sent</span>
                        <span className="text-sm font-semibold">{money(mine.totalPrice)}</span>
                        <span className="text-[11px] text-muted">
                          {mine.partGrade.toLowerCase()} part · {mine.warrantyMonths} month
                          warranty · ready in {mine.turnaroundHours} h
                        </span>
                        <span className="ml-auto text-[11px] text-muted">
                          waiting for the customer
                        </span>
                      </div>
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
      )}

      <p className="mt-6 text-center text-[11px] leading-relaxed text-muted">
        Login and shop verification arrive in a later phase — for now pick a shop above to see its
        queue. A customer&rsquo;s phone number is shown only after they accept your quote.
      </p>
    </div>
  )
}
