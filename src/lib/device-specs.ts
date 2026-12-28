import data from './device-specs.json'

/// Published specifications, matched to the catalogue by exact model name.
/// A field that the source does not give is left out, never guessed. Each
/// value is a list because one model is often sold in several configurations.
export type DeviceSpecs = {
  processor?: string[]
  ram?: string[]
  maxRam?: string[]
  ramSlots?: string[]
  storage?: string[]
  graphics?: string[]
  display?: string[]
  battery?: string[]
  charger?: string[]
  os?: string[]
  weight?: string[]
  source: string
  sourceUrl: string
}

const LABELS = [
  ['processor', 'Processor'],
  ['ram', 'RAM'],
  ['maxRam', 'Maximum RAM'],
  ['ramSlots', 'RAM slots'],
  ['storage', 'Storage'],
  ['graphics', 'Graphics'],
  ['display', 'Display'],
  ['battery', 'Battery'],
  ['charger', 'Charger'],
  ['os', 'Operating system'],
  ['weight', 'Weight'],
] as const

export function deviceSpecs(slug: string): DeviceSpecs | null {
  return (data as unknown as Record<string, DeviceSpecs>)[slug] ?? null
}

/** The rows that exist for this model, in display order. */
export function specRows(specs: DeviceSpecs, category: string) {
  return LABELS.flatMap(([key, label]) => {
    const values = specs[key]
    if (!values?.length) return []
    // phone shops and customers call built-in storage ROM
    const name = key === 'storage' && category === 'PHONE' ? 'Storage (ROM)' : label
    return [{ key, label: name, values }]
  })
}
