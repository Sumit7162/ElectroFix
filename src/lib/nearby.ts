import { haversineKm } from '@/lib/geo'

/**
 * Real repair shops around the customer, from OpenStreetMap.
 *
 * Why not Google Maps directly: scraping Maps breaks Google's terms and the
 * IP gets blocked within minutes. The supported route is the Places API,
 * which needs a billed API key. OpenStreetMap's Overpass API is free,
 * keyless, and the businesses in it are real - so we list those and link
 * every one of them to Google Maps for live hours and reviews.
 */

export type NearbyShop = {
  id: string
  name: string
  kind: string
  phone: string | null
  whatsapp: string | null
  address: string | null
  lat: number
  lng: number
  distanceKm: number
  mapsUrl: string
  directionsUrl: string
}

// public mirrors - the main one rate-limits and 504s under load
const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]

/** Widen the net when an area is thinly mapped, rather than show nothing. */
const RADIUS_STEPS_KM = [15, 30, 50]
const ENOUGH = 3

const KIND_LABEL: Record<string, string> = {
  mobile_phone: 'Mobile shop',
  computer: 'Computer shop',
  electronics: 'Electronics shop',
  telecommunication: 'Telecom shop',
  electronics_repair: 'Repair specialist',
  computer_repair: 'Computer repair',
}

type OsmEl = {
  type: string
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

/** +91-11-2332-3914;+91-93134-96645  ->  first usable number */
function cleanPhone(raw?: string): string | null {
  if (!raw) return null
  const first = raw.split(/[;,]/)[0].trim()
  const digits = first.replace(/[^\d+]/g, '')
  return digits.length >= 8 ? digits : null
}

function waNumber(phone: string | null): string | null {
  if (!phone) return null
  const d = phone.replace(/\D/g, '')
  if (d.length === 10) return '91' + d
  if (d.length >= 11 && d.length <= 13) return d
  return null
}

function addressOf(t: Record<string, string>): string | null {
  const street = t['addr:street']
  // a bare house number with no street reads as nonsense ("1"), so drop it
  const line1 = street ? [t['addr:housenumber'], street].filter(Boolean).join(' ') : ''
  const parts = [
    line1,
    t['addr:suburb'] ?? t['addr:neighbourhood'],
    t['addr:city'],
    t['addr:postcode'],
  ].filter((x) => x && x.trim().length > 1)
  return parts.length ? parts.join(', ') : null
}

export type NearbyResult =
  | { ok: true; shops: NearbyShop[]; radiusKm: number; widened: boolean }
  | { ok: false; message: string }

function buildQuery(lat: number, lng: number, metres: number, category: 'PHONE' | 'LAPTOP') {
  const common = ['"shop"="electronics"', '"craft"="electronics_repair"', '"shop"="telecommunication"']
  const selectors =
    category === 'LAPTOP'
      ? ['"shop"="computer"', '"craft"="computer_repair"', ...common]
      : ['"shop"="mobile_phone"', '"service:mobile_phone:repair"="yes"', ...common]

  return (
    `[out:json][timeout:30];(` +
    selectors.map((sel) => `nwr[${sel}](around:${metres},${lat},${lng});`).join('') +
    `);out center tags 200;`
  )
}

async function runOverpass(query: string): Promise<OsmEl[] | null> {
  for (const base of OVERPASS_MIRRORS) {
    try {
      const res = await fetch(`${base}?data=${encodeURIComponent(query)}`, {
        headers: {
          'user-agent': 'FixFinderAI/1.0 (repair shop finder)',
          accept: 'application/json',
        },
        next: { revalidate: 60 * 60 * 24 },
      })
      if (!res.ok) continue
      const data = (await res.json()) as { elements?: OsmEl[] }
      return data.elements ?? []
    } catch {
      // try the next mirror
    }
  }
  return null
}

function toShops(els: OsmEl[], lat: number, lng: number): NearbyShop[] {
  const shops: NearbyShop[] = []
  for (const el of els) {
    const t = el.tags ?? {}
    const name = t.name?.trim()
    if (!name) continue
    const la = el.lat ?? el.center?.lat
    const ln = el.lon ?? el.center?.lon
    if (la === undefined || ln === undefined) continue

    const phone = cleanPhone(t.phone ?? t['contact:phone'] ?? t.mobile)
    const kindKey =
      t.craft === 'electronics_repair' || t.craft === 'computer_repair' ? t.craft : t.shop ?? ''
    const q = encodeURIComponent(`${name} ${t['addr:street'] ?? ''}`.trim())

    shops.push({
      id: `${el.type}/${el.id}`,
      name,
      kind: KIND_LABEL[kindKey] ?? 'Shop',
      phone,
      whatsapp: waNumber(phone ?? t['contact:mobile'] ?? null),
      address: addressOf(t),
      lat: la,
      lng: ln,
      distanceKm: haversineKm(lat, lng, la, ln),
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${q}&center=${la},${ln}`,
      directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${la},${ln}`,
    })
  }

  shops.sort((a, b) => {
    // a shop we can actually phone is more useful than one we cannot
    if (Boolean(b.phone) !== Boolean(a.phone)) return b.phone ? 1 : -1
    return a.distanceKm - b.distanceKm
  })
  return shops
}

/**
 * OpenStreetMap coverage in India is excellent in the metros and thin in
 * smaller towns, so a fixed radius shows an empty list to exactly the people
 * who most need help. We widen the search until there is something worth
 * showing, and tell the user when we did.
 */
export async function findNearbyShops(
  lat: number,
  lng: number,
  startRadiusKm = 15,
  category: 'PHONE' | 'LAPTOP' = 'PHONE',
): Promise<NearbyResult> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { ok: false, message: 'No location to search from.' }
  }

  const steps = RADIUS_STEPS_KM.filter((r) => r >= startRadiusKm)
  if (steps.length === 0) steps.push(startRadiusKm)

  let reachedServer = false
  let best: NearbyShop[] = []
  let bestRadius = steps[0]

  for (const radius of steps) {
    const els = await runOverpass(buildQuery(lat, lng, radius * 1000, category))
    if (els === null) continue
    reachedServer = true

    const shops = toShops(els, lat, lng)
    if (shops.length > best.length) {
      best = shops
      bestRadius = radius
    }
    if (shops.length >= ENOUGH) break
  }

  if (!reachedServer) {
    return { ok: false, message: 'Could not reach the shop directory just now.' }
  }

  return {
    ok: true,
    shops: best.slice(0, 40),
    radiusKm: bestRadius,
    widened: bestRadius > startRadiusKm,
  }
}
