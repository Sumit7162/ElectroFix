/**
 * FixFinder AI - development seed.
 *
 * NOTE: every price here is an INDICATIVE DEMO VALUE used to make the
 * comparison screen work end to end. Shops, service centres and phone
 * numbers are sample records, not real businesses. Replace them with
 * verified local data before showing this to real customers.
 */
import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client'
import { PINCODES } from './pincodes'
import { VERIFIED_OFFICIAL, VERIFIED_PARTS } from './real-prices'
import { SYMPTOMS } from './symptoms'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

type Tier =
  | 'PHONE_BUDGET'
  | 'PHONE_MID'
  | 'PHONE_PREMIUM'
  | 'PHONE_FLAGSHIP'
  | 'LAPTOP_BUDGET'
  | 'LAPTOP_PREMIUM'

const PART_TYPES = [
  { slug: 'display', name: 'Display / Screen', category: 'PHONE', description: 'Cracked, black, lines on screen or touch not working.', diyFriendly: true, boardPaired: false, risk: 'MEDIUM', sortOrder: 10 , illustration: 'screen', hotspot: 'screen' },
  { slug: 'battery', name: 'Battery', category: 'PHONE', description: 'Drains fast, swollen, or phone switches off suddenly.', diyFriendly: true, boardPaired: false, risk: 'LOW', sortOrder: 20 , illustration: 'battery', hotspot: 'inside' },
  { slug: 'charging-port', name: 'Charging Port', category: 'PHONE', description: 'Not charging, loose cable or slow charging.', diyFriendly: true, boardPaired: false, risk: 'MEDIUM', sortOrder: 30 , illustration: 'port', hotspot: 'port' },
  { slug: 'back-glass', name: 'Back Glass / Body', category: 'PHONE', description: 'Cracked back panel or damaged frame.', diyFriendly: true, boardPaired: false, risk: 'LOW', sortOrder: 40 , illustration: 'backglass', hotspot: 'back' },
  { slug: 'rear-camera', name: 'Rear Camera', category: 'PHONE', description: 'Blurry, black or shaking rear camera, cracked camera glass.', diyFriendly: true, boardPaired: false, risk: 'MEDIUM', sortOrder: 50 , illustration: 'camera', hotspot: 'rear-camera' },
  { slug: 'front-camera', name: 'Front Camera', category: 'PHONE', description: 'Selfie camera not working or blurred.', diyFriendly: true, boardPaired: false, risk: 'MEDIUM', sortOrder: 60 , illustration: 'camera', hotspot: 'front-camera' },
  { slug: 'speaker', name: 'Speaker / Mic', category: 'PHONE', description: 'No sound, low volume or caller cannot hear you.', diyFriendly: true, boardPaired: false, risk: 'LOW', sortOrder: 70 , illustration: 'speaker', hotspot: 'speaker' },
  { slug: 'biometrics', name: 'Fingerprint / Face ID', category: 'PHONE', description: 'Fingerprint or face unlock stopped working.', diyFriendly: false, boardPaired: true, risk: 'HIGH', sortOrder: 80 , illustration: 'fingerprint', hotspot: 'fingerprint' },
  { slug: 'power-volume-button', name: 'Power / Volume Button', category: 'PHONE', description: 'Button stuck, loose or not responding.', diyFriendly: true, boardPaired: false, risk: 'LOW', sortOrder: 90 , illustration: 'button', hotspot: 'button' },
  { slug: 'motherboard', name: 'Motherboard / Water Damage', category: 'PHONE', description: 'Dead phone, no display, water damage or boot loop.', diyFriendly: false, boardPaired: true, risk: 'HIGH', sortOrder: 100 , illustration: 'board', hotspot: 'inside' },
  { slug: 'laptop-display', name: 'Laptop Display Panel', category: 'LAPTOP', description: 'Cracked screen, lines, flickering or no display.', diyFriendly: true, boardPaired: false, risk: 'MEDIUM', sortOrder: 110 , illustration: 'screen', hotspot: 'screen' },
  { slug: 'laptop-battery', name: 'Laptop Battery', category: 'LAPTOP', description: 'Backup dropped, not charging or battery swollen.', diyFriendly: true, boardPaired: false, risk: 'LOW', sortOrder: 120 , illustration: 'battery', hotspot: 'inside' },
  { slug: 'laptop-keyboard', name: 'Keyboard', category: 'LAPTOP', description: 'Keys not working, stuck or liquid spill on keyboard.', diyFriendly: true, boardPaired: false, risk: 'LOW', sortOrder: 130 , illustration: 'keyboard', hotspot: 'keyboard' },
  { slug: 'dc-jack', name: 'Charging Port / DC Jack', category: 'LAPTOP', description: 'Charger not detected or port loose.', diyFriendly: false, boardPaired: false, risk: 'MEDIUM', sortOrder: 140 , illustration: 'port', hotspot: 'port' },
  { slug: 'ssd', name: 'SSD / Storage', category: 'LAPTOP', description: 'Slow, storage full or drive not detected.', diyFriendly: true, boardPaired: false, risk: 'LOW', sortOrder: 150 , illustration: 'storage', hotspot: 'inside' },
  { slug: 'ram', name: 'RAM Upgrade', category: 'LAPTOP', description: 'Laptop hangs, want more memory.', diyFriendly: true, boardPaired: false, risk: 'LOW', sortOrder: 160 , illustration: 'memory', hotspot: 'inside' },
  { slug: 'hinge', name: 'Hinge / Body', category: 'LAPTOP', description: 'Loose or broken hinge, cracked body.', diyFriendly: false, boardPaired: false, risk: 'MEDIUM', sortOrder: 170 , illustration: 'hinge', hotspot: 'hinge' },
  { slug: 'trackpad', name: 'Trackpad', category: 'LAPTOP', description: 'Touchpad not clicking or not responding.', diyFriendly: true, boardPaired: false, risk: 'LOW', sortOrder: 180 , illustration: 'trackpad', hotspot: 'trackpad' },
  { slug: 'cooling-fan', name: 'Cooling Fan', category: 'LAPTOP', description: 'Overheating, loud fan noise or sudden shutdown.', diyFriendly: true, boardPaired: false, risk: 'LOW', sortOrder: 190 , illustration: 'fan', hotspot: 'inside' },
  { slug: 'laptop-motherboard', name: 'Motherboard / Liquid Damage', category: 'LAPTOP', description: 'Dead laptop, no power or liquid spill inside.', diyFriendly: false, boardPaired: true, risk: 'HIGH', sortOrder: 200 , illustration: 'board', hotspot: 'inside' },
] as const

// Indicative ORIGINAL-grade part cost (INR) by tier.
const BASE: Record<Tier, Record<string, number>> = {
  PHONE_BUDGET:   { display: 2200, battery: 900,  'charging-port': 500,  'back-glass': 700,  'rear-camera': 900,  'front-camera': 600,  speaker: 400,  biometrics: 1200, 'power-volume-button': 300, motherboard: 4500 },
  PHONE_MID:      { display: 3800, battery: 1300, 'charging-port': 700,  'back-glass': 1100, 'rear-camera': 1500, 'front-camera': 900,  speaker: 600,  biometrics: 1800, 'power-volume-button': 400, motherboard: 7500 },
  PHONE_PREMIUM:  { display: 9500, battery: 2200, 'charging-port': 1200, 'back-glass': 2200, 'rear-camera': 3500, 'front-camera': 1800, speaker: 1100, biometrics: 3500, 'power-volume-button': 700, motherboard: 14000 },
  PHONE_FLAGSHIP: { display: 11000, battery: 3000, 'charging-port': 1800, 'back-glass': 3500, 'rear-camera': 4500, 'front-camera': 2800, speaker: 1500, biometrics: 6500, 'power-volume-button': 1200, motherboard: 18000 },
  LAPTOP_BUDGET:  { 'laptop-display': 4500, 'laptop-battery': 3200, 'laptop-keyboard': 1500, 'dc-jack': 600, ssd: 2800, ram: 2200, hinge: 900, trackpad: 1500, 'cooling-fan': 1200, 'laptop-motherboard': 12000 },
  LAPTOP_PREMIUM: { 'laptop-display': 22000, 'laptop-battery': 7500, 'laptop-keyboard': 6000, 'dc-jack': 3500, ssd: 9000, ram: 8000, hinge: 2500, trackpad: 5500, 'cooling-fan': 2200, 'laptop-motherboard': 35000 },
}

// Which grades realistically exist in the market for each part.
const GRADES: Record<string, string[]> = {
  display: ['ORIGINAL', 'OEM', 'COMPATIBLE', 'REFURBISHED'],
  battery: ['ORIGINAL', 'OEM', 'COMPATIBLE'],
  'charging-port': ['ORIGINAL', 'COMPATIBLE'],
  'back-glass': ['ORIGINAL', 'COMPATIBLE'],
  'rear-camera': ['ORIGINAL', 'OEM', 'USED'],
  'front-camera': ['ORIGINAL', 'OEM', 'USED'],
  speaker: ['ORIGINAL', 'COMPATIBLE'],
  biometrics: ['ORIGINAL', 'USED'],
  'power-volume-button': ['COMPATIBLE'],
  motherboard: ['ORIGINAL', 'REFURBISHED', 'USED'],
  'laptop-display': ['ORIGINAL', 'COMPATIBLE', 'REFURBISHED'],
  'laptop-battery': ['ORIGINAL', 'COMPATIBLE'],
  'laptop-keyboard': ['ORIGINAL', 'COMPATIBLE'],
  'dc-jack': ['ORIGINAL', 'COMPATIBLE'],
  ssd: ['ORIGINAL', 'COMPATIBLE'],
  ram: ['ORIGINAL', 'COMPATIBLE'],
  hinge: ['ORIGINAL', 'COMPATIBLE'],
  trackpad: ['ORIGINAL', 'COMPATIBLE'],
  'cooling-fan': ['ORIGINAL', 'COMPATIBLE'],
  'laptop-motherboard': ['ORIGINAL', 'REFURBISHED', 'USED'],
}

const GRADE_MULTIPLIER: Record<string, number> = {
  ORIGINAL: 1, OEM: 0.72, REFURBISHED: 0.58, COMPATIBLE: 0.45, USED: 0.38,
}

// Typical fitting charge a local technician adds, [min, max] INR.
const LABOUR: Record<string, [number, number]> = {
  display: [400, 700], battery: [250, 450], 'charging-port': [350, 600],
  'back-glass': [400, 800], 'rear-camera': [300, 500], 'front-camera': [300, 500],
  speaker: [250, 400], biometrics: [600, 1200], 'power-volume-button': [250, 400],
  motherboard: [1500, 3000],
  'laptop-display': [700, 1200], 'laptop-battery': [400, 700], 'laptop-keyboard': [600, 1000],
  'dc-jack': [700, 1200], ssd: [300, 600], ram: [200, 400], hinge: [900, 1500],
  trackpad: [700, 1200], 'cooling-fan': [700, 1200], 'laptop-motherboard': [2000, 4000],
}

// Parts a brand service centre publishes a price for.
const OFFICIAL_PARTS = ['display', 'battery', 'charging-port', 'back-glass', 'rear-camera', 'motherboard',
  'laptop-display', 'laptop-battery', 'laptop-keyboard', 'laptop-motherboard']

type DeviceSeed = {
  brand: string; name: string; category: 'PHONE' | 'LAPTOP'; year: number
  resale: number; tier: Tier; exclude?: string[]; overrides?: Record<string, number>
}

const DEVICES: DeviceSeed[] = [
  { brand: 'Apple', name: 'iPhone 12', category: 'PHONE', year: 2020, resale: 22000, tier: 'PHONE_FLAGSHIP', overrides: { display: 7500, battery: 2500 } },
  { brand: 'Apple', name: 'iPhone 13', category: 'PHONE', year: 2021, resale: 32000, tier: 'PHONE_FLAGSHIP', overrides: { display: 9500 } },
  { brand: 'Apple', name: 'iPhone 14', category: 'PHONE', year: 2022, resale: 42000, tier: 'PHONE_FLAGSHIP', overrides: { display: 12000 } },
  { brand: 'Apple', name: 'iPhone 15', category: 'PHONE', year: 2023, resale: 55000, tier: 'PHONE_FLAGSHIP', overrides: { display: 15000, 'charging-port': 2500 } },
  { brand: 'Samsung', name: 'Galaxy S23 5G', category: 'PHONE', year: 2023, resale: 38000, tier: 'PHONE_PREMIUM' },
  { brand: 'Samsung', name: 'Galaxy A54 5G', category: 'PHONE', year: 2023, resale: 22000, tier: 'PHONE_MID', overrides: { display: 5200 } },
  { brand: 'Samsung', name: 'Galaxy M34 5G', category: 'PHONE', year: 2023, resale: 13000, tier: 'PHONE_MID' },
  { brand: 'Xiaomi', name: 'Redmi Note 13 Pro 5G', category: 'PHONE', year: 2024, resale: 16000, tier: 'PHONE_MID' },
  { brand: 'Xiaomi', name: 'Redmi Note 12 5G', category: 'PHONE', year: 2023, resale: 11000, tier: 'PHONE_MID', overrides: { display: 3200 } },
  { brand: 'Xiaomi', name: 'Redmi 12', category: 'PHONE', year: 2023, resale: 7500, tier: 'PHONE_BUDGET' },
  { brand: 'OnePlus', name: 'OnePlus 11R 5G', category: 'PHONE', year: 2023, resale: 26000, tier: 'PHONE_PREMIUM' },
  { brand: 'OnePlus', name: 'Nord CE 3 Lite 5G', category: 'PHONE', year: 2023, resale: 12000, tier: 'PHONE_MID' },
  { brand: 'Realme', name: 'Realme 11 Pro 5G', category: 'PHONE', year: 2023, resale: 15000, tier: 'PHONE_MID' },
  { brand: 'Realme', name: 'Narzo 60 5G', category: 'PHONE', year: 2023, resale: 11000, tier: 'PHONE_BUDGET' },
  { brand: 'Vivo', name: 'Vivo T2 5G', category: 'PHONE', year: 2023, resale: 11000, tier: 'PHONE_BUDGET' },
  { brand: 'Oppo', name: 'Oppo A78 5G', category: 'PHONE', year: 2023, resale: 10000, tier: 'PHONE_BUDGET' },
  { brand: 'Apple', name: 'MacBook Air M1', category: 'LAPTOP', year: 2020, resale: 48000, tier: 'LAPTOP_PREMIUM', exclude: ['ssd', 'ram', 'cooling-fan'] },
  { brand: 'Apple', name: 'MacBook Air M2', category: 'LAPTOP', year: 2022, resale: 62000, tier: 'LAPTOP_PREMIUM', exclude: ['ssd', 'ram', 'cooling-fan'] },
  { brand: 'Dell', name: 'Inspiron 15 3520', category: 'LAPTOP', year: 2022, resale: 28000, tier: 'LAPTOP_BUDGET' },
  { brand: 'HP', name: 'Pavilion 14', category: 'LAPTOP', year: 2022, resale: 32000, tier: 'LAPTOP_BUDGET' },
  { brand: 'Lenovo', name: 'IdeaPad Slim 3', category: 'LAPTOP', year: 2023, resale: 26000, tier: 'LAPTOP_BUDGET' },
  { brand: 'Asus', name: 'VivoBook 15', category: 'LAPTOP', year: 2022, resale: 25000, tier: 'LAPTOP_BUDGET' },
]


const PHONE_PARTS = PART_TYPES.filter((p) => p.category === 'PHONE').map((p) => p.slug as string)
const LAPTOP_PARTS = PART_TYPES.filter((p) => p.category === 'LAPTOP').map((p) => p.slug as string)

type ShopSeed = {
  name: string; owner: string; pincode: string; address: string
  rating: number; count: number; verified: boolean; specialties: string[]
}

const NAME_PATTERNS = [
  '{a} Mobile Care', '{a} Gadget Clinic', 'iFix {a}', '{a} Repair Studio',
  '{a} Device Care', '{a} Cell Point', '{a} Mobile Hub', 'TechPoint {a}',
  '{a} Fix Lab', '{a} Mobile Doctors',
]
const OWNERS = [
  'R. Sharma', 'I. Khan', 'N. Arora', 'S. Verma', 'A. Goel', 'P. Yadav',
  'H. Rana', 'M. Gupta', 'A. Singh', 'D. Chauhan', 'K. Sethi', 'V. Nair',
  'S. Reddy', 'T. Iyer', 'B. Das', 'J. Patel', 'G. Mehta', 'L. Pillai',
]

/**
 * Sample shop listings, one or two per locality, so the quote flow can be
 * demonstrated before real shops sign up. Every row is written with
 * isSample = true and the UI labels it as unverified - no customer is ever
 * shown one of these as a confirmed business.
 */
function buildShops(): ShopSeed[] {
  const out: ShopSeed[] = []
  PINCODES.forEach((pin, i) => {
    const howMany = i % 3 === 0 ? 2 : 1
    for (let n = 0; n < howMany; n++) {
      const k = i * 2 + n
      const laptopShop = k % 4 === 0
      const fullPhone = k % 3 !== 0
      out.push({
        name: NAME_PATTERNS[k % NAME_PATTERNS.length].replace('{a}', pin.area.split(' ')[0]),
        owner: OWNERS[k % OWNERS.length],
        pincode: pin.code,
        address: `${pin.area}, ${pin.city}`,
        rating: Number((3.8 + ((k * 7) % 11) / 10).toFixed(1)),
        count: 20 + ((k * 37) % 190),
        verified: k % 5 !== 0,
        specialties: laptopShop
          ? [...LAPTOP_PARTS, 'display', 'battery']
          : fullPhone
            ? PHONE_PARTS
            : ['display', 'battery', 'charging-port', 'back-glass', 'speaker'],
      })
    }
  })
  return out
}

const SHOPS = buildShops()

/**
 * Deliberately empty. We used to seed invented authorised-centre addresses,
 * which risked sending a customer to a place that does not exist. Centres are
 * now looked up live on Google Maps from the brand name and the customer's
 * pincode, so the result is always real and always current. Real, verified
 * centre records can still be added to this table later.
 */
const SERVICE_CENTERS: { brand: string; name: string; pincode: string; address: string }[] = []

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const round10 = (n: number) => Math.round(n / 10) * 10
const round50 = (n: number) => Math.round(n / 50) * 50

async function main() {
  console.log('Clearing existing data...')
  await prisma.rating.deleteMany()
  await prisma.quote.deleteMany()
  await prisma.repairRequest.deleteMany()
  await prisma.officialPrice.deleteMany()
  await prisma.partPriceRef.deleteMany()
  await prisma.labourRate.deleteMany()
  await prisma.device.deleteMany()
  await prisma.serviceCenter.deleteMany()
  await prisma.partType.deleteMany()
  await prisma.brand.deleteMany()
  await prisma.shop.deleteMany()
  await prisma.pincode.deleteMany()

  console.log('Seeding pincodes...')
  await prisma.pincode.createMany({ data: PINCODES })
  const pinMap = new Map(PINCODES.map((p) => [p.code, p]))

  console.log('Seeding part types...')
  const partIds = new Map<string, string>()
  for (const p of PART_TYPES) {
    const row = await prisma.partType.create({
      data: {
        slug: p.slug, name: p.name, description: p.description,
        category: p.category, diyFriendly: p.diyFriendly,
        boardPaired: p.boardPaired, risk: p.risk, sortOrder: p.sortOrder,
        illustration: p.illustration, hotspot: p.hotspot,
        symptoms: SYMPTOMS[p.slug]?.symptoms ?? [],
        explainer: SYMPTOMS[p.slug]?.explainer ?? '',
      },
    })
    partIds.set(p.slug, row.id)
  }

  console.log('Seeding labour rates...')
  for (const p of PART_TYPES) {
    const [min, max] = LABOUR[p.slug]
    await prisma.labourRate.create({
      data: { partTypeId: partIds.get(p.slug)!, category: p.category, minPrice: min, maxPrice: max },
    })
  }

  console.log('Seeding brands and devices...')
  const brandIds = new Map<string, string>()
  for (const name of [...new Set(DEVICES.map((d) => d.brand))]) {
    const row = await prisma.brand.create({ data: { name, slug: slugify(name) } })
    brandIds.set(name, row.id)
  }

  let refCount = 0
  let officialCount = 0
  for (const d of DEVICES) {
    const device = await prisma.device.create({
      data: {
        brandId: brandIds.get(d.brand)!, name: d.name, slug: slugify(d.brand + '-' + d.name),
        category: d.category, releaseYear: d.year, resaleValue: d.resale,
      },
    })

    const base = { ...BASE[d.tier], ...(d.overrides ?? {}) }
    for (const [slug, original] of Object.entries(base)) {
      if (d.exclude?.includes(slug)) continue
      for (const grade of GRADES[slug]) {
        const m = GRADE_MULTIPLIER[grade]
        await prisma.partPriceRef.create({
          data: {
            deviceId: device.id, partTypeId: partIds.get(slug)!, grade: grade as never,
            minPrice: round10(original * m * 0.88),
            maxPrice: round10(original * m * 1.15),
            sourceName: 'Estimated from market tier - not verified',
          },
        })
        refCount++
      }

      if (OFFICIAL_PARTS.includes(slug)) {
        const [lmin, lmax] = LABOUR[slug]
        await prisma.officialPrice.create({
          data: {
            deviceId: device.id, partTypeId: partIds.get(slug)!,
            price: round50(original * 1.45 + ((lmin + lmax) / 2) * 1.6),
            turnaroundDays: slug.includes('motherboard') ? 7 : 3,
          },
        })
        officialCount++
      }
    }
  }

  console.log('Applying verified prices from published sources...')
  let verifiedParts = 0
  for (const v of VERIFIED_PARTS) {
    const device = await prisma.device.findUnique({ where: { slug: v.device } })
    const part = await prisma.partType.findUnique({ where: { slug: v.part } })
    if (!device || !part) continue
    await prisma.partPriceRef.upsert({
      where: {
        deviceId_partTypeId_grade: {
          deviceId: device.id, partTypeId: part.id, grade: v.grade,
        },
      },
      create: {
        deviceId: device.id, partTypeId: part.id, grade: v.grade,
        minPrice: v.min, maxPrice: v.max,
        sourceName: v.source, sourceUrl: v.sourceUrl, verified: true,
      },
      update: {
        minPrice: v.min, maxPrice: v.max,
        sourceName: v.source, sourceUrl: v.sourceUrl, verified: true,
      },
    })
    verifiedParts++
  }

  let verifiedOfficial = 0
  for (const v of VERIFIED_OFFICIAL) {
    const device = await prisma.device.findUnique({ where: { slug: v.device } })
    const part = await prisma.partType.findUnique({ where: { slug: v.part } })
    if (!device || !part) continue
    await prisma.officialPrice.upsert({
      where: { deviceId_partTypeId: { deviceId: device.id, partTypeId: part.id } },
      create: {
        deviceId: device.id, partTypeId: part.id, price: v.price,
        turnaroundDays: v.turnaroundDays, sourceName: v.source,
        sourceUrl: v.sourceUrl, verified: true,
      },
      update: {
        price: v.price, turnaroundDays: v.turnaroundDays,
        sourceName: v.source, sourceUrl: v.sourceUrl, verified: true,
      },
    })
    verifiedOfficial++
  }

  console.log('Seeding shops...')
  for (let i = 0; i < SHOPS.length; i++) {
    const s = SHOPS[i]
    const pin = pinMap.get(s.pincode)!
    await prisma.shop.create({
      data: {
        name: s.name, ownerName: s.owner,
        // sample rows get an unusable placeholder on purpose
        phone: 'not verified',
        address: s.address, city: pin.city, pincode: s.pincode,
        lat: pin.lat + (Math.random() - 0.5) * 0.012,
        lng: pin.lng + (Math.random() - 0.5) * 0.012,
        verified: s.verified, rating: s.rating, ratingCount: s.count,
        specialties: s.specialties as string[], serviceRadiusKm: 15,
        isSample: true,
      },
    })
  }

  console.log('Seeding service centres...')
  for (const c of SERVICE_CENTERS) {
    const pin = pinMap.get(c.pincode)!
    await prisma.serviceCenter.create({
      data: {
        brandId: brandIds.get(c.brand)!, name: c.name, address: c.address,
        city: pin.city, pincode: c.pincode, lat: pin.lat, lng: pin.lng, authorized: true,
      },
    })
  }

  console.log('\nSeed complete:')
  console.log('  ' + PINCODES.length + ' pincodes')
  console.log('  ' + PART_TYPES.length + ' part types')
  console.log('  ' + brandIds.size + ' brands')
  console.log('  ' + DEVICES.length + ' devices')
  console.log('  ' + refCount + ' online part price references')
  console.log('  ' + officialCount + ' service-centre prices')
  console.log('  ' + verifiedParts + ' VERIFIED part prices (published sources)')
  console.log('  ' + verifiedOfficial + ' VERIFIED service-centre prices (brand price lists)')
  console.log('  ' + SHOPS.length + ' local shops')
  console.log('  ' + SERVICE_CENTERS.length + ' service centres')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
