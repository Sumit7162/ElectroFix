'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { type CatalogQuery, buildHref } from '@/lib/catalog-url'

const SUGGESTIONS = [
  { label: 'iPhone', patch: { q: 'iPhone' } },
  { label: 'Samsung Galaxy', patch: { q: 'Galaxy' } },
  { label: 'Laptops', patch: { q: '', category: 'LAPTOP' } },
  { label: 'Screen repairs', patch: { q: '', parts: ['display'] } },
  { label: 'Repairs under ₹2,000', patch: { q: '', max: 2000 } },
  { label: 'Verified prices', patch: { q: '', verifiedOnly: true } },
]

export default function CatalogHero({
  query, totalResults, deviceCount, brandCount,
}: {
  query: CatalogQuery
  totalResults: number
  deviceCount: number
  brandCount: number
}) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [text, setText] = useState(query.q)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    start(() => router.push(buildHref(query, { q: text.trim() }), { scroll: false }))
  }

  return (
    <section className="card overflow-hidden p-6 sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        Every model, <span className="grad">priced</span>.
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        {deviceCount.toLocaleString('en-IN')} phone and laptop models across {brandCount} brands,
        each with its repairs priced. Search a model, filter it down, and open it to see every
        repair — part price by quality grade, fitting charge and the service-centre comparison.
        {' '}{totalResults.toLocaleString('en-IN')} models match right now.
      </p>

      <form onSubmit={submit} className="mt-5 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <svg
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search a model — &ldquo;Redmi Note 12&rdquo;, &ldquo;iPhone 13&rdquo;, &ldquo;ThinkPad&rdquo;…"
            className="field !pl-9"
            aria-label="Search the catalogue"
          />
        </div>
        <button
          disabled={pending}
          className="btn rounded-lg px-6 py-2.5 text-sm disabled:opacity-50"
        >
          {pending ? 'Searching…' : 'Search'}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-muted">Try:</span>
        {SUGGESTIONS.map((s) => (
          <button
            key={s.label}
            onClick={() => {
              setText(s.patch.q ?? '')
              start(() =>
                router.push(
                  buildHref(query, {
                    category: '', brands: [], parts: [], years: [], risk: [], min: null,
                    max: null, verifiedOnly: false, diyOnly: false, ...s.patch,
                  } as Partial<CatalogQuery>),
                  { scroll: false },
                ),
              )
            }}
            className="rounded-full border border-line px-2.5 py-1 text-[11px] text-muted transition hover:border-pink hover:text-pinksoft"
          >
            {s.label}
          </button>
        ))}
      </div>
    </section>
  )
}
