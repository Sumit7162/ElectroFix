import data from './device-prices.json'

/// Where each device price came from. Prices were collected once, so they carry
/// a date and will drift from what a shop charges today.
///   flipkart  a Flipkart listing
///   online    lowest to highest online price in India, model still recent
///   last      the last price listed when new; the model is old or its age unknown
///   estimate  worked out from the known prices of similar models
export type PriceKind = 'flipkart' | 'online' | 'last' | 'estimate' | 'none'
type Entry = { min?: number; max?: number; kind: PriceKind; asOf?: string }

const SMARTPRIX = 'https://github.com/mynkpdr/smartprix-scraper'
const FLIPKART: Record<string, string> = {
  'August 2026': 'https://github.com/loneamaan/Flipkart-Web-Scraping-Data-Analysis',
  'October 2026': 'https://github.com/Rchaitanya03/Flipkart--Smartphone_Price_Specification_Analysis',
}

export function priceInfo(slug: string, verified: boolean) {
  const e = (data as Record<string, Entry>)[slug]
  if (verified && e?.kind === 'flipkart') {
    return {
      label: 'Flipkart price',
      note: `Price on Flipkart in ${e.asOf}. It may be different today.`,
      sourceUrl: FLIPKART[e.asOf ?? ''],
    }
  }
  if (verified && e?.kind === 'online') {
    return {
      label: 'Online price',
      note: `Online price in India on ${e.asOf}, from Smartprix. It may be different today.`,
      sourceUrl: SMARTPRIX,
    }
  }
  if (verified && e?.kind === 'last') {
    return {
      label: 'Last price when new',
      note: `Last price listed for a new one (Smartprix, ${e.asOf}). A used one is worth less.`,
      sourceUrl: SMARTPRIX,
    }
  }
  if (verified) return { label: 'Verified price', note: null, sourceUrl: null }
  return {
    label: 'Estimated price',
    note: 'An estimate, not a price from a shop. Check before you buy or sell.',
    sourceUrl: null,
  }
}
