/**
 * Fills in the indicative street price of each device.
 *
 * There is no public, freely-licensed price list covering 6,600 phone and
 * laptop models in India, so these are ESTIMATES derived from the model's
 * market tier — the same method, and the same honesty rule, already used for
 * the part price references. Every row written here has priceVerified = false
 * and the catalogue labels it "Estimate".
 *
 * Replace a row with a real figure by setting priceMin/priceMax and
 * priceVerified = true; nothing else needs to change.
 */
import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client'

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
})

type Tier = 'BUDGET' | 'MID' | 'PREMIUM' | 'FLAGSHIP'

function phoneTier(brand: string, name: string): Tier {
  const n = `${brand} ${name}`.toLowerCase()
  if (brand === 'Apple') return 'FLAGSHIP'
  if (/\b(ultra|fold|flip|pro max)\b/.test(n)) return 'FLAGSHIP'
  if (/\b(pro|plus|\+|max|gt|find x|galaxy s\d|pixel \d+ pro)\b/.test(n)) return 'PREMIUM'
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

/** Indicative street price band in INR, by category and tier. */
const BANDS: Record<'PHONE' | 'LAPTOP', Record<Tier, [number, number]>> = {
  PHONE: {
    BUDGET: [7000, 13000],
    MID: [14000, 25000],
    PREMIUM: [28000, 55000],
    FLAGSHIP: [60000, 160000],
  },
  LAPTOP: {
    BUDGET: [25000, 38000],
    MID: [40000, 65000],
    PREMIUM: [70000, 130000],
    FLAGSHIP: [110000, 250000],
  },
}

/**
 * Older models street far below launch price. Nudge the band down by roughly
 * 9% a year, floored so it never collapses to nothing.
 */
function ageAdjust([lo, hi]: [number, number], year: number | null): [number, number] {
  if (!year) return [lo, hi]
  const age = Math.max(0, new Date().getFullYear() - year)
  const factor = Math.max(0.3, Math.pow(0.91, age))
  const round100 = (n: number) => Math.round((n * factor) / 100) * 100
  return [round100(lo), round100(hi)]
}

async function main() {
  const devices = await prisma.device.findMany({
    include: { brand: true },
    orderBy: { id: 'asc' },
  })
  console.log(`devices to price: ${devices.length}`)

  let written = 0
  let skipped = 0
  const BATCH = 500

  for (let i = 0; i < devices.length; i += BATCH) {
    const chunk = devices.slice(i, i + BATCH)
    await prisma.$transaction(
      chunk
        .filter((d) => {
          // never overwrite a figure somebody has verified by hand
          if (d.priceVerified) { skipped++; return false }
          return true
        })
        .map((d) => {
          const category = d.category === 'LAPTOP' ? 'LAPTOP' : 'PHONE'
          const tier =
            category === 'LAPTOP'
              ? laptopTier(d.brand.name, d.name)
              : phoneTier(d.brand.name, d.name)
          const [lo, hi] = ageAdjust(BANDS[category][tier], d.releaseYear)
          written++
          return prisma.device.update({
            where: { id: d.id },
            data: { priceMin: lo, priceMax: hi, priceVerified: false },
          })
        }),
    )
    process.stdout.write(`\r  ${Math.min(i + BATCH, devices.length)}/${devices.length}`)
  }

  console.log(`\nDONE  estimated=${written}  left alone (verified)=${skipped}`)
  const sample = await prisma.device.findMany({
    where: { priceMin: { not: null } },
    include: { brand: true },
    take: 6,
    orderBy: { priceMax: 'desc' },
  })
  for (const s of sample) {
    console.log(`  ${s.brand.name} ${s.name} (${s.releaseYear ?? '—'})  ${s.priceMin}–${s.priceMax}`)
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
