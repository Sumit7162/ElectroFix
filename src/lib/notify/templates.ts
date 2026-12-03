import { money } from '@/lib/format'
import { appUrl } from './client'

/**
 * Message bodies. Kept in one file so the wording can be reviewed in one
 * place - these go to real businesses, and WhatsApp templates have to be
 * submitted to Meta for approval before they can be used in production.
 *
 * Two rules the wording follows:
 *  - never put the customer's phone number in the alert. The shop earns that
 *    by quoting, which is also what makes the lead worth charging for later.
 *  - never state a price as if it were ours. The shop sets its own price.
 */

export type NewRequestVars = {
  publicId: string
  deviceLabel: string
  partName: string
  pincode: string
  distanceKm: number | null
  urgency: string
  inWarranty: boolean
  description: string | null
  shopId: string
}

const URGENCY_LINE: Record<string, string> = {
  SAME_DAY: 'Needs it today',
  FEW_DAYS: 'Within a few days',
  FLEXIBLE: 'No rush',
}

export function newRequestBody(v: NewRequestVars): string {
  const lines = [
    `New repair request ${v.publicId}`,
    '',
    `${v.deviceLabel} - ${v.partName}`,
    `Area ${v.pincode}${v.distanceKm !== null ? ` (about ${v.distanceKm.toFixed(1)} km away)` : ''}`,
    URGENCY_LINE[v.urgency] ?? URGENCY_LINE.FEW_DAYS,
  ]
  if (v.inWarranty) lines.push('Customer says the device is still under warranty.')
  if (v.description) lines.push('', `Customer wrote: "${v.description}"`)
  lines.push(
    '',
    'Send your price here:',
    appUrl(`/shop?shop=${v.shopId}`),
    '',
    'You can reply in plain words - "screen 2500 plus 500 fitting, OEM, 6 month warranty" - and we will fill the form for you.',
  )
  return lines.join('\n')
}

export type QuoteAcceptedVars = {
  publicId: string
  deviceLabel: string
  partName: string
  totalPrice: number
  customerName: string
  phone: string
}

export function quoteAcceptedBody(v: QuoteAcceptedVars): string {
  return [
    `Your quote was accepted - ${v.publicId}`,
    '',
    `${v.deviceLabel} - ${v.partName}`,
    `Agreed price ${money(v.totalPrice)}`,
    '',
    `Customer: ${v.customerName}, ${v.phone}`,
    'Please contact them to arrange the repair.',
  ].join('\n')
}
