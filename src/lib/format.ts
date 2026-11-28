export const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL ?? '₹'

/** 12500 -> "12,500" (Indian digit grouping) */
export function money(n: number): string {
  return CURRENCY + n.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}

export function moneyRange(min: number, max: number): string {
  if (min === max) return money(min)
  return money(min) + ' – ' + money(max)
}

export function km(n: number): string {
  return n < 1 ? Math.round(n * 1000) + ' m' : n.toFixed(1) + ' km'
}

export function gradeLabel(grade: string): string {
  switch (grade) {
    case 'ORIGINAL': return 'Original (brand)'
    case 'OEM': return 'OEM'
    case 'COMPATIBLE': return 'Compatible'
    case 'REFURBISHED': return 'Refurbished'
    case 'USED': return 'Used / pulled'
    default: return grade
  }
}

export function gradeNote(grade: string): string {
  switch (grade) {
    case 'ORIGINAL': return 'Made by the brand. Best quality, highest price.'
    case 'OEM': return 'Same factory as the original, sold without brand box. Good balance.'
    case 'COMPATIBLE': return 'Third-party copy. Cheapest, quality varies a lot by seller.'
    case 'REFURBISHED': return 'Original part repaired and retested. Check the warranty.'
    case 'USED': return 'Pulled from another device. Cheapest, no guarantee of life left.'
    default: return ''
  }
}
