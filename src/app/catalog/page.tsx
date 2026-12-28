import { Suspense } from 'react'
import Link from 'next/link'
import DeviceCard from '@/components/DeviceCard'
import CatalogFilters from '@/components/CatalogFilters'
import {
  SORTS, buildHref, catalogFacets, parseQuery, searchCatalog,
} from '@/lib/catalog'

export const dynamic = 'force-dynamic'

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const query = parseQuery(sp)

  const [{ items, total, pages }, facets] = await Promise.all([
    searchCatalog(query),
    catalogFacets(),
  ])

  const kind = query.category === 'PHONE' ? 'Phones' : query.category === 'LAPTOP' ? 'Laptops' : 'All products'
  const heading = query.q
    ? `Results for “${query.q}”`
    : query.brands.length === 1 ? `${query.brands[0]} ${kind === 'All products' ? 'products' : kind.toLowerCase()}` : kind

  const first = (query.page - 1) * 24 + 1
  const last = Math.min(query.page * 24, total)

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="text-xl font-bold tracking-tight">{heading}</h1>

      <div className="mt-4 grid gap-5 lg:grid-cols-[250px_1fr]">
        <CatalogFilters query={query} facets={facets} total={total} />

        {/* The grid streams in after the shell. Without its own boundary React can
            lose its place while hydrating it and rebuild the whole page. */}
        <Suspense>
        <section className="min-w-0">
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
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {items.map((it) => (
                <DeviceCard key={it.slug} item={it} />
              ))}
            </div>
          )}

          {pages > 1 && (
            <nav className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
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
            Each device price says where it came from: a Flipkart listing, an online price, the last
            price when new, or our own estimate. Prices change, so check before you buy. A drawn picture means we do not have a real
            photo of that model yet.
          </p>
        </section>
        </Suspense>
      </div>
    </div>
  )
}
