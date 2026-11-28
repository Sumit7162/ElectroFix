'use server'

import { prisma } from '@/lib/prisma'

export type PinResult =
  | { ok: true; code: string; area: string; city: string; state: string }
  | { ok: false; message: string }

/**
 * Covers every pincode in India without a Google API key.
 *
 *   1. our own table (instant, and it grows as people use the site)
 *   2. api.postalpincode.in  - free, keyless, India Post data -> area/district/state
 *   3. Nominatim (OpenStreetMap) - free, keyless -> latitude/longitude
 *
 * Anything we resolve is written back, so the second person from that area
 * gets an instant answer.
 */
export async function lookupPincode(raw: string): Promise<PinResult> {
  const code = raw.replace(/\D/g, '').slice(0, 6)
  if (code.length !== 6) return { ok: false, message: 'Enter a 6-digit pincode.' }

  const known = await prisma.pincode.findUnique({ where: { code } })
  if (known) {
    return { ok: true, code, area: known.area, city: known.city, state: known.state }
  }

  let area = ''
  let city = ''
  let state = ''

  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${code}`, {
      headers: { accept: 'application/json' },
      next: { revalidate: 60 * 60 * 24 * 30 },
    })
    const body = (await res.json()) as Array<{
      Status?: string
      PostOffice?: Array<{ Name?: string; District?: string; State?: string; Block?: string }> | null
    }>
    const first = body?.[0]
    const po = first?.PostOffice?.[0]
    if (first?.Status !== 'Success' || !po) {
      return { ok: false, message: 'That pincode was not found in India Post data.' }
    }
    area = po.Name ?? po.Block ?? ''
    city = po.District ?? ''
    state = po.State ?? ''
  } catch {
    return { ok: false, message: 'Could not reach the pincode service. Try again.' }
  }

  // coordinates, so distance ranking keeps working for the new area
  let lat = 0
  let lng = 0
  try {
    const url =
      'https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in' +
      `&postalcode=${encodeURIComponent(code)}`
    const res = await fetch(url, {
      headers: { 'user-agent': 'FixFinderAI/1.0 (repair comparison)', accept: 'application/json' },
      next: { revalidate: 60 * 60 * 24 * 30 },
    })
    const hits = (await res.json()) as Array<{ lat: string; lon: string }>
    if (hits?.[0]) {
      lat = Number(hits[0].lat)
      lng = Number(hits[0].lon)
    }
  } catch {
    // coordinates are optional - the area is still usable without them
  }

  await prisma.pincode.upsert({
    where: { code },
    create: { code, area, city, state, lat, lng },
    update: { area, city, state },
  })

  return { ok: true, code, area, city, state }
}

export type GeoResult =
  | { ok: true; code: string; area: string; city: string; lat: number; lng: number }
  | { ok: false; message: string }

/**
 * Turns the browser's GPS coordinates into a usable place.
 * Reverse geocoding uses OpenStreetMap - keyless - and the resolved pincode
 * is written back so the next visitor from that area is instant.
 */
export async function locateFromCoords(lat: number, lng: number): Promise<GeoResult> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { ok: false, message: 'Invalid coordinates.' }
  }

  // already have a pincode within ~3 km? reuse it
  const near = await prisma.pincode.findMany()
  let best: { code: string; area: string; city: string; d: number } | null = null
  for (const p of near) {
    if (!p.lat || !p.lng) continue
    const d = haversine(lat, lng, p.lat, p.lng)
    if (!best || d < best.d) best = { code: p.code, area: p.area, city: p.city, d }
  }
  if (best && best.d <= 3) {
    return { ok: true, code: best.code, area: best.area, city: best.city, lat, lng }
  }

  try {
    const url =
      'https://nominatim.openstreetmap.org/reverse?format=json&zoom=16&addressdetails=1' +
      `&lat=${lat}&lon=${lng}`
    const res = await fetch(url, {
      headers: { 'user-agent': 'FixFinderAI/1.0 (repair comparison)', accept: 'application/json' },
      next: { revalidate: 60 * 60 * 24 },
    })
    const j = (await res.json()) as {
      address?: Record<string, string>
    }
    const a = j.address ?? {}
    const code = (a.postcode ?? '').replace(/\D/g, '').slice(0, 6)
    const area =
      a.suburb ?? a.neighbourhood ?? a.village ?? a.town ?? a.city_district ?? a.county ?? ''
    const city = a.city ?? a.town ?? a.state_district ?? a.village ?? ''

    if (code.length === 6) {
      await prisma.pincode.upsert({
        where: { code },
        create: { code, area, city, state: a.state ?? '', lat, lng },
        update: {},
      })
      return { ok: true, code, area, city, lat, lng }
    }
    // no postcode from OSM, but the coordinates are still usable
    return { ok: true, code: '', area, city, lat, lng }
  } catch {
    return { ok: false, message: 'Could not look up your location. Pick an area instead.' }
  }
}

function haversine(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371
  const r = (d: number) => (d * Math.PI) / 180
  const dLat = r(bLat - aLat)
  const dLng = r(bLng - aLng)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
