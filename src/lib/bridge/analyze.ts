import { prisma } from '@/lib/prisma'
import { CONFIDENCE_THRESHOLD, bridgeEnabled } from './client'
import { getBackend } from './backends'
import { JSON_SHAPE, photoAnalysisSchema } from './schemas'

export type MatchedDevice = { slug: string; label: string; category: string }

export type AnalyzeResult =
  | { ok: false; reason: 'DISABLED' | 'NOT_A_DEVICE' | 'ERROR'; message: string }
  | {
      ok: true
      devices: MatchedDevice[]
      partSlug: string | null
      alternatives: string[]
      deviceConfidence: number
      partConfidence: number
      needsConfirmation: boolean
      evidence: string
      reasoning: string
      detectionId: string
    }

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

/** Map a free-text model name from Claude onto a real row in our catalogue. */
function matchDevices(
  candidates: string[],
  brand: string,
  catalogue: { slug: string; name: string; brand: string; category: string }[],
): MatchedDevice[] {
  const out: MatchedDevice[] = []
  const seen = new Set<string>()

  for (const candidate of candidates) {
    const c = norm(candidate)
    if (!c) continue
    const scored = catalogue
      .map((d) => {
        const full = norm(d.brand + d.name)
        const justName = norm(d.name)
        let score = 0
        if (full === c || justName === c) score = 3
        else if (full.includes(c) || c.includes(justName)) score = 2
        else if (norm(d.brand) === norm(brand) && justName.slice(0, 6) === c.slice(0, 6)) score = 1
        return { d, score }
      })
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)

    for (const { d } of scored) {
      if (seen.has(d.slug)) continue
      seen.add(d.slug)
      out.push({ slug: d.slug, label: `${d.brand} ${d.name}`, category: d.category })
      break
    }
  }

  // nothing matched by name - fall back to every model of that brand
  if (out.length === 0 && brand) {
    for (const d of catalogue.filter((d) => norm(d.brand) === norm(brand))) {
      if (seen.has(d.slug)) continue
      seen.add(d.slug)
      out.push({ slug: d.slug, label: `${d.brand} ${d.name}`, category: d.category })
    }
  }
  return out.slice(0, 5)
}

export async function analyzePhoto(input: {
  imageBase64: string
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp'
  userText?: string
  imageHash: string
  imagePath: string
  photoUrl?: string
}): Promise<AnalyzeResult> {
  if (!bridgeEnabled()) {
    return {
      ok: false,
      reason: 'DISABLED',
      message: 'Photo detection is off because no ANTHROPIC_API_KEY is set.',
    }
  }
  const backend = getBackend()!

  const [devices, parts] = await Promise.all([
    prisma.device.findMany({ include: { brand: true }, orderBy: { name: 'asc' } }),
    prisma.partType.findMany({ orderBy: { sortOrder: 'asc' } }),
  ])
  const catalogue = devices.map((d) => ({
    slug: d.slug, name: d.name, brand: d.brand.name, category: d.category as string,
  }))

  // Same photo already analysed? Reuse it instead of paying for a second call.
  const previous = await prisma.aiDetection.findFirst({
    where: { imageHash: input.imageHash, status: { not: 'FAILED' } },
    orderBy: { createdAt: 'desc' },
  })
  if (previous?.rawJson) {
    const cachedParse = photoAnalysisSchema.safeParse(previous.rawJson)
    if (cachedParse.success) {
      const cached = cachedParse.data
      const matchedCached = matchDevices(cached.device.candidates, cached.device.brand, catalogue)
      const validCached = parts.find((p) => p.slug === cached.damage.partSlug)?.slug ?? null
      return {
        ok: true,
        devices: matchedCached,
        partSlug: validCached,
        alternatives: cached.damage.alternatives.filter((a) => parts.some((p) => p.slug === a)),
        deviceConfidence: cached.device.confidence,
        partConfidence: cached.damage.confidence,
        needsConfirmation:
          !validCached ||
          matchedCached.length !== 1 ||
          cached.device.confidence < CONFIDENCE_THRESHOLD ||
          cached.damage.confidence < CONFIDENCE_THRESHOLD,
        evidence: cached.damage.evidence,
        reasoning: cached.device.reasoning,
        detectionId: previous.id,
      }
    }
  }

  // Stable prefix -> cacheable. The photo and the customer's words go after it.
  const system = [
    'You identify broken consumer electronics for a repair comparison service in India.',
    '',
    'Rules you must follow:',
    '- You never state or guess a price. Prices come from the service database.',
    '- You never recommend where to repair. That decision is made elsewhere.',
    '- A damaged phone rarely shows its model number. If the photo does not prove the',
    '  exact model, give several candidates and a LOW confidence instead of guessing one.',
    '- partSlug must be copied exactly from the list below, or left as an empty string.',
    '',
    'Part types you may choose from (slug - meaning):',
    ...parts.map((p) => `- ${p.slug} (${p.category}) - ${p.name}: ${p.description}`),
    '',
    'Device models currently in the catalogue:',
    ...catalogue.map((d) => `- ${d.brand} ${d.name}`),
  ].join('\n')

  try {
    const response = await backend.run({
      system,
      userText: input.userText ?? '',
      instruction: 'Identify the device and what is damaged.',
      schema: photoAnalysisSchema,
      jsonShape: JSON_SHAPE,
      image: {
        path: input.imagePath,
        base64: input.imageBase64,
        mediaType: input.mediaType,
      },
    })

    const validated = photoAnalysisSchema.safeParse(response.json)
    if (!validated.success) {
      console.error('[bridge] reply did not match the schema', validated.error.issues)
      return {
        ok: false,
        reason: 'ERROR',
        message: 'The detection result was malformed. Pick your device manually below.',
      }
    }
    const parsed = validated.data

    const matched = matchDevices(parsed.device.candidates, parsed.device.brand, catalogue)
    const validPart = parts.find((p) => p.slug === parsed.damage.partSlug)?.slug ?? null
    const alternatives = parsed.damage.alternatives.filter((a) =>
      parts.some((p) => p.slug === a),
    )

    const needsConfirmation =
      !validPart ||
      matched.length !== 1 ||
      parsed.device.confidence < CONFIDENCE_THRESHOLD ||
      parsed.damage.confidence < CONFIDENCE_THRESHOLD

    const detection = await prisma.aiDetection.create({
      data: {
        imageHash: input.imageHash,
        photoUrl: input.photoUrl,
        userText: input.userText,
        deviceSlug: matched[0]?.slug,
        deviceLabel: matched[0]?.label,
        partSlug: validPart,
        deviceConfidence: parsed.device.confidence,
        partConfidence: parsed.damage.confidence,
        status: parsed.isElectronicDevice
          ? needsConfirmation ? 'LOW_CONFIDENCE' : 'AUTO'
          : 'FAILED',
        model: response.model,
        inputTokens: response.inputTokens,
        outputTokens: response.outputTokens,
        rawJson: parsed as object,
      },
    })

    if (!parsed.isElectronicDevice) {
      return {
        ok: false,
        reason: 'NOT_A_DEVICE',
        message: 'That photo does not look like a phone or laptop. Try another picture.',
      }
    }

    return {
      ok: true,
      devices: matched,
      partSlug: validPart,
      alternatives,
      deviceConfidence: parsed.device.confidence,
      partConfidence: parsed.damage.confidence,
      needsConfirmation,
      evidence: parsed.damage.evidence,
      reasoning: parsed.device.reasoning,
      detectionId: detection.id,
    }
  } catch (err) {
    console.error('[bridge] analyzePhoto failed', err)
    return {
      ok: false,
      reason: 'ERROR',
      message: 'Detection is temporarily unavailable. Pick your device manually below.',
    }
  }
}
