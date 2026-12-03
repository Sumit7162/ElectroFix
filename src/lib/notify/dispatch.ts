import { prisma } from '@/lib/prisma'
import { haversineKm } from '@/lib/geo'
import { getNotifyBackend, selectedNotifyBackendName, toE164 } from './backends'
import { newRequestBody, quoteAcceptedBody } from './templates'

/**
 * Phase 3 fan-out. When a request comes in, every shop that handles that part
 * and covers that area hears about it - without anyone having to sit on the
 * /shop screen waiting.
 *
 * The outbox is written BEFORE the provider is called, so a crash mid-send
 * leaves a QUEUED row that can be retried, never a silently lost alert.
 */

const DEFAULT_CHANNEL = 'WHATSAPP' as const

/**
 * Sample shops carry the placeholder "not verified" where a phone number
 * would be, so nobody ever messages an invented business. That is worth
 * keeping - but it would otherwise make the whole alert flow undemonstrable.
 *
 * The development outbox sends nothing anywhere, so it can still show what a
 * shop would have received. A live provider cannot, so the row fails honestly
 * and says why.
 */
function recipientFor(
  rawPhone: string,
  backendName: string,
): { toPhone: string; status?: 'FAILED'; error?: string } {
  const e164 = toE164(rawPhone)
  if (e164) return { toPhone: e164 }
  if (backendName === 'outbox') return { toPhone: rawPhone }
  return {
    toPhone: rawPhone,
    status: 'FAILED',
    error: 'Shop has no usable phone number - this is a sample row, not a real business.',
  }
}

/** True when the stored value is a placeholder rather than a real number. */
export function isPlaceholderNumber(toPhone: string): boolean {
  return !toPhone.startsWith('+')
}

/** Shops that handle this part and whose service radius reaches the customer. */
export async function matchingShops(input: {
  partSlug: string
  pincode: string
}): Promise<{ id: string; name: string; phone: string; distanceKm: number | null }[]> {
  const [shops, origin] = await Promise.all([
    prisma.shop.findMany({
      where: { isActive: true, specialties: { has: input.partSlug } },
      orderBy: { rating: 'desc' },
    }),
    prisma.pincode.findUnique({ where: { code: input.pincode } }),
  ])

  return shops
    .map((s) => ({
      id: s.id,
      name: s.name,
      phone: s.phone,
      radius: s.serviceRadiusKm,
      distanceKm: origin ? haversineKm(origin.lat, origin.lng, s.lat, s.lng) : null,
    }))
    // with no centroid for that pincode we cannot measure, so we do not exclude
    .filter((s) => s.distanceKm === null || s.distanceKm <= s.radius)
    .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0))
    .map(({ id, name, phone, distanceKm }) => ({ id, name, phone, distanceKm }))
}

/** Hand one queued row to the provider and record what happened. */
export async function deliver(notificationId: string): Promise<boolean> {
  const row = await prisma.notification.findUnique({ where: { id: notificationId } })
  if (!row) return false

  const backend = getNotifyBackend()
  if (!backend || !backend.available()) {
    await prisma.notification.update({
      where: { id: row.id },
      data: {
        status: 'FAILED',
        attempts: { increment: 1 },
        error: backend ? backend.unavailableReason() : 'No notifier is configured.',
        backend: selectedNotifyBackendName(),
      },
    })
    return false
  }

  try {
    const result = await backend.send({
      toPhone: row.toPhone,
      body: row.body,
      channel: row.channel,
    })
    await prisma.notification.update({
      where: { id: row.id },
      data: {
        status: 'SENT',
        sentAt: new Date(),
        attempts: { increment: 1 },
        error: null,
        providerId: result.providerId,
        backend: backend.name,
      },
    })
    return true
  } catch (err) {
    await prisma.notification.update({
      where: { id: row.id },
      data: {
        status: 'FAILED',
        attempts: { increment: 1 },
        error: err instanceof Error ? err.message.slice(0, 400) : 'Send failed',
        backend: backend.name,
      },
    })
    return false
  }
}

/** Send every row still waiting for this request. Safe to call twice. */
async function flushQueued(requestId: string): Promise<void> {
  const queued = await prisma.notification.findMany({
    where: { requestId, status: 'QUEUED' },
    select: { id: true },
  })
  await Promise.allSettled(queued.map((n) => deliver(n.id)))
}

/**
 * Alert every matching shop about a new request. Never throws: a notifier
 * problem must not stop a customer from creating a request.
 */
export async function notifyNewRequest(requestId: string): Promise<void> {
  try {
    const request = await prisma.repairRequest.findUnique({
      where: { id: requestId },
      include: { device: { include: { brand: true } }, partType: true },
    })
    if (!request) return

    const shops = await matchingShops({
      partSlug: request.partType.slug,
      pincode: request.pincode,
    })
    if (shops.length === 0) return

    const backendName = selectedNotifyBackendName()
    const rows = shops.map((shop) => {
      const recipient = recipientFor(shop.phone, backendName)
      return {
        kind: 'NEW_REQUEST' as const,
        channel: DEFAULT_CHANNEL,
        shopId: shop.id,
        requestId: request.id,
        body: newRequestBody({
          publicId: request.publicId,
          deviceLabel: `${request.device.brand.name} ${request.device.name}`,
          partName: request.partType.name,
          pincode: request.pincode,
          distanceKm: shop.distanceKm,
          urgency: request.urgency,
          inWarranty: request.inWarranty,
          description: request.description,
          shopId: shop.id,
        }),
        backend: backendName,
        // one alert per kind + shop + request, so a retry never double-sends
        dedupeKey: `NEW_REQUEST:${request.id}:${shop.id}`,
        ...recipient,
      }
    })

    await prisma.notification.createMany({ data: rows, skipDuplicates: true })
    await flushQueued(request.id)
  } catch (err) {
    console.error('[notify] notifyNewRequest failed', err)
  }
}

/** Tell the winning shop it got the job, and hand over the customer's number. */
export async function notifyQuoteAccepted(quoteId: string): Promise<void> {
  try {
    const quote = await prisma.quote.findUnique({
      where: { id: quoteId },
      include: {
        shop: true,
        request: { include: { device: { include: { brand: true } }, partType: true } },
      },
    })
    if (!quote) return

    const recipient = recipientFor(quote.shop.phone, selectedNotifyBackendName())
    const created = await prisma.notification.createMany({
      data: [
        {
          kind: 'QUOTE_ACCEPTED',
          channel: DEFAULT_CHANNEL,
          shopId: quote.shopId,
          requestId: quote.requestId,
          body: quoteAcceptedBody({
            publicId: quote.request.publicId,
            deviceLabel: `${quote.request.device.brand.name} ${quote.request.device.name}`,
            partName: quote.request.partType.name,
            totalPrice: quote.totalPrice,
            customerName: quote.request.customerName,
            phone: quote.request.phone,
          }),
          backend: selectedNotifyBackendName(),
          dedupeKey: `QUOTE_ACCEPTED:${quote.requestId}:${quote.shopId}`,
          ...recipient,
        },
      ],
      skipDuplicates: true,
    })
    if (created.count > 0) await flushQueued(quote.requestId)
  } catch (err) {
    console.error('[notify] notifyQuoteAccepted failed', err)
  }
}
