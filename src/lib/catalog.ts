import { prisma } from '@/lib/prisma'
import type { Prisma } from '@/generated/prisma/client'
import type { DeviceCategory } from '@/generated/prisma/enums'
import { PAGE_SIZE, type CatalogQuery } from '@/lib/catalog-url'

export * from '@/lib/catalog-url'

/**
 * The catalogue is a product catalogue: one card is one device model, the way
 * a shop lists handsets and laptops. Repairs hang off the model rather than
 * the other way round, so a customer browses to their phone first and only
 * then sees what each repair on it costs.
 */

function whereFor(q: CatalogQuery): Prisma.DeviceWhereInput {
  const where: Prisma.DeviceWhereInput = {}
  if (q.category) where.category = q.category as DeviceCategory
  if (q.brands.length) where.brand = { name: { in: q.brands } }
  if (q.years.length) where.releaseYear = { in: q.years }
  if (q.min !== null) where.priceMax = { gte: q.min }
  if (q.max !== null) where.priceMin = { lte: q.max }

  // a model qualifies on the part and price filters if ANY of its priced
  // repairs qualifies
  const ref: Prisma.PartPriceRefWhereInput = { grade: q.grade }
  let refFiltered = false
  if (q.parts.length) {
    ref.partType = { slug: { in: q.parts } }
    refFiltered = true
  }
  if (q.verifiedOnly) {
    ref.verified = true
    refFiltered = true
  }
  if (refFiltered) where.priceRefs = { some: ref }

  if (q.q) {
    const text = q.q
    where.OR = [
      { name: { contains: text, mode: 'insensitive' } },
      { brand: { name: { contains: text, mode: 'insensitive' } } },
      { modelNumber: { contains: text, mode: 'insensitive' } },
    ]
  }
  return where
}

function orderFor(q: CatalogQuery): Prisma.DeviceOrderByWithRelationInput[] {
  switch (q.sort) {
    case 'price_asc':
      return [{ priceMin: 'asc' }, { name: 'asc' }]
    case 'price_desc':
      return [{ priceMin: 'desc' }, { name: 'asc' }]
    case 'name':
      return [{ name: 'asc' }]
    case 'newest':
      return [{ releaseYear: { sort: 'desc', nulls: 'last' } }, { name: 'asc' }]
    default:
      // models with a real photo lead, like any shop front
      return [
        { imageUrl: { sort: 'asc', nulls: 'last' } },
        { brand: { name: 'asc' } },
        { releaseYear: { sort: 'desc', nulls: 'last' } },
        { name: 'asc' },
      ]
  }
}

export type CatalogDevice = {
  slug: string
  name: string
  modelNumber: string | null
  brandName: string
  category: string
  releaseYear: number | null
  resaleValue: number | null
  imageUrl: string | null
  priceMin: number | null
  priceMax: number | null
  priceVerified: boolean
  repairCount: number
  cheapestRepair: number | null
  anyVerified: boolean
}

export async function searchCatalog(q: CatalogQuery) {
  const where = whereFor(q)
  const [total, devices] = await Promise.all([
    prisma.device.count({ where }),
    prisma.device.findMany({
      where,
      include: {
        brand: true,
        priceRefs: {
          where: { grade: q.grade },
          select: { minPrice: true, verified: true },
        },
      },
      orderBy: orderFor(q),
      skip: (q.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ])

  const items: CatalogDevice[] = devices.map((d) => ({
    slug: d.slug,
    name: d.name,
    modelNumber: d.modelNumber,
    brandName: d.brand.name,
    category: d.category,
    releaseYear: d.releaseYear,
    resaleValue: d.resaleValue,
    imageUrl: d.imageUrl,
    priceMin: d.priceMin,
    priceMax: d.priceMax,
    priceVerified: d.priceVerified,
    repairCount: d.priceRefs.length,
    cheapestRepair: d.priceRefs.length
      ? Math.min(...d.priceRefs.map((p) => p.minPrice))
      : null,
    anyVerified: d.priceRefs.some((p) => p.verified),
  }))

  return { items, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) }
}

/** Facets for the sidebar. */
export async function catalogFacets() {
  const [brands, parts, years] = await Promise.all([
    prisma.brand.findMany({
      select: { name: true, _count: { select: { devices: true } } },
      orderBy: [{ devices: { _count: 'desc' } }, { name: 'asc' }],
    }),
    prisma.partType.findMany({
      select: { slug: true, name: true, category: true, risk: true, diyFriendly: true },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.device.groupBy({
      by: ['releaseYear'],
      _count: { _all: true },
      orderBy: { releaseYear: 'desc' },
    }),
  ])
  return {
    brands: brands
      .filter((b) => b._count.devices > 0)
      .map((b) => ({ name: b.name, count: b._count.devices })),
    parts,
    years: years
      .filter((y) => y.releaseYear !== null)
      .map((y) => ({ year: y.releaseYear as number, count: y._count._all }))
      .slice(0, 14),
  }
}

export type DeviceRepair = {
  slug: string
  name: string
  illustration: string
  risk: string
  boardPaired: boolean
  diyFriendly: boolean
  grades: { grade: string; minPrice: number; maxPrice: number; verified: boolean }[]
  labourMin: number
  labourMax: number
  officialPrice: number | null
  turnaroundDays: number | null
}

/** Everything the model page needs: the device plus each repair priced for it. */
export async function deviceWithRepairs(slug: string) {
  const device = await prisma.device.findUnique({
    where: { slug },
    include: { brand: true },
  })
  if (!device) return null

  const [refs, labours, official] = await Promise.all([
    prisma.partPriceRef.findMany({
      where: { deviceId: device.id },
      include: { partType: true },
      orderBy: [{ partType: { sortOrder: 'asc' } }],
    }),
    prisma.labourRate.findMany({ where: { category: device.category } }),
    prisma.officialPrice.findMany({ where: { deviceId: device.id } }),
  ])

  const labourMap = new Map(labours.map((l) => [l.partTypeId, l]))
  const officialMap = new Map(official.map((o) => [o.partTypeId, o]))
  const order = new Map<string, number>()
  const byPart = new Map<string, DeviceRepair>()

  for (const r of refs) {
    const key = r.partType.slug
    if (!byPart.has(key)) {
      const lab = labourMap.get(r.partTypeId)
      const off = officialMap.get(r.partTypeId)
      order.set(key, r.partType.sortOrder)
      byPart.set(key, {
        slug: r.partType.slug,
        name: r.partType.name,
        illustration: r.partType.illustration,
        risk: r.partType.risk,
        boardPaired: r.partType.boardPaired,
        diyFriendly: r.partType.diyFriendly,
        grades: [],
        labourMin: lab?.minPrice ?? 0,
        labourMax: lab?.maxPrice ?? 0,
        officialPrice: off?.price ?? null,
        turnaroundDays: off?.turnaroundDays ?? null,
      })
    }
    byPart.get(key)!.grades.push({
      grade: r.grade,
      minPrice: r.minPrice,
      maxPrice: r.maxPrice,
      verified: r.verified,
    })
  }

  const repairs = [...byPart.values()].sort(
    (a, b) => (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0),
  )
  return { device, repairs }
}
