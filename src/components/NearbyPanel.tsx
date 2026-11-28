import { findNearbyShops } from '@/lib/nearby'
import { km } from '@/lib/format'

/** Live list of real shops around the customer, with a way to call each one. */
export default async function NearbyPanel({
  lat, lng, radiusKm, category, place,
}: {
  lat: number; lng: number; radiusKm: number
  category: 'PHONE' | 'LAPTOP'
  place: { area?: string; city?: string; code?: string }
}) {
  const res = await findNearbyShops(lat, lng, radiusKm, category)

  const what = category === 'LAPTOP' ? 'laptop repair shop' : 'mobile repair shop'
  const near = [place.area, place.city, place.code].filter(Boolean).join(' ')
  const googleSearch =
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${what} near ${near}`.trim(),
    )}&center=${lat},${lng}`

  const MapsCta = ({ label }: { label: string }) => (
    <a href={googleSearch} target="_blank" rel="noreferrer" className="btn block px-4 py-2.5 text-center text-xs">
      {label}
    </a>
  )

  if (!res.ok) {
    return (
      <aside className="card p-5">
        <h3 className="text-sm font-semibold">Shops near you</h3>
        <p className="mt-2 text-xs leading-relaxed text-muted">{res.message}</p>
        <div className="mt-3">
          <MapsCta label="Search on Google Maps instead" />
        </div>
      </aside>
    )
  }

  const { shops, radiusKm: used, widened } = res
  const callable = shops.filter((s) => s.phone).length

  // Nothing mapped here. Google's India coverage is far better than
  // OpenStreetMap's, so hand the customer straight over rather than
  // leaving them with an empty list.
  if (shops.length === 0) {
    return (
      <aside className="card p-5">
        <h3 className="text-sm font-semibold">Shops near you</h3>
        <p className="mt-2.5 text-xs leading-relaxed text-muted">
          No repair shop in this area is listed in the open map database we use — that means it is
          not mapped yet, <strong className="text-foreground">not</strong> that there are none.
          Smaller towns are often missing from it entirely.
        </p>
        <p className="mt-2.5 text-xs leading-relaxed text-muted">
          Google Maps has much better coverage in India. One tap:
        </p>
        <div className="mt-3">
          <MapsCta label={`Find ${what}s near me`} />
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-muted">
          Everything else on this page still applies — the price comparison and the service-centre
          lookup do not depend on this list.
        </p>
      </aside>
    )
  }

  return (
    <aside className="card overflow-hidden">
      <div className="border-b border-line px-5 py-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold">Shops near you</h3>
          <span className="chip chip-pink">live</span>
        </div>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-3xl font-bold leading-none text-pink">{shops.length}</span>
          <span className="text-xs text-muted">
            within {used} km · <strong className="text-foreground">{callable}</strong> with a phone
            number
          </span>
        </p>
        {widened && (
          <p className="mt-2 text-[11px] leading-relaxed text-yellowsoft">
            Few shops are mapped close by, so we widened the search to {used} km.
          </p>
        )}
      </div>

      <ul className="max-h-[520px] divide-y divide-line overflow-y-auto">
        {shops.map((s) => (
          <li key={s.id} className="px-5 py-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{s.name}</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {s.kind}
                  {s.address ? ` · ${s.address}` : ''}
                </p>
              </div>
              <span className="shrink-0 text-[11px] font-medium text-muted">{km(s.distanceKm)}</span>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {s.phone ? (
                <a href={`tel:${s.phone}`} className="btn px-2.5 py-1 text-[11px]">
                  Call {s.phone}
                </a>
              ) : (
                <a href={s.mapsUrl} target="_blank" rel="noreferrer" className="btn-ghost px-2.5 py-1 text-[11px]">
                  Get number on Maps
                </a>
              )}
              {s.whatsapp && (
                <a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noreferrer"
                  className="btn-ghost px-2.5 py-1 text-[11px]">
                  WhatsApp
                </a>
              )}
              <a href={s.directionsUrl} target="_blank" rel="noreferrer"
                className="btn-ghost px-2.5 py-1 text-[11px]">
                Directions
              </a>
            </div>
          </li>
        ))}
      </ul>

      <div className="border-t border-line px-5 py-3.5">
        <MapsCta label="See more on Google Maps" />
        <p className="mt-2.5 text-[10px] leading-relaxed text-muted">
          Businesses from OpenStreetMap, measured from your position. Confirm the number and hours
          on Google Maps before travelling.
        </p>
      </div>
    </aside>
  )
}
