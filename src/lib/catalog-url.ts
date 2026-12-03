/**
 * Client-safe half of the catalogue module: the query shape, its URL encoding and
 * the grade list. Kept apart from catalog.ts so that a client component importing
 * buildHref does not drag the Prisma client into the browser bundle.
 */

export const GRADES = ['ORIGINAL', 'OEM', 'COMPATIBLE', 'REFURBISHED', 'USED'] as const
export type Grade = (typeof GRADES)[number]

export const SORTS = {
  relevance: 'Most relevant',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
  name: 'Device name (A–Z)',
  newest: 'Newest models first',
} as const
export type Sort = keyof typeof SORTS

export const PAGE_SIZE = 24

export type CatalogQuery = {
  q: string
  category: string
  brands: string[]
  parts: string[]
  years: number[]
  grade: Grade
  min: number | null
  max: number | null
  risk: string[]
  verifiedOnly: boolean
  diyOnly: boolean
  sort: Sort
  page: number
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const list = (v: unknown) =>
  str(v)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

export function parseQuery(sp: Record<string, string | string[] | undefined>): CatalogQuery {
  const gradeRaw = str(sp.grade).toUpperCase()
  const sortRaw = str(sp.sort)
  const page = Number(str(sp.page))
  const min = Number(str(sp.min))
  const max = Number(str(sp.max))

  return {
    q: str(sp.q).slice(0, 80),
    category: ['PHONE', 'LAPTOP'].includes(str(sp.cat).toUpperCase())
      ? str(sp.cat).toUpperCase()
      : '',
    brands: list(sp.brand).slice(0, 12),
    parts: list(sp.part).slice(0, 20),
    years: list(sp.year).map(Number).filter((n) => Number.isInteger(n) && n > 1990 && n < 2100).slice(0, 14),
    grade: (GRADES as readonly string[]).includes(gradeRaw) ? (gradeRaw as Grade) : 'OEM',
    min: Number.isFinite(min) && min > 0 ? Math.round(min) : null,
    max: Number.isFinite(max) && max > 0 ? Math.round(max) : null,
    risk: list(sp.risk)
      .map((r) => r.toUpperCase())
      .filter((r) => ['LOW', 'MEDIUM', 'HIGH'].includes(r)),
    verifiedOnly: str(sp.verified) === '1',
    diyOnly: str(sp.diy) === '1',
    sort: (sortRaw in SORTS ? sortRaw : 'relevance') as Sort,
    page: Number.isFinite(page) && page > 1 ? Math.min(Math.round(page), 400) : 1,
  }
}

/** Turn the parsed query back into a query string, with one value overridden. */
export function buildHref(q: CatalogQuery, patch: Partial<CatalogQuery>): string {
  const n = { ...q, ...patch }
  // any change other than paging sends the customer back to the first page
  if (!('page' in patch)) n.page = 1
  const p = new URLSearchParams()
  if (n.q) p.set('q', n.q)
  if (n.category) p.set('cat', n.category)
  if (n.brands.length) p.set('brand', n.brands.join(','))
  if (n.parts.length) p.set('part', n.parts.join(','))
  if (n.years.length) p.set('year', n.years.join(','))
  if (n.grade !== 'OEM') p.set('grade', n.grade)
  if (n.min) p.set('min', String(n.min))
  if (n.max) p.set('max', String(n.max))
  if (n.risk.length) p.set('risk', n.risk.join(','))
  if (n.verifiedOnly) p.set('verified', '1')
  if (n.diyOnly) p.set('diy', '1')
  if (n.sort !== 'relevance') p.set('sort', n.sort)
  if (n.page > 1) p.set('page', String(n.page))
  const s = p.toString()
  return '/catalog' + (s ? '?' + s : '')
}
