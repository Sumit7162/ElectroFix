'use server'

import { prisma } from '@/lib/prisma'

export type BrandRow = { name: string; count: number }
export type DeviceRow = {
  slug: string; name: string; brand: string; year: number | null; category: string
}

/** Brands that actually have models in this category. */
export async function listBrands(category: 'PHONE' | 'LAPTOP'): Promise<BrandRow[]> {
  const grouped = await prisma.device.groupBy({
    by: ['brandId'],
    where: { category },
    _count: { _all: true },
  })
  const brands = await prisma.brand.findMany({
    where: { id: { in: grouped.map((g) => g.brandId) } },
  })
  const nameById = new Map(brands.map((b) => [b.id, b.name]))
  return grouped
    .map((g) => ({ name: nameById.get(g.brandId) ?? '', count: g._count._all }))
    .filter((b) => b.name)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

/**
 * Models for one brand, searched in the database rather than shipped to the
 * browser - the catalogue is far too large to send to every visitor.
 */
export async function searchDevices(
  category: 'PHONE' | 'LAPTOP',
  brand: string,
  query: string,
): Promise<DeviceRow[]> {
  const terms = query.trim().split(/\s+/).filter(Boolean).slice(0, 4)

  const devices = await prisma.device.findMany({
    where: {
      category,
      brand: { name: brand },
      AND: terms.map((t) => ({ name: { contains: t, mode: 'insensitive' as const } })),
    },
    include: { brand: true },
    orderBy: [{ releaseYear: 'desc' }, { name: 'asc' }],
    take: 60,
  })

  return devices.map((d) => ({
    slug: d.slug, name: d.name, brand: d.brand.name, year: d.releaseYear, category: d.category,
  }))
}

/** Search the whole catalogue, any brand. One box for the entire flow. */
export async function searchAllDevices(query: string): Promise<DeviceRow[]> {
  const terms = query.trim().split(/\s+/).filter(Boolean).slice(0, 4)
  if (terms.length === 0) return []

  const devices = await prisma.device.findMany({
    where: {
      AND: terms.map((t) => ({
        OR: [
          { name: { contains: t, mode: 'insensitive' as const } },
          { brand: { name: { contains: t, mode: 'insensitive' as const } } },
        ],
      })),
    },
    include: { brand: true },
    orderBy: [{ releaseYear: 'desc' }, { name: 'asc' }],
    take: 50,
  })
  return devices.map((d) => ({
    slug: d.slug, name: d.name, brand: d.brand.name, year: d.releaseYear, category: d.category,
  }))
}
