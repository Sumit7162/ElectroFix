'use server'

import { parseQuoteText, type QuoteParseResult } from './parse-quote'

export type QuoteParseState = QuoteParseResult | null

export async function readQuoteText(
  _prev: QuoteParseState,
  formData: FormData,
): Promise<QuoteParseState> {
  return parseQuoteText({
    requestId: String(formData.get('requestId') ?? ''),
    text: String(formData.get('quoteText') ?? ''),
  })
}
