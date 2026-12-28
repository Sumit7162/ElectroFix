import photos from './part-photos.json'

/// Openly licensed photographs from Wikimedia Commons. Every one carries its
/// author, licence and source page, and the licence requires we show them.
export type PartPhoto = {
  src: string
  width: number
  height: number
  caption: string
  author: string
  license: string
  licenseUrl: string | null
  source: string
}

export function photosFor(slug: string): PartPhoto[] {
  return (photos as Record<string, PartPhoto[]>)[slug] ?? []
}
