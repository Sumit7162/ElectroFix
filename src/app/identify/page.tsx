import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import PhotoIdentify from '@/components/PhotoIdentify'
import { bridgeStatus } from '@/lib/bridge/client'

export const dynamic = 'force-dynamic'

export default async function IdentifyPage() {
  const [parts, pincodes] = await Promise.all([
    prisma.partType.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.pincode.findMany({ orderBy: [{ city: 'asc' }, { area: 'asc' }], take: 80 }),
  ])

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <Link href="/" className="text-xs text-muted hover:text-foreground">
        &larr; Pick the device manually instead
      </Link>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
        Start from a photo
      </h1>
      <p className="mt-1.5 mb-7 max-w-2xl text-sm leading-relaxed text-muted">
        Take a picture of the broken device. We suggest the model and what looks damaged — you
        confirm it, and we compare the three repair routes.
      </p>

      <PhotoIdentify
        parts={parts.map((p) => ({
          slug: p.slug, name: p.name, category: p.category, description: p.description,
          illustration: p.illustration, hotspot: p.hotspot,
        }))}
        pincodes={pincodes.map((p) => ({ code: p.code, area: p.area, city: p.city }))}
        status={bridgeStatus()}
      />
    </div>
  )
}
