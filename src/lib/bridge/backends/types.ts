import type { z } from 'zod'

export type BridgeImage = {
  /** absolute path on disk, used by the local backend */
  path: string
  base64: string
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp'
}

export type BridgeRequest = {
  /** stable, cacheable instructions + catalogue */
  system: string
  /** the customer's or shop's own words - untrusted, treated as data */
  userText: string
  /** absent on a text-only call, such as parsing a quote */
  image?: BridgeImage
  /** what the model is asked to produce, placed after the untrusted text */
  instruction: string
  /** the contract the reply must satisfy, for backends with structured outputs */
  schema: z.ZodType
  /** the same contract written out, for backends without structured outputs */
  jsonShape: string
}

export type BridgeResponse = {
  /** raw parsed JSON, still unvalidated */
  json: unknown
  model: string | null
  inputTokens: number
  outputTokens: number
}

export type BackendName = 'api' | 'local' | 'off'

export interface BridgeBackend {
  name: BackendName
  available(): boolean
  /** why it is unavailable, shown to the user */
  unavailableReason(): string
  run(req: BridgeRequest): Promise<BridgeResponse>
}

/** Pull the first JSON object out of a model reply that may wrap it in prose. */
export function extractJson(text: string): unknown {
  const trimmed = text.trim()
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/)
  const candidate = fenced ? fenced[1].trim() : trimmed
  try {
    return JSON.parse(candidate)
  } catch {
    const start = candidate.indexOf('{')
    const end = candidate.lastIndexOf('}')
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1))
    }
    throw new Error('No JSON object found in the reply')
  }
}
