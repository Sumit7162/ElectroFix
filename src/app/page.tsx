import { Suspense } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import DeviceCard from '@/components/DeviceCard'
import RepairWizard from '@/components/RepairWizard'
import { photosFor } from '@/lib/part-photos'

export const dynamic = 'force-dynamic'

/** Models with a photo of the exact model for one product row, newest first where the year is known. */
function newest(where: { category?: 'PHONE' | 'LAPTOP'; brand?: { name: string } }) {
  return prisma.device.findMany({
    where: { ...where, imageUrl: { not: null }, NOT: { imageUrl: { startsWith: '/devices/similar/' } } },
    include: { brand: true },
    orderBy: [{ releaseYear: { sort: 'desc', nulls: 'last' } }, { name: 'desc' }],
    take: 6,
  })
}

export default async function Home() {
  const [phones, apple, samsung, laptops, brands] = await Promise.all([
    newest({ category: 'PHONE' }),
    newest({ category: 'PHONE', brand: { name: 'Apple' } }),
    newest({ category: 'PHONE', brand: { name: 'Samsung' } }),
    newest({ category: 'LAPTOP' }),
    prisma.brand.findMany({
      orderBy: [{ devices: { _count: 'desc' } }, { name: 'asc' }],
      take: 16,
    }),
  ])
  const rows = [
    { title: 'Phones', href: '/catalog?cat=PHONE', items: phones },
    { title: 'Apple iPhones', href: '/catalog?cat=PHONE&brand=Apple', items: apple },
    { title: 'Samsung phones', href: '/catalog?cat=PHONE&brand=Samsung', items: samsung },
    { title: 'Laptops', href: '/catalog?cat=LAPTOP', items: laptops },
  ].filter((r) => r.items.length >= 3)

  const [deviceCount, brandCount, parts, pincodes] = await Promise.all([
    prisma.device.count(),
    prisma.brand.count(),
    prisma.partType.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.pincode.findMany({ orderBy: [{ city: 'asc' }, { area: 'asc' }], take: 80 }),
  ])

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <Suspense>
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-pink px-6 py-7 text-white sm:px-10">
        <div className="max-w-xl">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Broken phone or laptop? Compare the cost before you fix it.
          </h1>
          <p className="mt-2 text-sm leading-relaxed">
            Find your model and see the price of the part, a nearby shop and the service centre.
          </p>
        </div>
        <Link href="#find-repair" className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-pinksoft">
          Find my repair
        </Link>
      </section>

      {rows.map((r) => (
        <section key={r.title} className="mt-8">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold tracking-tight">{r.title}</h2>
            <Link href={r.href} className="text-sm font-medium text-pink hover:underline">See all</Link>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {r.items.map((d) => (
              <DeviceCard key={d.slug} item={{ ...d, brandName: d.brand.name }} />
            ))}
          </div>
        </section>
      ))}

      <section id="parts" className="mt-10 scroll-mt-32">
        <h2 className="text-lg font-bold tracking-tight">Spare parts</h2>
        <p className="mt-1 text-sm text-muted">Pick a part, then choose your model to see its price.</p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {parts.map((p) => {
            const photo = photosFor(p.slug)[0]
            if (!photo) return null
            return (
              <Link
                key={p.slug}
                href={`/catalog?cat=${p.category}&part=${p.slug}`}
                className="group overflow-hidden rounded-xl border border-line bg-surface transition hover:shadow-lg"
              >
                <div className="bg-white p-3">
                  <Image
                    src={photo.src}
                    alt=""
                    width={photo.width}
                    height={photo.height}
                    sizes="(min-width: 1024px) 200px, 50vw"
                    className="aspect-square w-full object-contain"
                  />
                </div>
                <div className="border-t border-line p-3">
                  <p className="text-sm font-medium leading-snug group-hover:text-pinksoft">{p.name}</p>
                  <p className="text-[11px] text-muted">{p.category === 'LAPTOP' ? 'Laptop' : 'Phone'}</p>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold tracking-tight">Shop by brand</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {brands.map((b) => (
            <Link
              key={b.slug}
              href={`/catalog?brand=${encodeURIComponent(b.name)}`}
              className="rounded-xl border border-line bg-surface px-3 py-4 text-center text-sm font-semibold transition hover:border-pink hover:text-pinksoft"
            >
              {b.name}
            </Link>
          ))}
        </div>
      </section>

      <div id="find-repair" className="mx-auto mt-12 max-w-3xl scroll-mt-32">
        <h2 className="mb-4 text-center text-xl font-bold tracking-tight">Find my repair</h2>
        <RepairWizard
          deviceCount={deviceCount}
          brandCount={brandCount}
          parts={parts.map((p) => ({
            slug: p.slug, name: p.name, category: p.category,
            description: p.description, illustration: p.illustration, hotspot: p.hotspot,
            symptoms: p.symptoms, explainer: p.explainer,
          }))}
          pincodes={pincodes.map((p) => ({
            code: p.code, area: p.area, city: p.city, state: p.state,
          }))}
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-pink/35 bg-pink/8 p-4">
          <div>
            <p className="text-sm font-bold">Not sure which part broke?</p>
            <p className="mt-0.5 text-xs text-muted">
              Upload a photo — we suggest the model and the damaged part for you to confirm.
            </p>
          </div>
          <Link href="/identify" className="btn px-4 py-2.5 text-sm">
            Start from a photo
          </Link>
        </div>
      </div>

      <section className="mx-auto mt-14 max-w-4xl">
        <h2 className="text-center text-xs font-bold uppercase tracking-[0.18em] text-muted">
          What you get at the end
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {[
            { k: 'A', t: 'Buy the part', c: 'text-violet',
              d: 'Price for every grade — original, OEM, compatible, refurbished — plus what a technician charges to fit it.' },
            { k: 'B', t: 'Nearby shop', c: 'text-yellow',
              d: 'Real shops around you with phone numbers and directions, measured from your actual position.' },
            { k: 'C', t: 'Service centre', c: 'text-cyan',
              d: 'The official published price, and a live Google Maps lookup of the nearest authorised centre.' },
          ].map((o) => (
            <div key={o.k} className="card p-5">
              <p className={`text-[10px] font-bold uppercase tracking-widest ${o.c}`}>
                {o.k} · {o.t}
              </p>
              <p className="mt-2.5 text-xs leading-relaxed text-muted">{o.d}</p>
            </div>
          ))}
        </div>
        <p className="mx-auto mt-5 max-w-xl text-center text-[11px] leading-relaxed text-muted">
          We earn nothing from the service-centre option. It is shown so the other two can be
          judged fairly.
        </p>
      </section>
      </Suspense>
    </div>
  )
}
