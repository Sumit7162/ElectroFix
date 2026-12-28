/**
 * Writes the prices in src/lib/device-prices.json to the Device table.
 * Safe to run again; run it after `prisma db seed` and prisma/device-prices.ts,
 * which fill in the rough estimates for models this file does not cover.
 *
 *   npx tsx scripts/apply-device-prices.ts
 */
import 'dotenv/config'
import { Client } from 'pg'
import prices from '../src/lib/device-prices.json'

type Entry = { min?: number; max?: number; kind: string }

async function main() {
  const rows = Object.entries(prices as Record<string, Entry>)
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    await db.query('BEGIN')
    const r = await db.query(
      `UPDATE "Device" d SET "priceMin" = v.lo, "priceMax" = v.hi, "priceVerified" = v.ok
       FROM unnest($1::text[], $2::int[], $3::int[], $4::bool[]) AS v(slug, lo, hi, ok)
       WHERE d.slug = v.slug`,
      [
        rows.map(([slug]) => slug),
        rows.map(([, p]) => p.min ?? null),
        rows.map(([, p]) => p.max ?? null),
        rows.map(([, p]) => ['flipkart', 'online', 'last'].includes(p.kind)),
      ],
    )
    await db.query('COMMIT')
    console.log(`${r.rowCount} of ${rows.length} device prices applied`)
  } catch (e) {
    await db.query('ROLLBACK')
    throw e
  } finally {
    await db.end()
  }
}

main().catch((e) => { console.error(e); process.exit(1) })
