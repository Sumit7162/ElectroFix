/**
 * Google Maps links. All keyless and always current - nothing here depends on
 * an address we stored ourselves, which is why a service centre lookup can
 * never send someone to an address that no longer exists.
 */

const enc = encodeURIComponent

/** Open a point on Google Maps. */
export function mapsPoint(lat: number, lng: number, label?: string): string {
  const q = label ? `${label} @${lat},${lng}` : `${lat},${lng}`
  return `https://www.google.com/maps/search/?api=1&query=${enc(q)}`
}

/** Turn-by-turn directions to a point. */
export function mapsDirections(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
}

/** Embeddable map centred on a point - no API key required. */
export function mapsEmbed(lat: number, lng: number, zoom = 14): string {
  return `https://maps.google.com/maps?q=${lat},${lng}&z=${zoom}&hl=en&output=embed`
}

/** Embeddable map for a text search - no API key required. */
export function mapsEmbedSearch(query: string, zoom = 13): string {
  return `https://maps.google.com/maps?q=${enc(query)}&z=${zoom}&hl=en&output=embed`
}

/**
 * Live lookup of a brand's authorised centres near the customer. We never
 * store centre addresses - Google always has the current ones.
 */
export function serviceCentreSearch(
  brand: string,
  place: { area?: string; city: string; code: string; lat?: number; lng?: number },
): string {
  const q = `${brand} authorised service centre ${place.area ?? ''} ${place.city} ${place.code}`
  const base = `https://www.google.com/maps/search/?api=1&query=${enc(q.replace(/\s+/g, ' ').trim())}`
  // centre the search on the live position when we have one
  return place.lat && place.lng ? `${base}&center=${place.lat},${place.lng}` : base
}

/** Zoom chosen so roughly the CENTRE_RADIUS_KM area is in frame. */
export function serviceCentreEmbed(
  brand: string,
  place: { area?: string; city: string; code: string },
): string {
  const q = `${brand} service centre ${place.area ?? ''} ${place.city} ${place.code}`
  return mapsEmbedSearch(q.replace(/\s+/g, ' ').trim(), 12)
}

/** Independent repair shops near the customer, straight from Google. */
export function repairShopSearch(place: { area?: string; city: string; code: string }): string {
  const q = `mobile and laptop repair shop ${place.area ?? ''} ${place.city} ${place.code}`
  return `https://www.google.com/maps/search/?api=1&query=${enc(q.replace(/\s+/g, ' ').trim())}`
}
