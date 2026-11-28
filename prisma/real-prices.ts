/**
 * VERIFIED prices, researched from published sources rather than generated.
 * Each entry carries where it came from and when it was checked, and the UI
 * shows that to the customer. Anything not listed here stays an estimate and
 * is labelled as one.
 *
 * Checked: November 2026.
 */

export type VerifiedOfficial = {
  device: string            // device slug
  part: string              // part slug
  price: number             // all-in, rupees, taxes extra
  turnaroundDays: number
  source: string
  sourceUrl: string
}

/** Apple India out-of-warranty service estimates (taxes extra). */
export const VERIFIED_OFFICIAL: VerifiedOfficial[] = [
  { device: 'apple-iphone-12', part: 'display', price: 27900, turnaroundDays: 3,
    source: 'Apple India out-of-warranty estimate', sourceUrl: 'https://apple-parts.trackit.co.in/india/mobile/display-price-list/' },
  { device: 'apple-iphone-13', part: 'display', price: 27900, turnaroundDays: 3,
    source: 'Apple India out-of-warranty estimate', sourceUrl: 'https://apple-parts.trackit.co.in/india/mobile/display-price-list/' },
  { device: 'apple-iphone-14', part: 'display', price: 27900, turnaroundDays: 3,
    source: 'Apple India out-of-warranty estimate', sourceUrl: 'https://apple-parts.trackit.co.in/india/mobile/display-price-list/' },
  { device: 'apple-iphone-15', part: 'display', price: 27900, turnaroundDays: 3,
    source: 'Apple India out-of-warranty estimate', sourceUrl: 'https://apple-parts.trackit.co.in/india/mobile/display-price-list/' },
  { device: 'apple-iphone-12', part: 'battery', price: 9900, turnaroundDays: 2,
    source: 'Apple India battery service price', sourceUrl: 'https://apple-parts.trackit.co.in/india/mobile/battery-price-list/' },
  { device: 'apple-iphone-13', part: 'battery', price: 9900, turnaroundDays: 2,
    source: 'Apple India battery service price', sourceUrl: 'https://apple-parts.trackit.co.in/india/mobile/battery-price-list/' },
  { device: 'apple-iphone-14', part: 'battery', price: 10900, turnaroundDays: 2,
    source: 'Apple India battery service price', sourceUrl: 'https://apple-parts.trackit.co.in/india/mobile/battery-price-list/' },
  { device: 'apple-iphone-15', part: 'battery', price: 10900, turnaroundDays: 2,
    source: 'Apple India battery service price', sourceUrl: 'https://apple-parts.trackit.co.in/india/mobile/battery-price-list/' },
]

export type VerifiedPart = {
  device: string
  part: string
  grade: 'ORIGINAL' | 'OEM' | 'COMPATIBLE' | 'REFURBISHED' | 'USED'
  min: number
  max: number
  source: string
  sourceUrl: string
}

/** Open-market spare part prices from Indian parts retailers. */
export const VERIFIED_PARTS: VerifiedPart[] = [
  { device: 'xiaomi-redmi-note-12-5g', part: 'display', grade: 'OEM', min: 2806, max: 4499,
    source: 'OLED/AMOLED combo folder, Indian parts retailers',
    sourceUrl: 'https://www.lcdkart.com/redmi/redmi-note-12-5g-display-combo.html' },
  { device: 'xiaomi-redmi-note-12-5g', part: 'display', grade: 'COMPATIBLE', min: 883, max: 980,
    source: 'LCD combo folder, Indian parts retailers',
    sourceUrl: 'https://www.maxbhi.com/lcd-with-touch-screen-for-xiaomi-redmi-note-12-5g-black-display-glass-combo-folder.html' },
]
