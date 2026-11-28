import { prisma } from '@/lib/prisma'
import { haversineKm } from '@/lib/geo'

export type Urgency = 'SAME_DAY' | 'FEW_DAYS' | 'FLEXIBLE'
export type Choice = 'ONLINE' | 'LOCAL' | 'SERVICE_CENTER'

export type GradeRow = {
  grade: string
  minPrice: number
  maxPrice: number
  sourceName: string
  sourceUrl: string | null
  verified: boolean
  asOf: Date
}

export type ShopRow = {
  id: string
  name: string
  address: string
  city: string
  pincode: string
  phone: string
  rating: number
  ratingCount: number
  verified: boolean
  isSample: boolean
  lat: number
  lng: number
  distanceKm: number
}

export type CenterRow = {
  id: string
  name: string
  address: string
  city: string
  pincode: string
  distanceKm: number
}

export type Comparison = Awaited<ReturnType<typeof buildComparison>>

const round10 = (n: number) => Math.round(n / 10) * 10
const CURRENT_YEAR = new Date().getFullYear()

/** How far we are willing to send a customer. */
export const SHOP_RADIUS_KM = 15
export const CENTRE_RADIUS_KM = 20

/** Grade a buyer should default to when buying the part themselves. */
function pickGrade(rows: GradeRow[]): GradeRow | null {
  if (!rows.length) return null
  const order = ['OEM', 'COMPATIBLE', 'ORIGINAL', 'REFURBISHED', 'USED']
  for (const g of order) {
    const hit = rows.find((r) => r.grade === g)
    if (hit) return hit
  }
  return rows[0]
}

export async function buildComparison(opts: {
  deviceSlug: string
  partSlug: string
  pincode?: string
  /** the browser's own GPS fix, when the customer shared it */
  lat?: number
  lng?: number
  inWarranty?: boolean
  urgency?: Urgency
}) {
  const { deviceSlug, partSlug } = opts
  const urgency: Urgency = opts.urgency ?? 'FEW_DAYS'
  const inWarranty = opts.inWarranty ?? false

  const [device, partType] = await Promise.all([
    prisma.device.findUnique({ where: { slug: deviceSlug }, include: { brand: true } }),
    prisma.partType.findUnique({ where: { slug: partSlug } }),
  ])
  if (!device || !partType) return null

  const pincode = opts.pincode ?? process.env.NEXT_PUBLIC_DEFAULT_CITY_PIN ?? '110005'

  const [priceRefs, labour, official, pinRow] = await Promise.all([
    prisma.partPriceRef.findMany({
      where: { deviceId: device.id, partTypeId: partType.id },
      orderBy: { minPrice: 'asc' },
    }),
    prisma.labourRate.findUnique({
      where: { partTypeId_category: { partTypeId: partType.id, category: device.category } },
    }),
    prisma.officialPrice.findUnique({
      where: { deviceId_partTypeId: { deviceId: device.id, partTypeId: partType.id } },
    }),
    prisma.pincode.findUnique({ where: { code: pincode } }),
  ])

  // a live GPS fix beats a pincode centroid, so it wins when present
  const usingGps = Number.isFinite(opts.lat) && Number.isFinite(opts.lng)
  const origin = usingGps
    ? {
        code: pinRow?.code ?? pincode,
        area: pinRow?.area ?? '',
        city: pinRow?.city ?? '',
        lat: opts.lat as number,
        lng: opts.lng as number,
      }
    : pinRow

  const grades: GradeRow[] = priceRefs.map((r) => ({
    grade: r.grade as string,
    minPrice: r.minPrice,
    maxPrice: r.maxPrice,
    sourceName: r.sourceName,
    sourceUrl: r.sourceUrl,
    verified: r.verified,
    asOf: r.asOf,
  }))

  const labourMin = labour?.minPrice ?? 0
  const labourMax = labour?.maxPrice ?? 0

  // ----------------------------------------------------- A. buy part online
  const best = pickGrade(grades)
  const online = best
    ? {
        available: true,
        grade: best.grade,
        partMin: best.minPrice,
        partMax: best.maxPrice,
        labourMin,
        labourMax,
        totalMin: best.minPrice + labourMin,
        totalMax: best.maxPrice + labourMax,
        asOf: best.asOf,
        sourceName: best.sourceName,
      }
    : { available: false as const }

  // --------------------------------------------------------- B. local shops
  let shops: ShopRow[] = []
  if (origin) {
    const all = await prisma.shop.findMany({
      where: { isActive: true, specialties: { has: partSlug } },
    })
    shops = all
      .map((s) => ({
        id: s.id, name: s.name, address: s.address, city: s.city,
        pincode: s.pincode, phone: s.phone, rating: s.rating,
        ratingCount: s.ratingCount, verified: s.verified, isSample: s.isSample,
        lat: s.lat, lng: s.lng,
        distanceKm: haversineKm(origin.lat, origin.lng, s.lat, s.lng),
      }))
      .filter((s) => s.distanceKm <= SHOP_RADIUS_KM)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 6)
  }

  // A shop buys the part wholesale and adds its own margin on top.
  const local = best
    ? {
        available: shops.length > 0,
        estMin: round10(best.minPrice * 1.1 + labourMin),
        estMax: round10(best.maxPrice * 1.3 + labourMax),
        shopCount: shops.length,
        shops,
      }
    : { available: false as const, estMin: 0, estMax: 0, shopCount: 0, shops }

  // ---------------------------------------------------- C. service centre
  let centers: CenterRow[] = []
  if (origin) {
    const all = await prisma.serviceCenter.findMany({ where: { brandId: device.brandId } })
    centers = all
      .map((c) => ({
        id: c.id, name: c.name, address: c.address, city: c.city,
        pincode: c.pincode,
        distanceKm: haversineKm(origin.lat, origin.lng, c.lat, c.lng),
      }))
      .filter((c) => c.distanceKm <= CENTRE_RADIUS_KM)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 3)
  }

  const service = official
    ? {
        available: true as const,
        price: official.price,
        turnaroundDays: official.turnaroundDays,
        asOf: official.asOf,
        verified: official.verified,
        sourceName: official.sourceName,
        sourceUrl: official.sourceUrl,
        centers,
      }
    : {
        available: false as const, price: 0, turnaroundDays: 0,
        verified: false, sourceName: null, sourceUrl: null, centers,
      }

  return {
    device, partType, origin, usingGps, urgency, inWarranty,
    grades, labourMin, labourMax,
    online, local, service,
    recommendation: recommend({
      device, partType, online, local, inWarranty, urgency,
      service: { ...service, centersCount: centers.length },
    }),
  }
}

// --------------------------------------------------------- recommendation

export type Recommendation = {
  choice: Choice
  title: string
  reason: string
  cautions: string[]
  savingsVsOfficial: number | null
  notWorthRepairing: boolean
}

type RecommendInput = {
  device: {
    releaseYear: number | null; resaleValue: number | null
    category: string; brand: { name: string }
  }
  partType: { name: string; slug: string; diyFriendly: boolean; boardPaired: boolean; risk: string }
  online: { available: boolean; totalMin?: number; totalMax?: number }
  local: { available: boolean; estMin: number; estMax: number; shopCount: number }
  service: { available: boolean; price: number; turnaroundDays: number; centersCount: number }
  inWarranty: boolean
  urgency: Urgency
}

function recommend(i: RecommendInput): Recommendation {
  const { device, partType, online, local, service, inWarranty, urgency } = i
  const brand = device.brand.name
  // unknown release year: skip every age-based claim rather than guess
  const age = device.releaseYear ? CURRENT_YEAR - device.releaseYear : null
  const cautions: string[] = []

  // --- device and part specific warnings -------------------------------
  if (inWarranty) {
    cautions.push(
      device.category === 'LAPTOP'
        ? 'Device is under warranty. Opening the laptop outside an authorised centre voids it.'
        : 'Device is under warranty. A third-party repair will void the remaining warranty.',
    )
  } else if (age !== null && age >= 2) {
    cautions.push(
      `This model is about ${age} years old, so the brand warranty has almost certainly expired — you lose nothing by using a local shop.`,
    )
  }

  if (partType.boardPaired) {
    cautions.push(
      `${partType.name} is paired to the mainboard on this device. Replacing it outside the service centre usually disables the feature permanently.`,
    )
  }
  if (partType.risk === 'HIGH') {
    cautions.push(
      'This is a high-risk repair. A failed attempt can make the device unrepairable — use an experienced technician only.',
    )
  }
  if (brand === 'Apple' && partType.slug === 'display') {
    cautions.push(
      'A non-genuine iPhone screen disables True Tone and shows an "Unknown Part" message in Settings.',
    )
  }
  if (brand === 'Apple' && (partType.slug === 'battery' || partType.slug === 'laptop-battery')) {
    cautions.push(
      'A non-genuine Apple battery hides Battery Health and shows an "Unknown Part" warning.',
    )
  }

  // --- is it even worth repairing? --------------------------------------
  const cheapest = Math.min(
    ...[local.available ? local.estMin : Infinity,
      online.available ? online.totalMin ?? Infinity : Infinity,
      service.available ? service.price : Infinity].filter((n) => Number.isFinite(n)),
  )
  const notWorthRepairing =
    !!device.resaleValue && Number.isFinite(cheapest) && cheapest > device.resaleValue * 0.6
  if (notWorthRepairing) {
    cautions.push(
      `The cheapest repair is more than 60% of what this device is worth second-hand today. Replacing the device may be the better choice.`,
    )
  }

  const savingsVsOfficial =
    service.available && local.available ? service.price - local.estMin : null

  // --- pick a route ------------------------------------------------------
  if (inWarranty && service.available) {
    return {
      choice: 'SERVICE_CENTER',
      title: 'Go to the authorised service centre',
      reason:
        'Your device is still under warranty. A local repair saves money now but cancels the warranty on everything else, which usually costs more later.',
      cautions, savingsVsOfficial, notWorthRepairing,
    }
  }

  if (partType.boardPaired || partType.risk === 'HIGH') {
    if (service.available || service.centersCount > 0) {
      return {
        choice: 'SERVICE_CENTER',
        title: 'Authorised service centre is the safer option',
        reason: service.available
          ? `${partType.name} on this device is not a routine swap. The service centre can re-pair the part properly, most local shops cannot, and a failed attempt is expensive.`
          : `${partType.name} on this device is not a routine swap and no centre price is published for it. Get a quote from the service centre first — it can re-pair the part properly, which most local shops cannot.`,
        cautions, savingsVsOfficial, notWorthRepairing,
      }
    }
  }

  if (local.available) {
    // only clauses that read correctly after "it" belong here; standalone
    // facts such as an expired warranty are already listed in cautions
    const bits: string[] = []
    if (savingsVsOfficial && savingsVsOfficial > 0) {
      bits.push(`saves about ₹${savingsVsOfficial.toLocaleString('en-IN')} against the service centre`)
    }
    if (urgency === 'SAME_DAY') bits.push('gets the device back to you the same day')
    return {
      choice: 'LOCAL',
      title: 'A nearby shop is your best option',
      reason: bits.length
        ? `${partType.name} is a routine repair for a local technician, and it ${bits.join(' and ')}.`
        : `${partType.name} is a routine repair for a local technician and the price is usually well below the service centre.`,
      cautions, savingsVsOfficial, notWorthRepairing,
    }
  }

  if (online.available && partType.diyFriendly) {
    return {
      choice: 'ONLINE',
      title: 'Buy the part and use your own technician',
      reason:
        'No shop on the platform covers this repair in your area yet, but the part is easy to source and simple to fit.',
      cautions, savingsVsOfficial, notWorthRepairing,
    }
  }

  return {
    choice: service.available ? 'SERVICE_CENTER' : 'ONLINE',
    title: service.available ? 'Use the authorised service centre' : 'Buy the part online',
    reason: service.available
      ? 'No verified local shop covers this repair in your area yet, so the service centre is the dependable route.'
      : 'We do not have a service-centre price or a local shop for this repair yet. Buying the part is the only route we can price right now.',
    cautions, savingsVsOfficial, notWorthRepairing,
  }
}
