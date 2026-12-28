import { Suspense } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import DeviceImage from '@/components/DeviceImage'
import PartIcon from '@/components/PartIcon'
import { deviceWithRepairs } from '@/lib/catalog'
import { money, moneyRange } from '@/lib/format'
import { devicePhoto } from '@/lib/device-photos'
import { priceInfo } from '@/lib/device-prices'
import { buyLinks } from '@/lib/buy-links'
import { deviceSpecs, specRows } from '@/lib/device-specs'
import { photosFor } from '@/lib/part-photos'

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

export default async function DevicePage({
  params,
}: {
  params: Promise<{ device: string }>
}) {
  const { device: slug } = await params
  const data = await deviceWithRepairs(slug)
  if (!data) notFound()

  const { device, repairs } = data
  const price = priceInfo(device.slug, device.priceVerified)
  const specs = deviceSpecs(device.slug)
  const rows = specs ? specRows(specs, device.category) : []
  const photo = device.imageUrl ? devicePhoto(device.slug) : null
  const cheapest = repairs.length
    ? Math.min(...repairs.flatMap((r) => r.grades.map((g) => g.minPrice + r.labourMin)))
    : null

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
        <span className="text-foreground">{device.name}</span>
      </nav>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div>
          {/* ------------------------------------------- product header */}
          <div className="card overflow-hidden">
            <div className="grid gap-0 sm:grid-cols-[340px_1fr]">
              <div className={`flex flex-col ${device.imageUrl ? 'bg-white p-5' : 'bg-surface-2'}`}>
                <DeviceImage
                  brand={device.brand.name}
                  model={device.name}
                  category={device.category}
                  imageUrl={device.imageUrl}
                  className="aspect-square w-full"
                />
                {photo?.similar && (
                  <p className="mt-3 rounded bg-surface-2 px-2 py-1.5 text-center text-xs font-medium">
                    Similar model shown: {photo.similar}. Yours may look different.
                  </p>
                )}
                {photo && (
                  <p className="mt-3 text-center text-[10px] text-muted">
                    Photo:{' '}
                    <a href={photo.source} target="_blank" rel="noreferrer" className="underline">
                      {photo.author}
                    </a>
                    {', '}
                    {photo.licenseUrl ? (
                      <a href={photo.licenseUrl} target="_blank" rel="noreferrer" className="underline">
                        {photo.license}
                      </a>
                    ) : photo.license}
                    {', resized'}
                  </p>
                )}
              </div>
              <div className="p-5">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
                  {device.brand.name}
                </p>
                <h1 className="mt-0.5 text-2xl font-semibold tracking-tight">{device.name}</h1>
                {device.modelNumber && (
                  <p className="mt-0.5 font-mono text-[11px] text-muted">{device.modelNumber}</p>
                )}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="chip chip-cyan">
                    {device.category === 'LAPTOP' ? 'Laptop' : 'Phone'}
                  </span>
                  {device.releaseYear && (
                    <span className="rounded-lg border border-line px-2 py-0.5 text-[10px] text-muted">
                      released {device.releaseYear}
                    </span>
                  )}
                </div>

                <div className="mt-4 rounded-xl bg-surface-2 p-3.5">
                  <div className="flex items-center gap-2">
                    <p className="text-[11px] text-muted">Device price</p>
                    {device.priceMin != null && (
                      <span className={device.priceVerified ? 'chip chip-cyan' : 'chip chip-yellow'}>
                        {price.label}
                      </span>
                    )}
                  </div>
                  {device.priceMin != null && device.priceMax != null ? (
                    <p className="text-2xl font-semibold tracking-tight">
                      {moneyRange(device.priceMin, device.priceMax)}
                    </p>
                  ) : (
                    <p className="text-sm text-muted">Not priced yet</p>
                  )}
                  {device.priceMin != null && price.note && (
                    <p className="mt-1 text-[11px] text-muted">
                      {price.note}
                      {price.sourceUrl && (
                        <>
                          {' '}
                          <a href={price.sourceUrl} target="_blank" rel="noreferrer" className="underline">Source</a>
                        </>
                      )}
                    </p>
                  )}
                  {cheapest !== null && (
                    <p className="mt-1 text-[11px] text-muted">
                      Repairs on this model start at {money(cheapest)} — {repairs.length} priced
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {buyLinks(device.brand.name, device.name).map((l) => (
                      <a
                        key={l.shop}
                        href={l.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn rounded-lg px-4 py-2 text-xs"
                      >
                        Buy on {l.shop}
                      </a>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted">
                    Opens a search on the shop&rsquo;s site. Older models may be sold out.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ------------------------------------------- specifications */}
          {specs && rows.length > 0 && (
            <section className="card mt-5 p-5">
              <h2 className="text-base font-semibold">What&rsquo;s inside</h2>
              {rows.some((r) => r.values.length > 1) && (
                <p className="mt-1 text-xs text-muted">
                  This model was sold in more than one version, so check which one you have.
                </p>
              )}
              <dl className="mt-3">
                {rows.map((r) => (
                  <div
                    key={r.key}
                    className="grid gap-1 border-b border-line py-2.5 text-sm last:border-b-0 sm:grid-cols-[160px_1fr]"
                  >
                    <dt className="text-muted">{r.label}</dt>
                    <dd className="min-w-0 break-words font-medium">
                      {r.values.map((v) => <span key={v} className="block">{v}</span>)}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-[11px] text-muted">
                Source:{' '}
                <a href={specs.sourceUrl} target="_blank" rel="noreferrer" className="underline">
                  {specs.source}
                </a>
              </p>
            </section>
          )}

          {/* ------------------------------------------- repairs */}
          <div className="mt-5">
            <h2 className="text-sm font-semibold">Repairs priced for this model</h2>
            <p className="mt-1 text-xs text-muted">
              Each price is the part plus the typical fitting charge. Open one for the full
              breakdown by part quality.
            </p>

            {repairs.length === 0 ? (
              <div className="card mt-3 p-8 text-center text-sm text-muted">
                No repair is priced for this model yet.
              </div>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {repairs.map((r) => {
                  const oem = r.grades.find((g) => g.grade === 'OEM') ?? r.grades[0]
                  const lo = Math.min(...r.grades.map((g) => g.minPrice)) + r.labourMin
                  const partPhoto = photosFor(r.slug)[0]
                  const hi = Math.max(...r.grades.map((g) => g.maxPrice)) + r.labourMax
                  return (
                    <Link
                      key={r.slug}
                      href={`/catalog/${device.slug}/${r.slug}`}
                      className="card group p-4 transition hover:border-pink"
                    >
                      <div className="flex items-start gap-3">
                        <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white text-pinksoft">
                          {partPhoto ? (
                            <Image
                              src={partPhoto.src}
                              alt=""
                              width={partPhoto.width}
                              height={partPhoto.height}
                              sizes="80px"
                              className="h-20 w-20 object-contain p-1"
                            />
                          ) : (
                            <PartIcon kind={r.illustration} className="h-9 w-9" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold group-hover:text-pinksoft">
                            {r.name}
                          </p>
                          <p className="text-[11px] text-muted">
                            {r.grades.length} grade{r.grades.length === 1 ? '' : 's'} priced
                          </p>
                        </div>
                      </div>

                      <p className="mt-2.5 text-base font-semibold tracking-tight">
                        {moneyRange(lo, hi)}
                      </p>
                      <p className="text-[10px] text-muted">
                        all-in · {oem ? `${oem.grade.toLowerCase()} from ${money(oem.minPrice)}` : ''}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className={RISK_CHIP[r.risk] ?? 'chip'}>
                          {r.risk.toLowerCase()} risk
                        </span>
                        {r.boardPaired && <span className="chip chip-pink">paired to board</span>}
                        {r.officialPrice && (
                          <span className="ml-auto text-[10px] text-muted">
                            centre {money(r.officialPrice)}
                          </span>
                        )}
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* ---------------------------------------------------- side */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:h-fit">
          <div className="card p-5">
            <h2 className="text-sm font-semibold">At a glance</h2>
            <div className="mt-2">
              <Spec label="Brand" value={device.brand.name} />
              <Spec label="Model" value={device.name} />
              {device.modelNumber && <Spec label="Model number" value={device.modelNumber} />}
              <Spec
                label="Type"
                value={device.category === 'LAPTOP' ? 'Laptop' : 'Phone'}
              />
              {device.releaseYear && <Spec label="Released" value={device.releaseYear} />}
              {device.resaleValue && (
                <Spec label="Worth today (used)" value={money(device.resaleValue)} />
              )}
              {device.priceMin != null && device.priceMax != null && (
                <Spec
                  label="Device price"
                  value={`${moneyRange(device.priceMin, device.priceMax)}${device.priceVerified ? '' : ' (est.)'}`}
                />
              )}
              <Spec label="Repairs priced" value={repairs.length} />
            </div>
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-semibold">Not sure what broke?</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Upload a photo and the system proposes the device and the damaged part, or walk the
              six-step finder.
            </p>
            <Link href="/identify" className="btn mt-3 block rounded-lg px-4 py-2.5 text-center text-sm">
              Identify from a photo
            </Link>
            <Link href="/" className="btn-ghost mt-2 block rounded-lg px-4 py-2 text-center text-xs">
              Use the step-by-step finder
            </Link>
          </div>

          <div className="card p-5">
            <p className="text-[11px] leading-relaxed text-muted">
              Device prices were collected from published listings, or estimated from similar
              models where none was found. They are a guide, not an offer to buy or sell.
            </p>
          </div>
        </aside>
      </div>
      </Suspense>
    </div>
  )
}
