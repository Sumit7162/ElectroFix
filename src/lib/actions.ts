'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { isStaff } from '@/lib/staff'
import { notifyNewRequest, notifyQuoteAccepted } from '@/lib/notify/dispatch'

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function publicId(): string {
  let s = ''
  for (let i = 0; i < 6; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  return 'MR-' + s
}

const requestSchema = z.object({
  deviceSlug: z.string().min(1),
  partSlug: z.string().min(1),
  customerName: z.string().min(2, 'Enter your name'),
  phone: z.string().min(10, 'Enter a valid phone number'),
  pincode: z.string().min(6).max(6),
  description: z.string().max(500).optional(),
  urgency: z.enum(['SAME_DAY', 'FEW_DAYS', 'FLEXIBLE']),
  inWarranty: z.boolean(),
})

export async function createRequest(_prev: unknown, formData: FormData) {
  const parsed = requestSchema.safeParse({
    deviceSlug: formData.get('deviceSlug'),
    partSlug: formData.get('partSlug'),
    customerName: formData.get('customerName'),
    phone: formData.get('phone'),
    pincode: formData.get('pincode'),
    description: formData.get('description') || undefined,
    urgency: formData.get('urgency') ?? 'FEW_DAYS',
    inWarranty: formData.get('inWarranty') === 'on',
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Please check the form' }
  }
  const d = parsed.data

  const [device, partType, pin] = await Promise.all([
    prisma.device.findUnique({ where: { slug: d.deviceSlug } }),
    prisma.partType.findUnique({ where: { slug: d.partSlug } }),
    prisma.pincode.findUnique({ where: { code: d.pincode } }),
  ])
  if (!device || !partType) return { error: 'Unknown device or part' }

  const created = await prisma.repairRequest.create({
    data: {
      publicId: publicId(),
      deviceId: device.id,
      partTypeId: partType.id,
      description: d.description,
      customerName: d.customerName,
      phone: d.phone,
      city: pin?.city ?? 'New Delhi',
      pincode: d.pincode,
      inWarranty: d.inWarranty,
      urgency: d.urgency,
    },
  })

  // Phase 3: alert every shop that handles this part nearby. It never throws,
  // so a notifier problem cannot stop a customer from creating a request.
  await notifyNewRequest(created.id)

  redirect(`/request/${created.publicId}`)
}

const quoteSchema = z.object({
  requestId: z.string().min(1),
  shopId: z.string().min(1),
  partPrice: z.coerce.number().int().min(0),
  labourPrice: z.coerce.number().int().min(0),
  partGrade: z.enum(['ORIGINAL', 'OEM', 'COMPATIBLE', 'REFURBISHED', 'USED']),
  warrantyMonths: z.coerce.number().int().min(0).max(36),
  turnaroundHours: z.coerce.number().int().min(1).max(720),
  note: z.string().max(300).optional(),
})

export async function submitQuote(_prev: unknown, formData: FormData) {
  if (!(await isStaff())) return { error: 'Please sign in again to send a quote' }
  const parsed = quoteSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Please check the quote' }
  }
  const q = parsed.data

  await prisma.quote.upsert({
    where: { requestId_shopId: { requestId: q.requestId, shopId: q.shopId } },
    create: {
      requestId: q.requestId,
      shopId: q.shopId,
      partPrice: q.partPrice,
      labourPrice: q.labourPrice,
      totalPrice: q.partPrice + q.labourPrice,
      partGrade: q.partGrade,
      warrantyMonths: q.warrantyMonths,
      turnaroundHours: q.turnaroundHours,
      note: q.note,
    },
    update: {
      partPrice: q.partPrice,
      labourPrice: q.labourPrice,
      totalPrice: q.partPrice + q.labourPrice,
      partGrade: q.partGrade,
      warrantyMonths: q.warrantyMonths,
      turnaroundHours: q.turnaroundHours,
      note: q.note,
    },
  })

  await prisma.repairRequest.update({
    where: { id: q.requestId },
    data: { status: 'QUOTED' },
  })

  revalidatePath('/shop')
  return { ok: true as const }
}

export async function acceptQuote(formData: FormData) {
  const quoteId = String(formData.get('quoteId'))
  const quote = await prisma.quote.findUnique({
    where: { id: quoteId },
    include: { request: true },
  })
  if (!quote) return

  await prisma.$transaction([
    prisma.quote.update({ where: { id: quoteId }, data: { status: 'ACCEPTED' } }),
    prisma.quote.updateMany({
      where: { requestId: quote.requestId, id: { not: quoteId } },
      data: { status: 'REJECTED' },
    }),
    prisma.repairRequest.update({
      where: { id: quote.requestId },
      data: { status: 'ACCEPTED' },
    }),
  ])

  await notifyQuoteAccepted(quoteId)

  revalidatePath(`/request/${quote.request.publicId}`)
  revalidatePath('/outbox')
}
