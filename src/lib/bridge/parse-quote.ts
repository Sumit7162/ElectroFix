import { prisma } from '@/lib/prisma'
import { bridgeEnabled } from './client'
import { getBackend } from './backends'
import { QUOTE_JSON_SHAPE, quoteParseSchema } from './schemas'

/**
 * Phase 3: a shop types its price the way it would say it on the phone, and
 * the bridge fills the quote form.
 *
 * Two deliberate limits:
 *  - this NEVER submits a quote. It returns values; the shop reviews every
 *    field and presses send itself. A misread price must cost nothing.
 *  - the market reference goes into the prompt only so a decimal slip can be
 *    flagged. The model is told, in as many words, not to correct the shop's
 *    price towards it.
 */

export type ParsedQuoteFields = {
  partPrice: number
  labourPrice: number
  partGrade: 'ORIGINAL' | 'OEM' | 'COMPATIBLE' | 'REFURBISHED' | 'USED'
  warrantyMonths: number | null
  turnaroundHours: number | null
  note: string
}

export type QuoteParseResult =
  | { ok: false; reason: 'DISABLED' | 'EMPTY' | 'ERROR'; message: string }
  | {
      ok: true
      fields: ParsedQuoteFields
      confidence: number
      /** fields the shop did not actually give - the form keeps its default */
      unclear: string[]
    }

export async function parseQuoteText(input: {
  requestId: string
  text: string
}): Promise<QuoteParseResult> {
  const text = input.text.trim()
  if (!text) {
    return { ok: false, reason: 'EMPTY', message: 'Type your price first.' }
  }
  if (!bridgeEnabled()) {
    return {
      ok: false,
      reason: 'DISABLED',
      message: 'Quote reading is off. Fill the fields in by hand.',
    }
  }
  const backend = getBackend()!

  const request = await prisma.repairRequest.findUnique({
    where: { id: input.requestId },
    include: { device: { include: { brand: true } }, partType: true },
  })
  if (!request) {
    return { ok: false, reason: 'ERROR', message: 'That request no longer exists.' }
  }

  const [ref, labour] = await Promise.all([
    prisma.partPriceRef.findFirst({
      where: { deviceId: request.deviceId, partTypeId: request.partTypeId, grade: 'OEM' },
    }),
    prisma.labourRate.findFirst({
      where: { partTypeId: request.partTypeId, category: request.device.category },
    }),
  ])

  const system = [
    'You turn a repair shop\'s own words into the fields of a quote form for a',
    'repair comparison service in India. Prices are in rupees.',
    '',
    'Rules you must follow:',
    '- You never change the shop\'s price. If the shop says 2500, the answer is 2500,',
    '  even when that looks high or low against the reference below.',
    '- A field the shop did not mention must be null, never a guess and never 0.',
    '  The form keeps its own default for anything you return as null.',
    '- "1 year" is 12 months. "same day" is 8 hours, "tomorrow" is 24, "2 days" is 48.',
    '- Indian shorthand: "2.5k" and "2500" are the same number. "25 hundred" is 2500.',
    '- List any field you had to guess at in "unclear".',
    '',
    'What is being quoted for:',
    `- Device: ${request.device.brand.name} ${request.device.name}`,
    `- Part: ${request.partType.name}`,
    ref
      ? `- Market reference for an OEM part: ${ref.minPrice} to ${ref.maxPrice}. For spotting a`
      : '- No market reference is available for this part.',
    ref ? '  missing or extra digit only. Do NOT move the shop\'s price towards it.' : '',
    labour ? `- Typical fitting charge: ${labour.minPrice} to ${labour.maxPrice}.` : '',
  ]
    .filter(Boolean)
    .join('\n')

  try {
    const response = await backend.run({
      system,
      userText: text,
      instruction: 'Fill in the quote fields from the shop\'s words above.',
      schema: quoteParseSchema,
      jsonShape: QUOTE_JSON_SHAPE,
    })

    const validated = quoteParseSchema.safeParse(response.json)
    if (!validated.success) {
      console.error('[bridge] quote reply did not match the schema', validated.error.issues)
      return {
        ok: false,
        reason: 'ERROR',
        message: 'That did not come back cleanly. Fill the fields in by hand.',
      }
    }
    const p = validated.data
    const unclear = [...p.unclear]

    // Reconcile the three money fields. A shop that gives only an all-in price
    // has not split it, so we put the whole figure in the part and say so -
    // rather than inventing a labour charge it never quoted.
    let partPrice = p.partPrice
    let labourPrice = p.labourPrice

    if (partPrice === null && labourPrice === null && p.totalPrice !== null) {
      partPrice = p.totalPrice
      labourPrice = 0
      if (!unclear.includes('labourPrice')) unclear.push('labourPrice')
    } else if (partPrice === null && labourPrice !== null && p.totalPrice !== null) {
      partPrice = Math.max(0, p.totalPrice - labourPrice)
    } else if (labourPrice === null && partPrice !== null && p.totalPrice !== null) {
      labourPrice = Math.max(0, p.totalPrice - partPrice)
    }

    if (partPrice === null) {
      return {
        ok: false,
        reason: 'ERROR',
        message: 'No price found in that. Include the amount, for example "2500 plus 500 fitting".',
      }
    }
    if (labourPrice === null) {
      labourPrice = 0
      if (!unclear.includes('labourPrice')) unclear.push('labourPrice')
    }

    if (p.partGrade === 'UNKNOWN' && !unclear.includes('partGrade')) unclear.push('partGrade')
    if (p.warrantyMonths === null && !unclear.includes('warrantyMonths')) {
      unclear.push('warrantyMonths')
    }
    if (p.turnaroundHours === null && !unclear.includes('turnaroundHours')) {
      unclear.push('turnaroundHours')
    }

    return {
      ok: true,
      fields: {
        partPrice: Math.round(partPrice),
        labourPrice: Math.round(labourPrice),
        partGrade: p.partGrade === 'UNKNOWN' ? 'OEM' : p.partGrade,
        warrantyMonths: p.warrantyMonths === null ? null : Math.round(p.warrantyMonths),
        turnaroundHours: p.turnaroundHours === null ? null : Math.round(p.turnaroundHours),
        note: p.note.slice(0, 300),
      },
      confidence: p.confidence,
      unclear,
    }
  } catch (err) {
    console.error('[bridge] parseQuoteText failed', err)
    return {
      ok: false,
      reason: 'ERROR',
      message: 'Quote reading is temporarily unavailable. Fill the fields in by hand.',
    }
  }
}
