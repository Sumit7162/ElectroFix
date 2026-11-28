import { money } from '@/lib/format'

export type PriceRoute = {
  key: 'ONLINE' | 'LOCAL' | 'SERVICE_CENTER'
  label: string
  /** typical figure used for the bar length */
  value: number
  /** range to print beside it, when the figure is a range */
  min?: number
  max?: number
  note: string
  recommended: boolean
}

/**
 * Three prices, one axis, sorted cheapest first. A reader should be able to
 * see the gap between routes without reading a single number.
 *
 * Series colours are validated for colour-vision deficiency against a light
 * surface, and every bar is directly labelled, so identity is never carried
 * by colour alone.
 */
const SERIES: Record<PriceRoute['key'], string> = {
  ONLINE: 'var(--series-a)',
  LOCAL: 'var(--series-b)',
  SERVICE_CENTER: 'var(--series-c)',
}

export default function PriceBars({ routes }: { routes: PriceRoute[] }) {
  const shown = routes.filter((r) => r.value > 0).sort((a, b) => a.value - b.value)
  if (shown.length < 2) return null

  const max = Math.max(...shown.map((r) => r.value))
  const cheapest = shown[0]
  const dearest = shown[shown.length - 1]
  const spread = dearest.value - cheapest.value

  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-bold">What each route costs</h3>
        {spread > 0 && (
          <p className="text-xs text-muted">
            <span className="font-bold text-foreground">{money(spread)}</span> between cheapest and
            dearest
          </p>
        )}
      </div>

      <ul className="mt-5 space-y-4">
        {shown.map((r) => {
          const pct = Math.max(6, Math.round((r.value / max) * 100))
          return (
            <li key={r.key}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ background: SERIES[r.key] }}
                    aria-hidden
                  />
                  {r.label}
                  {r.recommended && <span className="chip chip-yellow">pick this</span>}
                </p>
                <p className="text-sm font-bold tabular-nums">
                  {r.min !== undefined && r.max !== undefined && r.min !== r.max
                    ? `${money(r.min)} – ${money(r.max)}`
                    : money(r.value)}
                </p>
              </div>

              <div
                className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-surface-2"
                role="img"
                aria-label={`${r.label}: ${money(r.value)}`}
              >
                <div
                  className="h-full rounded-full"
                  style={{ width: `${pct}%`, background: SERIES[r.key] }}
                />
              </div>

              <p className="mt-1.5 text-[11px] leading-snug text-muted">{r.note}</p>
            </li>
          )
        })}
      </ul>

      <p className="mt-4 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
        Bars are typical totals including fitting. Local-shop figures are estimates until shops
        send you a real quote.
      </p>
    </section>
  )
}
