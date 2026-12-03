import { z } from 'zod'

/**
 * The contract between the prompt and the database. Claude fills this in;
 * Zod rejects anything that does not match before it reaches Prisma.
 *
 * Note what is NOT here: no prices, and no recommendation. Those come from
 * the decision layer only - the bridge never invents money or verdicts.
 */
export const photoAnalysisSchema = z.object({
  device: z.object({
    brand: z
      .string()
      .describe('Brand name visible or inferable, e.g. Xiaomi. Empty string if unsure.'),
    candidates: z
      .array(z.string())
      .describe(
        'Up to 4 likely model names, most likely first, e.g. "Redmi Note 12 5G". Empty if the photo gives no usable signal.',
      ),
    confidence: z
      .number()
      .describe('0 to 1. Be strict: a cracked phone rarely shows its model number.'),
    reasoning: z.string().describe('One short sentence on what in the photo led to this.'),
  }),
  damage: z.object({
    partSlug: z
      .string()
      .describe('Exactly one slug from the supplied list, or empty string if none fits.'),
    alternatives: z.array(z.string()).describe('Up to 2 other plausible slugs from the list.'),
    confidence: z.number().describe('0 to 1.'),
    evidence: z
      .string()
      .describe('What is visibly wrong, in plain words a customer would understand.'),
  }),
  deviceCategory: z.enum(['PHONE', 'LAPTOP', 'UNKNOWN']),
  isElectronicDevice: z
    .boolean()
    .describe('False if the photo is not a phone, laptop or similar gadget.'),
})

export type PhotoAnalysis = z.infer<typeof photoAnalysisSchema>

/**
 * The same contract written out for backends that have no structured-output
 * support (the local Claude Code CLI). Kept next to the Zod schema so the two
 * cannot drift apart.
 */
export const JSON_SHAPE = `{
  "device": {
    "brand": "brand name, or empty string if unsure",
    "candidates": ["up to 4 likely model names, most likely first"],
    "confidence": 0.0,
    "reasoning": "one short sentence on what in the photo led to this"
  },
  "damage": {
    "partSlug": "exactly one slug from the list above, or empty string",
    "alternatives": ["up to 2 other plausible slugs from the list"],
    "confidence": 0.0,
    "evidence": "what is visibly wrong, in plain words a customer understands"
  },
  "deviceCategory": "PHONE" | "LAPTOP" | "UNKNOWN",
  "isElectronicDevice": true
}`

// --------------------------------------------------- free-text quote (Phase 3)

/**
 * A shop types its price the way it would say it on the phone - "screen 2500
 * plus 500 fitting, OEM, 6 month warranty, ready tomorrow" - and this is what
 * comes back. The shop still sees every field and presses send: the bridge
 * fills the form, it never submits one.
 *
 * Nulls matter here. A field the shop did not mention must come back null so
 * the form keeps its own default, rather than the model inventing a number.
 */
export const quoteParseSchema = z.object({
  partPrice: z
    .number()
    .nullable()
    .describe('Price of the part alone, in rupees. Null if the shop only gave one total.'),
  labourPrice: z
    .number()
    .nullable()
    .describe('Fitting or labour charge, in rupees. Null if not mentioned separately.'),
  totalPrice: z
    .number()
    .nullable()
    .describe('All-in price if the shop gave one, in rupees. Null otherwise.'),
  partGrade: z
    .enum(['ORIGINAL', 'OEM', 'COMPATIBLE', 'REFURBISHED', 'USED', 'UNKNOWN'])
    .describe('Part quality. UNKNOWN if the shop did not say.'),
  warrantyMonths: z
    .number()
    .nullable()
    .describe('Warranty in months. Convert "1 year" to 12. Null if not mentioned.'),
  turnaroundHours: z
    .number()
    .nullable()
    .describe(
      'Hours until ready. "same day" is 8, "tomorrow" is 24, "2 days" is 48. Null if not mentioned.',
    ),
  note: z
    .string()
    .describe('Anything else the shop promised, in its own words. Empty string if nothing.'),
  confidence: z.number().describe('0 to 1. How certain the reading of the prices is.'),
  unclear: z
    .array(z.string())
    .describe('Field names you had to guess at or could not find. Empty if all were clear.'),
})

export type QuoteParse = z.infer<typeof quoteParseSchema>

export const QUOTE_JSON_SHAPE = `{
  "partPrice": 2500,
  "labourPrice": 500,
  "totalPrice": null,
  "partGrade": "ORIGINAL" | "OEM" | "COMPATIBLE" | "REFURBISHED" | "USED" | "UNKNOWN",
  "warrantyMonths": 6,
  "turnaroundHours": 24,
  "note": "anything else promised, or empty string",
  "confidence": 0.0,
  "unclear": ["field names you guessed at"]
}

Use null, not 0, for any number the shop did not actually give.`
