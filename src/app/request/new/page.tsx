import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import RequestForm from '@/components/RequestForm'

export const dynamic = 'force-dynamic'

export default async function NewRequestPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const deviceSlug = typeof sp.device === 'string' ? sp.device : ''
  const partSlug = typeof sp.part === 'string' ? sp.part : ''
  const pin = typeof sp.pin === 'string' && sp.pin ? sp.pin : ''
  const urgency = typeof sp.urgency === 'string' ? sp.urgency : 'FEW_DAYS'

  const [device, partType, pincodes] = await Promise.all([
    prisma.device.findUnique({ where: { slug: deviceSlug }, include: { brand: true } }),
    prisma.partType.findUnique({ where: { slug: partSlug } }),
    prisma.pincode.findMany({ orderBy: [{ city: 'asc' }, { area: 'asc' }] }),
  ])
  if (!device || !partType) notFound()

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <Link
        href={`/compare/${deviceSlug}/${partSlug}?pin=${pin}&urgency=${urgency}`}
        className="text-xs text-muted hover:text-foreground"
      >
        &larr; Back to comparison
      </Link>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">Get real quotes</h1>
      <p className="mt-1.5 mb-6 text-sm leading-relaxed text-muted">
        Send this one request to every nearby shop that handles this repair. They reply with their
        actual price — you compare and choose.
      </p>

      <RequestForm
        deviceSlug={deviceSlug}
        partSlug={partSlug}
        deviceName={`${device.brand.name} ${device.name}`}
        partName={partType.name}
        pincodes={pincodes.map((p) => ({ code: p.code, area: p.area, city: p.city }))}
        defaultPin={pin || pincodes[0]?.code || '110001'}
        urgency={urgency}
        inWarranty={sp.warranty === '1'}
      />
    </div>
  )
}
