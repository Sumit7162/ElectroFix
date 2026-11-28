import Link from 'next/link'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { buildComparison, SHOP_RADIUS_KM, CENTRE_RADIUS_KM, type Urgency } from '@/lib/compare'
import { money, moneyRange, gradeLabel, gradeNote } from '@/lib/format'
import PartIcon from '@/components/PartIcon'
import DeviceDiagram from '@/components/DeviceDiagram'
import NearbyPanel from '@/components/NearbyPanel'
import PriceBars, { type PriceRoute } from '@/components/PriceBars'
import { serviceCentreSearch, serviceCentreEmbed, mapsEmbed } from '@/lib/maps'

export const dynamic = 'force-dynamic'

const A = {
  ONLINE: { text: 'text-violet', ring: 'ring-violet', soft: 'bg-violet/8', dot: 'bg-violet' },
  LOCAL: { text: 'text-yellow', ring: 'ring-yellow', soft: 'bg-yellow/8', dot: 'bg-yellow' },
  SERVICE_CENTER: { text: 'text-cyan', ring: 'ring-cyan', soft: 'bg-cyan/8', dot: 'bg-cyan' },
} as const

export default async function ComparePage({
  params, searchParams,
}: {
  params: Promise<{ device: string; part: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { device: deviceSlug, part: partSlug } = await params
  const sp = await searchParams
  const pin = typeof sp.pin === 'string' ? sp.pin : undefined
  const lat = typeof sp.lat === 'string' ? Number(sp.lat) : undefined
  const lng = typeof sp.lng === 'string' ? Number(sp.lng) : undefined
  const urgency = (typeof sp.urgency === 'string' ? sp.urgency : 'FEW_DAYS') as Urgency
  const inWarranty = sp.warranty === '1'

  const c = await buildComparison({
    deviceSlug, partSlug, pincode: pin, lat, lng, inWarranty, urgency,
  })
  if (!c) notFound()

  const { device, partType, online, local, service, recommendation: rec } = c
  const acc = A[rec.choice]
  const qs = new URLSearchParams({ device: deviceSlug, part: partSlug, pin: pin ?? '', urgency })
  if (lat && lng) { qs.set('lat', String(lat)); qs.set('lng', String(lng)) }
  if (inWarranty) qs.set('warranty', '1')

  const mid = (a: number, b: number) => Math.round((a + b) / 2)
  const routes: PriceRoute[] = [
    online.available && {
      key: 'ONLINE' as const,
      label: 'Buy the part yourself',
      value: mid(online.totalMin!, online.totalMax!),
      min: online.totalMin, max: online.totalMax,
      note: 'Part delivered in 3–5 days, then a technician fits it. You pick the quality grade.',
      recommended: rec.choice === 'ONLINE',
    },
    local.available && {
      key: 'LOCAL' as const,
      label: 'Nearby repair shop',
      value: mid(local.estMin, local.estMax),
      min: local.estMin, max: local.estMax,
      note: 'Usually same day. Price is an estimate until shops send a real quote.',
      recommended: rec.choice === 'LOCAL',
    },
    service.available && {
      key: 'SERVICE_CENTER' as const,
      label: 'Brand service centre',
      value: service.price,
      note: `Genuine part and official warranty, about ${service.turnaroundDays} days.`,
      recommended: rec.choice === 'SERVICE_CENTER',
    },
  ].filter(Boolean) as PriceRoute[]

  const where = c.origin
    ? c.usingGps
      ? `${c.origin.area || c.origin.city || 'your location'}`
      : `${c.origin.area || c.origin.city} ${c.origin.code}`
    : ''

  return (
    <div className="mx-auto max-w-7xl px-4 py-7">
      <Link href="/" className="text-xs font-medium text-muted hover:text-pink">
        &larr; Start over
      </Link>

      {/* ---------------------------------------------------------- header */}
      <header className="card mt-3 flex flex-wrap items-center gap-5 p-5">
        <PartIcon kind={partType.illustration} className="h-14 w-14 shrink-0 text-pink" />
        <div className="min-w-[220px] flex-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            {device.brand.name} {device.name}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {partType.name}
            {device.releaseYear ? ` · ${device.releaseYear}` : ''}
            {where && (
              <>
                {' · '}
                {where}
                {c.usingGps && <span className="chip chip-pink ml-1.5">GPS</span>}
              </>
            )}
            {inWarranty && <span className="chip chip-cyan ml-1.5">in warranty</span>}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {device.resaleValue && (
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-muted">Device worth</p>
              <p className="text-sm font-bold">&asymp; {money(device.resaleValue)}</p>
            </div>
          )}
          <DeviceDiagram
            category={device.category}
            hotspot={partType.hotspot}
            className="h-20 w-28 text-muted"
          />
        </div>
      </header>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          {/* -------------------------------------------- recommendation */}
          <section className={`card ring-2 ${acc.ring} overflow-hidden`}>
            <div className={`${acc.soft} px-5 py-4`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${acc.dot}`} />
                <span className="text-[11px] font-bold uppercase tracking-widest text-muted">
                  Our recommendation
                </span>
                {rec.savingsVsOfficial !== null && rec.savingsVsOfficial > 0 && rec.choice === 'LOCAL' && (
                  <span className="chip chip-yellow">saves ~{money(rec.savingsVsOfficial)}</span>
                )}
              </div>
              <h2 className="mt-2 text-xl font-bold tracking-tight">{rec.title}</h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{rec.reason}</p>
            </div>

            {rec.cautions.length > 0 && (
              <ul className="space-y-2 px-5 py-4">
                {rec.cautions.map((t, i) => (
                  <li key={i} className="flex gap-2.5 text-xs leading-relaxed text-muted">
                    <span className="mt-[3px] text-yellow">&#9888;</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* ---------------------------------------------- price chart */}
          <div className="mt-5">
            <PriceBars routes={routes} />
          </div>

          {/* ------------------------------------------- the three routes */}
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {/* A */}
            <section className={`card p-4 ${rec.choice === 'ONLINE' ? 'ring-2 ' + A.ONLINE.ring : ''}`}>
              <p className={`text-[10px] font-bold uppercase tracking-widest ${A.ONLINE.text}`}>
                A · Buy the part
              </p>
              {online.available ? (
                <>
                  <p className="mt-3 text-xl font-bold">
                    {moneyRange(online.totalMin!, online.totalMax!)}
                  </p>
                  <p className="text-[11px] text-muted">part + fitting</p>
                  <dl className="mt-3 space-y-1 border-t border-line pt-3 text-[11px]">
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted">{gradeLabel(online.grade!)}</dt>
                      <dd className="font-semibold">{moneyRange(online.partMin!, online.partMax!)}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted">Fitting</dt>
                      <dd className="font-semibold">{moneyRange(online.labourMin!, online.labourMax!)}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted">Wait</dt>
                      <dd className="font-semibold">3&ndash;5 days</dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-[10px] leading-relaxed text-muted">
                    You carry the risk of ordering the wrong part.
                  </p>
                </>
              ) : (
                <p className="mt-3 text-xs text-muted">No price reference yet.</p>
              )}
            </section>

            {/* B */}
            <section className={`card p-4 ${rec.choice === 'LOCAL' ? 'ring-2 ' + A.LOCAL.ring : ''}`}>
              <p className={`text-[10px] font-bold uppercase tracking-widest ${A.LOCAL.text}`}>
                B · Nearby shop
              </p>
              {local.available ? (
                <>
                  <p className="mt-3 text-xl font-bold">{moneyRange(local.estMin, local.estMax)}</p>
                  <p className="text-[11px] text-muted">all-in estimate</p>
                  <dl className="mt-3 space-y-1 border-t border-line pt-3 text-[11px]">
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted">Part + labour</dt>
                      <dd className="font-semibold">included</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted">Wait</dt>
                      <dd className="font-semibold">same day &ndash; 2 days</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted">Warranty</dt>
                      <dd className="font-semibold">1&ndash;6 months</dd>
                    </div>
                  </dl>
                  <Link href={`/request/new?${qs.toString()}`} className="btn mt-3 block px-3 py-2 text-center text-xs">
                    Get real quotes
                  </Link>
                </>
              ) : (
                <p className="mt-3 text-xs text-muted">
                  No platform shop within {SHOP_RADIUS_KM} km &mdash; see the live list on the right.
                </p>
              )}
            </section>

            {/* C */}
            <section className={`card p-4 ${rec.choice === 'SERVICE_CENTER' ? 'ring-2 ' + A.SERVICE_CENTER.ring : ''}`}>
              <p className={`text-[10px] font-bold uppercase tracking-widest ${A.SERVICE_CENTER.text}`}>
                C · Service centre
              </p>
              {service.available ? (
                <>
                  <p className="mt-3 text-xl font-bold">{money(service.price)}</p>
                  <p className="flex items-center gap-1.5 text-[11px] text-muted">
                    <span className={service.verified ? 'chip chip-cyan' : 'chip chip-yellow'}>
                      {service.verified ? 'Verified' : 'Estimate'}
                    </span>
                    official price
                  </p>
                  <dl className="mt-3 space-y-1 border-t border-line pt-3 text-[11px]">
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted">Part</dt>
                      <dd className="font-semibold">Original only</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted">Wait</dt>
                      <dd className="font-semibold">{service.turnaroundDays} days</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted">Warranty</dt>
                      <dd className="font-semibold">Official</dd>
                    </div>
                  </dl>
                  {c.origin && (
                    <a href={serviceCentreSearch(device.brand.name, c.origin)} target="_blank"
                      rel="noreferrer" className="btn-ghost mt-3 block px-3 py-2 text-center text-xs">
                      Find centre on Maps
                    </a>
                  )}
                </>
              ) : (
                <p className="mt-3 text-xs text-muted">No published price for this repair.</p>
              )}
            </section>
          </div>

          {/* ------------------------------------------------ part grades */}
          {c.grades.length > 0 && (
            <section className="card mt-5 p-5">
              <h3 className="text-base font-bold">Part quality and price</h3>
              <p className="mt-1 text-xs text-muted">
                What a {partType.name.toLowerCase()} costs for this model, by grade.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[540px] text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-[10px] uppercase tracking-wider text-muted">
                      <th className="pb-2 font-semibold">Grade</th>
                      <th className="pb-2 font-semibold">Price</th>
                      <th className="pb-2 font-semibold">What it means</th>
                      <th className="pb-2 font-semibold">Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.grades.map((g) => (
                      <tr key={g.grade} className="border-b border-line/70 last:border-0">
                        <td className="whitespace-nowrap py-2.5 pr-4 font-semibold">{gradeLabel(g.grade)}</td>
                        <td className="whitespace-nowrap py-2.5 pr-4">{moneyRange(g.minPrice, g.maxPrice)}</td>
                        <td className="py-2.5 pr-4 text-xs text-muted">{gradeNote(g.grade)}</td>
                        <td className="py-2.5">
                          {g.verified && g.sourceUrl ? (
                            <a href={g.sourceUrl} target="_blank" rel="noreferrer"
                              className="chip chip-cyan whitespace-nowrap hover:underline">Verified</a>
                          ) : g.verified ? (
                            <span className="chip chip-cyan">Verified</span>
                          ) : (
                            <span className="chip chip-yellow">Estimate</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-muted">
                <span className="chip chip-cyan">Verified</span> comes from a published price list,
                linked above. <span className="chip chip-yellow">Estimate</span> is derived from the
                market tier and still needs checking.
              </p>
            </section>
          )}

          {/* ------------------------------------------------------- maps */}
          {c.origin && (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <section className="card overflow-hidden">
                <div className="px-5 py-4">
                  <h3 className="text-sm font-bold">Your area</h3>
                  <p className="mt-1 text-[11px] text-muted">
                    Everything on this page is measured from here, within {SHOP_RADIUS_KM} km.
                  </p>
                </div>
                <iframe
                  title="Your area"
                  src={mapsEmbed(c.origin.lat, c.origin.lng, 13)}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-52 w-full border-0 border-t border-line"
                />
              </section>

              <section className="card overflow-hidden">
                <div className="px-5 py-4">
                  <h3 className="text-sm font-bold">
                    {device.brand.name} centres · {CENTRE_RADIUS_KM} km
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">
                    Looked up live, so the address and hours are always current. We never store
                    centre addresses.
                  </p>
                </div>
                <iframe
                  title={`${device.brand.name} service centres`}
                  src={serviceCentreEmbed(device.brand.name, c.origin)}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-52 w-full border-0 border-t border-line"
                />
              </section>
            </div>
          )}
        </div>

        {/* ------------------------------------------------ live sidebar */}
        <div className="lg:sticky lg:top-20 lg:self-start">
          {c.origin ? (
            <Suspense
              fallback={
                <aside className="card p-5">
                  <h3 className="text-sm font-semibold">Shops near you</h3>
                  <p className="mt-2 text-xs text-muted">Searching your area&hellip;</p>
                </aside>
              }
            >
              <NearbyPanel
                lat={c.origin.lat}
                lng={c.origin.lng}
                radiusKm={SHOP_RADIUS_KM}
                category={device.category === 'LAPTOP' ? 'LAPTOP' : 'PHONE'}
                place={{ area: c.origin.area, city: c.origin.city, code: c.origin.code }}
              />
            </Suspense>
          ) : (
            <aside className="card p-5">
              <h3 className="text-sm font-semibold">Shops near you</h3>
              <p className="mt-2 text-xs text-muted">Share your location to see shops around you.</p>
            </aside>
          )}
        </div>
      </div>
    </div>
  )
}
