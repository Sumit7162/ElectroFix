/**
 * Imports the full device catalogue.
 *
 * Sources - all public, none scraped against a site's terms:
 *   phones   Google Play "supported devices" list, the official Android
 *            device registry published by Google
 *            https://storage.googleapis.com/play_public/supported_devices.csv
 *   iPhones  curated, with real launch years (Apple is not in the Android list)
 *   laptops  open datasets: Regular-2000/laptop-specs (Dell, HP, ThinkPad,
 *            Precision - includes release years) and 37Degrees/DataSets
 *
 * Part prices for imported models are ESTIMATES derived from the market tier
 * of the model name. They are written with verified = false and the UI labels
 * every one of them as an estimate. Only the figures in real-prices.ts are
 * shown as verified.
 */
import 'dotenv/config'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client'

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
})

type Catalogue = {
  phones: Record<string, string[]>
  iphones: [string, number][]
  laptops: Record<string, { name: string; year: number | null }[]>
}

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90)

type Tier = 'BUDGET' | 'MID' | 'PREMIUM' | 'FLAGSHIP'

/** Rough tier from the model name. Only ever produces labelled estimates. */
function phoneTier(brand: string, name: string): Tier {
  const n = `${brand} ${name}`.toLowerCase()
  if (brand === 'Apple') return 'FLAGSHIP'
  if (/\b(ultra|fold|flip|pro max)\b/.test(n)) return 'FLAGSHIP'
  if (/\b(pro|plus|\+|max|ultra|gt|find x|galaxy s\d|pixel \d+ pro)\b/.test(n)) return 'PREMIUM'
  if (/\b(note|galaxy a\d|nord|turbo|neo|ace|edge|reno|f\d\d|t\d)\b/.test(n)) return 'MID'
  return 'BUDGET'
}

function laptopTier(brand: string, name: string): Tier {
  const n = `${brand} ${name}`.toLowerCase()
  if (brand === 'Apple') return 'FLAGSHIP'
  if (/\b(xps|spectre|elitebook|thinkpad x1|zbook|precision|rog|alienware|blade|creator)\b/.test(n))
    return 'PREMIUM'
  if (/\b(latitude|probook|thinkpad|vivobook|ideapad|inspiron|pavilion|nitro|tuf)\b/.test(n))
    return 'MID'
  return 'BUDGET'
}

// indicative ORIGINAL-grade part cost by tier (INR)
const PHONE_BASE: Record<Tier, Record<string, number>> = {
  BUDGET:   { display: 2200, battery: 900,  'charging-port': 500,  'back-glass': 700,  'rear-camera': 900,  speaker: 400 },
  MID:      { display: 3800, battery: 1300, 'charging-port': 700,  'back-glass': 1100, 'rear-camera': 1500, speaker: 600 },
  PREMIUM:  { display: 9500, battery: 2200, 'charging-port': 1200, 'back-glass': 2200, 'rear-camera': 3500, speaker: 1100 },
  FLAGSHIP: { display: 13000, battery: 3000, 'charging-port': 1800, 'back-glass': 3500, 'rear-camera': 4500, speaker: 1500 },
}
const LAPTOP_BASE: Record<Tier, Record<string, number>> = {
  BUDGET:   { 'laptop-display': 4200, 'laptop-battery': 2900, 'laptop-keyboard': 1300, 'dc-jack': 600, ssd: 2600, 'cooling-fan': 1100 },
  MID:      { 'laptop-display': 5200, 'laptop-battery': 3600, 'laptop-keyboard': 1700, 'dc-jack': 750, ssd: 3200, 'cooling-fan': 1400 },
  PREMIUM:  { 'laptop-display': 11000, 'laptop-battery': 5500, 'laptop-keyboard': 3200, 'dc-jack': 1500, ssd: 5000, 'cooling-fan': 2000 },
  FLAGSHIP: { 'laptop-display': 22000, 'laptop-battery': 7500, 'laptop-keyboard': 6000, 'dc-jack': 3500, ssd: 9000, 'cooling-fan': 2200 },
}
const GRADES: Record<string, number> = { ORIGINAL: 1, OEM: 0.72, COMPATIBLE: 0.45 }
const round10 = (n: number) => Math.round(n / 10) * 10

async function main() {
  const file = path.join(process.cwd(), 'prisma', 'catalogue.json')
  const cat = JSON.parse(readFileSync(file, 'utf8')) as Catalogue

  type Row = { brand: string; name: string; category: 'PHONE' | 'LAPTOP'; year: number | null; tier: Tier }
  const rows: Row[] = []

  for (const [brand, names] of Object.entries(cat.phones)) {
    for (const name of names) {
      rows.push({ brand, name, category: 'PHONE', year: null, tier: phoneTier(brand, name) })
    }
  }
  for (const [name, year] of cat.iphones) {
    rows.push({ brand: 'Apple', name, category: 'PHONE', year, tier: 'FLAGSHIP' })
  }
  for (const [brand, items] of Object.entries(cat.laptops)) {
    for (const it of items) {
      rows.push({
        brand, name: it.name, category: 'LAPTOP', year: it.year,
        tier: laptopTier(brand, it.name),
      })
    }
  }
  console.log(`catalogue: ${rows.length} models`)

  // ---------------------------------------------------------------- brands
  const brandNames = [...new Set(rows.map((r) => r.brand))]
  for (const name of brandNames) {
    await prisma.brand.upsert({
      where: { name },
      create: { name, slug: slugify(name) },
      update: {},
    })
  }
  const brands = await prisma.brand.findMany()
  const brandId = new Map(brands.map((b) => [b.name, b.id]))
  console.log(`brands: ${brands.length}`)

  // --------------------------------------------------------------- devices
  const existing = await prisma.device.findMany({ select: { slug: true } })
  const haveSlug = new Set(existing.map((d) => d.slug))

  const seenSlug = new Set(haveSlug)
  const toCreate = []
  for (const r of rows) {
    let slug = slugify(`${r.brand}-${r.name}`)
    if (!slug) continue
    if (seenSlug.has(slug)) continue
    seenSlug.add(slug)
    toCreate.push({
      brandId: brandId.get(r.brand)!, name: r.name, slug,
      category: r.category, releaseYear: r.year,
    })
  }

  console.log(`new devices to insert: ${toCreate.length}`)
  for (let i = 0; i < toCreate.length; i += 2000) {
    await prisma.device.createMany({ data: toCreate.slice(i, i + 2000), skipDuplicates: true })
    process.stdout.write(`\r  devices ${Math.min(i + 2000, toCreate.length)}/${toCreate.length}`)
  }
  console.log('')

  // ----------------------------------------------------- estimated prices
  const parts = await prisma.partType.findMany()
  const partId = new Map(parts.map((p) => [p.slug, p.id]))
  const devices = await prisma.device.findMany({
    select: { id: true, slug: true, name: true, category: true, brandId: true },
  })
  const brandName = new Map(brands.map((b) => [b.id, b.name]))

  const priced = await prisma.partPriceRef.findMany({ select: { deviceId: true } })
  const hasPrices = new Set(priced.map((p) => p.deviceId))

  const refs: {
    deviceId: string; partTypeId: string; grade: 'ORIGINAL' | 'OEM' | 'COMPATIBLE'
    minPrice: number; maxPrice: number; sourceName: string; verified: boolean
  }[] = []

  for (const d of devices) {
    if (hasPrices.has(d.id)) continue
    const brand = brandName.get(d.brandId) ?? ''
    const tier = d.category === 'LAPTOP' ? laptopTier(brand, d.name) : phoneTier(brand, d.name)
    const base = d.category === 'LAPTOP' ? LAPTOP_BASE[tier] : PHONE_BASE[tier]
    for (const [slug, original] of Object.entries(base)) {
      const pid = partId.get(slug)
      if (!pid) continue
      for (const [grade, mult] of Object.entries(GRADES)) {
        refs.push({
          deviceId: d.id, partTypeId: pid, grade: grade as 'ORIGINAL' | 'OEM' | 'COMPATIBLE',
          minPrice: round10(original * mult * 0.88),
          maxPrice: round10(original * mult * 1.15),
          sourceName: 'Estimated from market tier - not verified',
          verified: false,
        })
      }
    }
  }

  console.log(`estimated price rows to insert: ${refs.length}`)
  for (let i = 0; i < refs.length; i += 5000) {
    await prisma.partPriceRef.createMany({ data: refs.slice(i, i + 5000), skipDuplicates: true })
    process.stdout.write(`\r  prices ${Math.min(i + 5000, refs.length)}/${refs.length}`)
  }
  console.log('')

  const [dCount, pCount, vCount] = await Promise.all([
    prisma.device.count(),
    prisma.partPriceRef.count(),
    prisma.partPriceRef.count({ where: { verified: true } }),
  ])
  console.log(`\nDONE  devices=${dCount}  priceRefs=${pCount}  verified=${vCount}`)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
