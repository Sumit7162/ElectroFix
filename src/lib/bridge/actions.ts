'use server'

import { createHash } from 'node:crypto'
import { writeFile, access } from 'node:fs/promises'
import path from 'node:path'
import { analyzePhoto, type AnalyzeResult } from './analyze'
import { bridgeEnabled, bridgeStatus } from './client'

const MAX_BYTES = 8 * 1024 * 1024
const TYPES: Record<string, 'image/jpeg' | 'image/png' | 'image/webp'> = {
  'image/jpeg': 'image/jpeg',
  'image/jpg': 'image/jpeg',
  'image/png': 'image/png',
  'image/webp': 'image/webp',
}
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const

export type UploadState = { result: AnalyzeResult; photoUrl?: string } | null

export async function analyzeUpload(_prev: UploadState, formData: FormData): Promise<UploadState> {
  const file = formData.get('photo')
  const userText = String(formData.get('userText') ?? '')

  if (!(file instanceof File) || file.size === 0) {
    return { result: { ok: false, reason: 'ERROR', message: 'Choose a photo first.' } }
  }
  if (file.size > MAX_BYTES) {
    return { result: { ok: false, reason: 'ERROR', message: 'Photo must be under 8 MB.' } }
  }
  const mediaType = TYPES[file.type]
  if (!mediaType) {
    return { result: { ok: false, reason: 'ERROR', message: 'Use a JPG, PNG or WebP photo.' } }
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const imageHash = createHash('sha256').update(buffer).digest('hex')
  const filename = `${imageHash}.${EXT[mediaType]}`
  const diskPath = path.join(process.cwd(), 'public', 'uploads', filename)

  if (!bridgeEnabled()) {
    return { result: { ok: false, reason: 'DISABLED', message: bridgeStatus().message } }
  }

  // Vercel's disk is read-only, and the API backend sends the bytes instead
  const onDisk = !process.env.VERCEL

  const photoUrl = onDisk ? `/uploads/${filename}` : undefined

  // same bytes, same file - no need to write it twice
  if (onDisk) {
    try {
      await access(diskPath)
    } catch {
      await writeFile(diskPath, buffer)
    }
  }

  const result = await analyzePhoto({
    imageBase64: buffer.toString('base64'),
    mediaType,
    userText,
    imageHash,
    imagePath: diskPath,
    photoUrl,
  })
  return { result, photoUrl }
}
