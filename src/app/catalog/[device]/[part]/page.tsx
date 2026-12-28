import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import PartIcon from '@/components/PartIcon'
import PartPhotoCard from '@/components/PartPhotoCard'
import { photosFor } from '@/lib/part-photos'
import { money, moneyRange, gradeLabel, gradeNote } from '@/lib/format'
import { GRADES } from '@/lib/catalog'

export const dynamic = 'force-dynamic'

const RISK_CHIP: Record<string, string> = {
  LOW: 'chip chip-cyan',
  MEDIUM: 'chip chip-yellow',
  HIGH: 'chip chip-pink',
}

function Spec({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line py-2 last:border-b-0">
      <span className="text-xs text-muted">{label}</span>
      <span className="text-right text-xs font-medium">{value}</span>
    </div>
  )
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ device: string; part: string }>
}) {
  const { device: deviceSlug, part: partSlug } = await params

  const [device, partType] = await Promise.all([
    prisma.device.findUnique({ where: { slug: deviceSlug }, include: { brand: true } }),
    prisma.partType.findUnique({ where: { slug: partSlug } }),
  ])
  if (!device || !partType) notFound()

  const [refs, labour, official, otherParts] = await Promise.all([
    prisma.partPriceRef.findMany({
      where: { deviceId: device.id, partTypeId: partType.id },
    }),
    prisma.labourRate.findFirst({
      where: { partTypeId: partType.id, category: device.category },
    }),
    prisma.officialPrice.findUnique({
      where: { deviceId_partTypeId: { deviceId: device.id, partTypeId: partType.id } },
    }),
    prisma.partPriceRef.findMany({
      where: { deviceId: device.id, grade: 'OEM', partTypeId: { not: partType.id } },
      include: { partType: true },
      orderBy: { partType: { sortOrder: 'asc' } },
      take: 8,
    }),
  ])

  if (refs.length === 0) notFound()

  const byGrade = new Map(refs.map((r) => [r.grade, r]))
  const ordered = GRADES.map((g) => byGrade.get(g)).filter(Boolean) as typeof refs
  const headline = byGrade.get('OEM') ?? ordered[0]

  const fitMin = labour?.minPrice ?? 0
  const fitMax = labour?.maxPrice ?? 0
  const allInMin = headline.minPrice + fitMin
  const allInMax = headline.maxPrice + fitMax

  const savesVsCentre = official ? official.price - allInMin : null
  const worthIt =
    device.resaleValue && allInMin > device.resaleValue * 0.6 ? device.resaleValue : null

  const photos = photosFor(partType.slug)
  const label = `${device.brand.name} ${device.name}`

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Suspense>
      <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
        <Link href="/catalog" className="hover:text-foreground">Catalogue</Link>
        <span>/</span>
        <Link
          href={`/catalog?brand=${encodeURIComponent(device.brand.name)}`}
          className="hover:text-foreground"
        >
          {device.brand.name}
        </Link>
        <span>/</span>
        <Link
          href={`/catalog?q=${encodeURIComponent(device.name)}`}
          className="hover:text-foreground"
        >
          {device.name}
        </Link>
        <span>/</span>
        <span className="text-foreground">{partType.name}</span>
      </nav>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        {/* ---------------------------------------------------- main column */}
        <div>
          <div className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-start gap-4">
              <div className="grid h-24 w-24 shrink-0 place-items-center rounded-2xl bg-surface-2 text-pinksoft">
                <PartIcon kind={partType.illustration} className="h-14 w-14" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
                  {device.brand.name}
                  {device.releaseYear ? ` · ${device.releaseYear}` : ''}
                  {device.category === 'LAPTOP' ? ' · Laptop' : ' · Phone'}
                </p>
                <h1 className="mt-0.5 text-2xl font-semibold tracking-tight">{device.name}</h1>
                <p className="mt-0.5 text-sm text-muted">{partType.name} replacement</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className={headline.verified ? 'chip chip-cyan' : 'chip chip-yellow'}>
                    {headline.verified ? 'Verified price' : 'Estimated price'}
                  </span>
                  <span className={RISK_CHIP[partType.risk] ?? 'chip'}>
                    {partType.risk.toLowerCase()} risk
                  </span>
                  {partType.boardPaired && <span className="chip chip-pink">paired to board</span>}
                  {partType.diyFriendly && (
                    <span className="chip chip-cyan">a local shop can fit this</span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-surface-2 p-4">
              <p className="text-[11px] text-muted">Typical all-in cost at a local shop</p>
              <p className="text-2xl font-semibold tracking-tight">
                {moneyRange(allInMin, allInMax)}
              </p>
              <p className="mt-1 text-[11px] text-muted">
                {gradeLabel(headline.grade)} part {moneyRange(headline.minPrice, headline.maxPrice)}
                {fitMax > 0 ? ` + fitting ${moneyRange(fitMin, fitMax)}` : ''}
              </p>
            </div>

            {partType.explainer && (
              <div className="mt-5">
                <h2 className="text-sm font-semibold">What this repair involves</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{partType.explainer}</p>
              </div>
            )}

            {partType.symptoms.length > 0 && (
              <div className="mt-5">
                <h2 className="text-sm font-semibold">You probably need this if</h2>
                <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {partType.symptoms.map((s) => (
                    <li key={s} className="flex gap-2 text-xs leading-relaxed text-muted">
                      <span className="mt-[3px] h-1.5 w-1.5 shrink-0 rounded-full bg-pink" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {photos.length > 0 && (
            <div className="card mt-5 p-5 sm:p-6">
              <h2 className="text-sm font-semibold">What this part looks like</h2>
              <p className="mt-1 text-xs text-muted">
                Example photos. The part in your {device.name} may look different.
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {photos.slice(0, 2).map((p) => <PartPhotoCard key={p.src} photo={p} />)}
              </div>
            </div>
          )}

          {/* ------------------------------------------- price by grade */}
          <div className="card mt-5 p-5 sm:p-6">
            <h2 className="text-sm font-semibold">Price by part quality</h2>
            <p className="mt-1 text-xs text-muted">
              The same repair costs very different amounts depending on which grade of part is
              fitted. Shops do not always say which one they are quoting for — ask.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left">
                <thead>
                  <tr className="border-b border-line text-[11px] uppercase tracking-wide text-muted">
                    <th className="pb-2 font-medium">Grade</th>
                    <th className="pb-2 font-medium">Part</th>
                    <th className="pb-2 font-medium">+ Fitting</th>
                    <th className="pb-2 font-medium">All-in</th>
                    <th className="pb-2 font-medium">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {ordered.map((r) => (
                    <tr key={r.grade} className="border-b border-line last:border-b-0 align-top">
                      <td className="py-2.5 pr-3">
                        <p className="text-xs font-semibold">{gradeLabel(r.grade)}</p>
                        <p className="mt-0.5 max-w-[190px] text-[10px] leading-relaxed text-muted">
                          {gradeNote(r.grade)}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 text-xs">{moneyRange(r.minPrice, r.maxPrice)}</td>
                      <td className="py-2.5 pr-3 text-xs text-muted">
                        {fitMax > 0 ? moneyRange(fitMin, fitMax) : '—'}
                      </td>
                      <td className="py-2.5 pr-3 text-xs font-semibold">
                        {moneyRange(r.minPrice + fitMin, r.maxPrice + fitMax)}
                      </td>
                      <td className="py-2.5 text-[10px] text-muted">
                        <span className={r.verified ? 'chip chip-cyan' : 'chip chip-yellow'}>
                          {r.verified ? 'Verified' : 'Estimate'}
                        </span>
                        <span className="mt-1 block">
                          as of {r.asOf.toLocaleDateString('en-IN', {
                            day: 'numeric', month: 'short', year: 'numeric',
                          })}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ------------------------------------------- other repairs */}
          {otherParts.length > 0 && (
            <div className="card mt-5 p-5 sm:p-6">
              <h2 className="text-sm font-semibold">Other repairs for the {device.name}</h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {otherParts.map((o) => (
                  <Link
                    key={o.partType.slug}
                    href={`/catalog/${device.slug}/${o.partType.slug}`}
                    className="flex items-center gap-3 rounded-xl border border-line p-3 transition hover:border-pink"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-pinksoft">
                      <PartIcon kind={o.partType.illustration} className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium">{o.partType.name}</span>
                      <span className="block text-[11px] text-muted">
                        from {money(o.minPrice)}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ---------------------------------------------------- side column */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:h-fit">
          <div className="card p-5">
            <h2 className="text-sm font-semibold">Compare all three routes</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              This page prices the part. The comparison adds nearby shops and the authorised
              service centre, then recommends one with a reason.
            </p>
            <Link
              href={`/compare/${device.slug}/${partType.slug}`}
              className="btn mt-3 block rounded-lg px-4 py-2.5 text-center text-sm"
            >
              Compare and get a verdict
            </Link>
            <Link
              href={`/request/new?device=${device.slug}&part=${partType.slug}`}
              className="btn-ghost mt-2 block rounded-lg px-4 py-2 text-center text-xs"
            >
              Ask nearby shops for a real price
            </Link>
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-semibold">At a glance</h2>
            <div className="mt-2">
              <Spec label="Device" value={label} />
              {device.releaseYear && <Spec label="Released" value={device.releaseYear} />}
              {device.resaleValue && (
                <Spec label="Worth today (used)" value={money(device.resaleValue)} />
              )}
              <Spec label="Part" value={partType.name} />
              <Spec label="Repair risk" value={partType.risk.toLowerCase()} />
              <Spec
                label="Paired to mainboard"
                value={partType.boardPaired ? 'Yes' : 'No'}
              />
              <Spec
                label="Local shop can fit"
                value={partType.diyFriendly ? 'Yes' : 'Specialist only'}
              />
              <Spec
                label="Fitting charge"
                value={fitMax > 0 ? moneyRange(fitMin, fitMax) : 'Not recorded'}
              />
              <Spec
                label="Service centre"
                value={
                  official
                    ? `${money(official.price)} · ${official.turnaroundDays} day${official.turnaroundDays === 1 ? '' : 's'}`
                    : 'No published price'
                }
              />
              <Spec label="Grades priced" value={`${ordered.length} of 5`} />
            </div>
          </div>

          {(savesVsCentre !== null && savesVsCentre > 0) && (
            <div className="card border-cyan/40 p-5">
              <p className="text-xs font-semibold text-cyan">
                A local shop saves about {money(savesVsCentre)}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                Against the published service-centre price of {money(official!.price)}. The centre
                still wins on warranty and on parts paired to the mainboard.
              </p>
            </div>
          )}

          {worthIt && (
            <div className="card border-pink/40 p-5">
              <p className="text-xs font-semibold text-pinksoft">Worth repairing?</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                The cheapest route here is more than 60% of what this device is worth second-hand
                ({money(worthIt)}). Replacing it may be the better buy.
              </p>
            </div>
          )}

          {partType.boardPaired && (
            <div className="card border-yellow/40 p-5">
              <p className="text-xs font-semibold text-yellowsoft">Paired to the mainboard</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                This part is serial-paired to the board. A third-party replacement can disable
                features or show an &ldquo;unknown part&rdquo; warning. The authorised centre can
                re-pair it; most independent shops cannot.
              </p>
            </div>
          )}
        </aside>
      </div>
      </Suspense>
    </div>
  )
}
