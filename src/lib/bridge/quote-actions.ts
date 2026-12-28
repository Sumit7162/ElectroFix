'use server'

import { isStaff } from '@/lib/staff'
import { parseQuoteText, type QuoteParseResult } from './parse-quote'

export type QuoteParseState = QuoteParseResult | null

export async function readQuoteText(
  _prev: QuoteParseState,
  formData: FormData,
): Promise<QuoteParseState> {
  if (!(await isStaff())) {
    return { ok: false, reason: 'ERROR', message: 'Please sign in again.' }
  }
  return parseQuoteText({
    requestId: String(formData.get('requestId') ?? ''),
    text: String(formData.get('quoteText') ?? ''),
  })
}
