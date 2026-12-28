'use client'

import { useRouter } from 'next/navigation'
import { useMemo, useState, useTransition } from 'react'
import { GRADES, type CatalogQuery, buildHref } from '@/lib/catalog-url'

export type Facets = {
  brands: { name: string; count: number }[]
  parts: { slug: string; name: string; category: string; risk: string; diyFriendly: boolean }[]
  years: { year: number; count: number }[]
}

const GRADE_LABEL: Record<string, string> = {
  ORIGINAL: 'Original (brand)',
  OEM: 'OEM',
  COMPATIBLE: 'Compatible',
  REFURBISHED: 'Refurbished',
  USED: 'Used / pulled',
}

const RISKS = [
  ['LOW', 'Low — routine swap'],
  ['MEDIUM', 'Medium'],
  ['HIGH', 'High — specialist only'],
] as const

function Section({
  title, children, defaultOpen = true,
}: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-line py-3 last:border-b-0">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between text-left text-[13px] font-semibold"
      >
        {title}
        <span className="text-muted">{open ? '–' : '+'}</span>
      </button>
      {open && <div className="mt-2.5">{children}</div>}
    </div>
  )
}

export default function CatalogFilters({
  query, facets, total,
}: { query: CatalogQuery; facets: Facets; total: number }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [openOnMobile, setOpenOnMobile] = useState(false)
  const [brandSearch, setBrandSearch] = useState('')
  const [minPrice, setMinPrice] = useState(query.min ? String(query.min) : '')
  const [maxPrice, setMaxPrice] = useState(query.max ? String(query.max) : '')

  const go = (patch: Partial<CatalogQuery>) => {
    start(() => router.push(buildHref(query, patch), { scroll: false }))
  }

  const toggle = (arr: string[], v: string) =>
    arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]

  const visibleBrands = useMemo(() => {
    const s = brandSearch.trim().toLowerCase()
    const list = s ? facets.brands.filter((b) => b.name.toLowerCase().includes(s)) : facets.brands
    // always keep what is already selected visible, even if it is far down the list
    const selected = facets.brands.filter((b) => query.brands.includes(b.name))
    const rest = list.filter((b) => !query.brands.includes(b.name))
    return [...selected, ...rest].slice(0, s ? 40 : 14)
  }, [brandSearch, facets.brands, query.brands])

  const visibleParts = useMemo(
    () => facets.parts.filter((p) => !query.category || p.category === query.category),
    [facets.parts, query.category],
  )

  const activeCount =
    (query.category ? 1 : 0) + query.brands.length + query.parts.length + query.risk.length +
    query.years.length + (query.min ? 1 : 0) + (query.max ? 1 : 0) + (query.verifiedOnly ? 1 : 0) +
    (query.diyOnly ? 1 : 0) + (query.grade !== 'OEM' ? 1 : 0)

  return (
    <aside
      className={`card h-fit min-w-0 p-4 transition-opacity lg:sticky lg:top-32 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto ${
        pending ? 'opacity-60' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Filters</h2>
        {activeCount > 0 && (
          <button
            onClick={() =>
              start(() =>
                router.push(
                  buildHref(query, {
                    category: '', brands: [], parts: [], years: [], risk: [], min: null,
                    max: null, verifiedOnly: false, diyOnly: false, grade: 'OEM',
                  }),
                  { scroll: false },
                ),
              )
            }
            className="text-[11px] text-pink hover:underline"
          >
            Clear all ({activeCount})
          </button>
        )}
      </div>
      <p className="mt-1 text-[11px] text-muted">
        {total.toLocaleString('en-IN')} models match
      </p>
      <button
        onClick={() => setOpenOnMobile((o) => !o)}
        aria-expanded={openOnMobile}
        className="btn-ghost mt-3 w-full px-3 py-2 text-sm lg:hidden"
      >
        {openOnMobile ? 'Hide filters' : 'Show filters'}
      </button>
      <div className={openOnMobile ? '' : 'hidden lg:block'}>

      <Section title="Device type">
        <div className="flex gap-1.5">
          {[['', 'All'], ['PHONE', 'Phones'], ['LAPTOP', 'Laptops']].map(([v, label]) => (
            <button
              key={label}
              onClick={() => go({ category: v, parts: [] })}
              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition ${
                query.category === v
                  ? 'bg-pink text-white'
                  : 'border border-line text-muted hover:text-foreground'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Brand">
        <input
          value={brandSearch}
          onChange={(e) => setBrandSearch(e.target.value)}
          placeholder="Search brands…"
          className="field mb-2 !py-1.5 text-[12px]"
        />
        <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
          {visibleBrands.map((b) => (
            <label key={b.name} className="flex cursor-pointer items-center gap-2 text-[12px]">
              <input
                type="checkbox"
                checked={query.brands.includes(b.name)}
                onChange={() => go({ brands: toggle(query.brands, b.name) })}
                className="accent-pink"
              />
              <span className="flex-1 truncate">{b.name}</span>
              <span className="text-[10px] text-muted">{b.count}</span>
            </label>
          ))}
          {visibleBrands.length === 0 && (
            <p className="text-[11px] text-muted">No brand matches that.</p>
          )}
        </div>
      </Section>

      <Section title="Release year" defaultOpen={false}>
        <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
          {facets.years.map((y) => (
            <label key={y.year} className="flex cursor-pointer items-center gap-2 text-[12px]">
              <input
                type="checkbox"
                checked={query.years.includes(y.year)}
                onChange={() =>
                  go({
                    years: query.years.includes(y.year)
                      ? query.years.filter((v) => v !== y.year)
                      : [...query.years, y.year],
                  })
                }
                className="accent-pink"
              />
              <span className="flex-1">{y.year}</span>
              <span className="text-[10px] text-muted">{y.count}</span>
            </label>
          ))}
        </div>
      </Section>

      <Section title="Has this repair">
        <div className="max-h-60 space-y-1 overflow-y-auto pr-1">
          {visibleParts.map((p) => (
            <label key={p.slug} className="flex cursor-pointer items-center gap-2 text-[12px]">
              <input
                type="checkbox"
                checked={query.parts.includes(p.slug)}
                onChange={() => go({ parts: toggle(query.parts, p.slug) })}
                className="accent-pink"
              />
              <span className="flex-1 truncate">{p.name}</span>
            </label>
          ))}
        </div>
      </Section>

      <Section title="Part quality">
        <div className="space-y-1">
          {GRADES.map((g) => (
            <label key={g} className="flex cursor-pointer items-center gap-2 text-[12px]">
              <input
                type="radio"
                name="grade"
                checked={query.grade === g}
                onChange={() => go({ grade: g })}
                className="accent-pink"
              />
              <span>{GRADE_LABEL[g]}</span>
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
          Price filters apply to this grade. Every grade is listed on the repair page.
        </p>
      </Section>

      <Section title="Repair price">
        <div className="flex items-center gap-1.5">
          <input
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value.replace(/\D/g, ''))}
            placeholder="Min"
            inputMode="numeric"
            className="field !py-1.5 text-[12px]"
          />
          <span className="text-[11px] text-muted">to</span>
          <input
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ''))}
            placeholder="Max"
            inputMode="numeric"
            className="field !py-1.5 text-[12px]"
          />
        </div>
        <button
          onClick={() =>
            go({ min: minPrice ? Number(minPrice) : null, max: maxPrice ? Number(maxPrice) : null })
          }
          className="btn-ghost mt-2 w-full rounded-lg py-1.5 text-[11px]"
        >
          Apply price
        </button>
        <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
          Keeps models that have at least one repair in this range.
        </p>
      </Section>

      <Section title="Repair risk" defaultOpen={false}>
        <div className="space-y-1">
          {RISKS.map(([v, label]) => (
            <label key={v} className="flex cursor-pointer items-center gap-2 text-[12px]">
              <input
                type="checkbox"
                checked={query.risk.includes(v)}
                onChange={() => go({ risk: toggle(query.risk, v) })}
                className="accent-pink"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </Section>

      <Section title="Only show" defaultOpen={false}>
        <label className="flex cursor-pointer items-center gap-2 text-[12px]">
          <input
            type="checkbox"
            checked={query.verifiedOnly}
            onChange={() => go({ verifiedOnly: !query.verifiedOnly })}
            className="accent-pink"
          />
          <span>Verified prices only</span>
        </label>
        <label className="mt-1 flex cursor-pointer items-center gap-2 text-[12px]">
          <input
            type="checkbox"
            checked={query.diyOnly}
            onChange={() => go({ diyOnly: !query.diyOnly })}
            className="accent-pink"
          />
          <span>Shop-fittable parts only</span>
        </label>
        <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
          A verified price came from a published source. Everything else is an estimate from the
          model&rsquo;s market tier.
        </p>
      </Section>
      </div>
    </aside>
  )
}
