'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

/**
 * Stands in for a shop login until phase 4. With ninety shops seeded, a button
 * per shop is unusable, so this is a single select that navigates on change.
 */
export default function ShopSwitcher({
  shops, current,
}: {
  shops: { id: string; name: string; city: string }[]
  current: string
}) {
  const router = useRouter()
  const [pending, start] = useTransition()

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="text-[11px] font-medium text-muted" htmlFor="shop-switcher">
        Viewing as
      </label>
      <select
        id="shop-switcher"
        value={current}
        disabled={pending}
        onChange={(e) => start(() => router.push(`/shop?shop=${e.target.value}`))}
        className="field max-w-[280px] !py-1.5 text-xs disabled:opacity-50"
      >
        {shops.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name} — {s.city}
          </option>
        ))}
      </select>
      {pending && <span className="text-[11px] text-muted">Switching…</span>}
    </div>
  )
}
