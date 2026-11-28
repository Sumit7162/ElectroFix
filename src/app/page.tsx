import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import RepairWizard from '@/components/RepairWizard'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const [deviceCount, brandCount, parts, pincodes] = await Promise.all([
    prisma.device.count(),
    prisma.brand.count(),
    prisma.partType.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.pincode.findMany({ orderBy: [{ city: 'asc' }, { area: 'asc' }], take: 80 }),
  ])

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <section className="mx-auto max-w-3xl text-center">
        <span className="chip chip-pink inline-block px-3 py-1 text-[11px]">
          Phones &amp; laptops · all India
        </span>
        <h1 className="mt-4 text-[34px] font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
          One problem.
          <br className="sm:hidden" /> Three ways to fix it.
          <span className="grad mt-1 block">We tell you which to pick.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-muted">
          Answer six quick questions. We compare buying the part yourself, a nearby repair shop,
          and the brand service centre — then recommend the right one for your device, its age and
          your warranty.
        </p>
      </section>

      <div className="mx-auto mt-7 grid max-w-3xl grid-cols-3 gap-3 text-center">
        {[
          { n: deviceCount.toLocaleString('en-IN'), l: 'models' },
          { n: brandCount, l: 'brands' },
          { n: '3', l: 'routes compared' },
        ].map((s) => (
          <div key={s.l} className="card px-3 py-3.5">
            <p className="text-xl font-extrabold leading-none text-pink sm:text-2xl">{s.n}</p>
            <p className="mt-1 text-[11px] text-muted">{s.l}</p>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-6 max-w-3xl">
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
    </div>
  )
}
