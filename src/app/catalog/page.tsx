import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import DeviceImage from '@/components/DeviceImage'
import CatalogFilters from '@/components/CatalogFilters'
import CatalogHero from '@/components/CatalogHero'
import { money, moneyRange } from '@/lib/format'
import {
  SORTS, buildHref, catalogFacets, parseQuery, searchCatalog, type CatalogDevice,
} from '@/lib/catalog'

export const dynamic = 'force-dynamic'

function DeviceCard({ item }: { item: CatalogDevice }) {
  return (
    <Link
      href={`/catalog/${item.slug}`}
      className="card group flex flex-col overflow-hidden transition hover:border-pink"
    >
      <div className="aspect-[4/3] w-full bg-surface-2">
        <DeviceImage
          brand={item.brandName}
          model={item.name}
          category={item.category}
          imageUrl={item.imageUrl}
          className="h-full w-full"
        />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
          {item.brandName}
        </p>
        <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug group-hover:text-pinksoft">
          {item.name}
        </h3>
        {item.modelNumber && (
          <p className="mt-0.5 truncate font-mono text-[10px] text-muted">{item.modelNumber}</p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="chip chip-cyan">
            {item.category === 'LAPTOP' ? 'Laptop' : 'Phone'}
          </span>
          {item.releaseYear && (
            <span className="rounded-lg border border-line px-1.5 py-0.5 text-[10px] text-muted">
              {item.releaseYear}
            </span>
          )}
          <span className={item.priceVerified ? 'chip chip-cyan' : 'chip chip-yellow'}>
            {item.priceVerified ? 'Verified' : 'Estimate'}
          </span>
        </div>

        <div className="mt-auto border-t border-line pt-2.5">
          <p className="text-[11px] text-muted">Device price</p>
          {item.priceMin != null && item.priceMax != null ? (
            <p className="text-base font-semibold tracking-tight">
              {moneyRange(item.priceMin, item.priceMax)}
            </p>
          ) : (
            <p className="text-sm text-muted">Not priced yet</p>
          )}
          <p className="mt-0.5 text-[10px] text-muted">
            {item.repairCount} repair{item.repairCount === 1 ? '' : 's'} available
          </p>
        </div>
      </div>
    </Link>
  )
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const query = parseQuery(sp)

  const [{ items, total, pages }, facets, deviceCount, brandCount] = await Promise.all([
    searchCatalog(query),
    catalogFacets(),
    prisma.device.count(),
    prisma.brand.count(),
  ])

  const first = (query.page - 1) * 24 + 1
  const last = Math.min(query.page * 24, total)

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <CatalogHero
        query={query}
        totalResults={total}
        deviceCount={deviceCount}
        brandCount={brandCount}
      />

      <div className="mt-6 grid gap-5 lg:grid-cols-[250px_1fr]">
        <CatalogFilters query={query} facets={facets} total={total} />

        <section>
          <div className="card mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <p className="text-xs text-muted">
              {total === 0
                ? 'No model matches those filters'
                : `Showing ${first.toLocaleString('en-IN')}–${last.toLocaleString('en-IN')} of ${total.toLocaleString('en-IN')} models`}
            </p>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-muted">Sort</span>
              <div className="flex flex-wrap gap-1">
                {(Object.keys(SORTS) as (keyof typeof SORTS)[]).map((s) => (
                  <Link
                    key={s}
                    href={buildHref(query, { sort: s })}
                    scroll={false}
                    className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                      query.sort === s
                        ? 'bg-pink text-white'
                        : 'border border-line text-muted hover:text-foreground'
                    }`}
                  >
                    {SORTS[s]}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {items.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="text-sm font-medium">No model matches those filters.</p>
              <p className="mt-1.5 text-xs text-muted">
                Try clearing the brand or year filter, or widening the price range.
              </p>
              <Link
                href="/catalog"
                className="btn-ghost mt-4 inline-block rounded-lg px-4 py-2 text-xs"
              >
                Reset the catalogue
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((it) => (
                <DeviceCard key={it.slug} item={it} />
              ))}
            </div>
          )}

          {pages > 1 && (
            <nav className="mt-5 flex items-center justify-center gap-1.5">
              <Link
                href={buildHref(query, { page: Math.max(1, query.page - 1) })}
                scroll={false}
                aria-disabled={query.page === 1}
                className={`rounded-lg border border-line px-3 py-1.5 text-xs ${
                  query.page === 1 ? 'pointer-events-none opacity-40' : 'hover:border-pink'
                }`}
              >
                Previous
              </Link>
              {Array.from({ length: Math.min(7, pages) }, (_, i) => {
                let startPage = Math.max(1, query.page - 3)
                if (startPage + 6 > pages) startPage = Math.max(1, pages - 6)
                return startPage + i
              })
                .filter((p) => p <= pages)
                .map((p) => (
                  <Link
                    key={p}
                    href={buildHref(query, { page: p })}
                    scroll={false}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      p === query.page
                        ? 'bg-pink text-white'
                        : 'border border-line text-muted hover:text-foreground'
                    }`}
                  >
                    {p}
                  </Link>
                ))}
              <Link
                href={buildHref(query, { page: Math.min(pages, query.page + 1) })}
                scroll={false}
                aria-disabled={query.page === pages}
                className={`rounded-lg border border-line px-3 py-1.5 text-xs ${
                  query.page === pages ? 'pointer-events-none opacity-40' : 'hover:border-pink'
                }`}
              >
                Next
              </Link>
            </nav>
          )}

          <p className="mt-5 text-center text-[11px] leading-relaxed text-muted">
            Device prices are indicative street-price ranges derived from the model&rsquo;s market
            tier and its age — they are labelled <span className="chip chip-yellow mx-0.5">Estimate</span>
            until checked against a published source. Model tiles are drawn from the catalogue
            record, not stock photography; a real photo appears once a licensed image source is
            connected.
          </p>
        </section>
      </div>
    </div>
  )
}
