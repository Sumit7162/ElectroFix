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
