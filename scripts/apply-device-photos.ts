/**
 * Points Device.imageUrl at the photos listed in src/lib/device-photos.json.
 * Safe to run again; run it after `prisma db seed`, which recreates the devices.
 *
 *   npx tsx scripts/apply-device-photos.ts
 */
import 'dotenv/config'
import { Client } from 'pg'
import photos from '../src/lib/device-photos.json'

async function main() {
  const entries = Object.entries(photos as Record<string, { src: string }>)
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    await db.query('BEGIN')
    // only ever clears photos this script manages
    await db.query(`UPDATE "Device" SET "imageUrl" = NULL WHERE "imageUrl" LIKE '/devices/%'`)
    const r = await db.query(
      `UPDATE "Device" d SET "imageUrl" = v.src
       FROM unnest($1::text[], $2::text[]) AS v(slug, src)
       WHERE d.slug = v.slug AND d."imageUrl" IS NULL`,
      [entries.map(([slug]) => slug), entries.map(([, p]) => p.src)],
    )
    await db.query('COMMIT')
    console.log(`${r.rowCount} of ${entries.length} device photos applied`)
  } catch (e) {
    await db.query('ROLLBACK')
    throw e
  } finally {
    await db.end()
  }
}

main().catch((e) => { console.error(e); process.exit(1) })
