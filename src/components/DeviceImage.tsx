/**
 * Product image for a device.
 *
 * When a real licensed photo exists it is used. Until then the catalogue draws
 * the device rather than showing a stock photo of some other handset: a phone
 * or laptop outline tinted from the brand name, with the model written on it.
 * That is honest — nobody can mistake it for a photograph of their own device —
 * and it still gives the grid a product tile to hang on.
 */

const TINTS = [
  ['#fde7f1', '#db2777'],
  ['#fef3c7', '#a16207'],
  ['#e0f2fe', '#0e7490'],
  ['#ede9fe', '#7c3aed'],
  ['#dcfce7', '#15803d'],
  ['#ffe4e6', '#be123c'],
] as const

function tintFor(seed: string) {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return TINTS[h % TINTS.length]
}

export default function DeviceImage({
  brand, model, category, imageUrl, className = 'h-full w-full',
}: {
  brand: string
  model: string
  category: string
  imageUrl?: string | null
  className?: string
}) {
  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={`${brand} ${model}`}
        className={`${className} object-contain`}
        loading="lazy"
      />
    )
  }

  const [bg, ink] = tintFor(brand)
  const isLaptop = category === 'LAPTOP'
  // keep the written model short enough to stay legible on the tile
  const short = model.length > 18 ? model.slice(0, 17).trimEnd() + '…' : model

  return (
    <svg
      viewBox="0 0 160 120"
      className={className}
      role="img"
      aria-label={`${brand} ${model}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <rect width="160" height="120" rx="10" fill={bg} />

      {isLaptop ? (
        <g stroke={ink} strokeWidth="2.6" fill="none" strokeLinejoin="round">
          <rect x="42" y="30" width="76" height="48" rx="3.5" />
          <rect x="47" y="35" width="66" height="38" rx="2" fill="white" opacity=".65" stroke="none" />
          <path d="M30 84h100l6 8H24z" fill="white" fillOpacity=".5" />
          <path d="M70 88h20" strokeWidth="2" />
        </g>
      ) : (
        <g stroke={ink} strokeWidth="2.6" fill="none" strokeLinejoin="round">
          <rect x="59" y="18" width="42" height="76" rx="7" />
          <rect x="64" y="25" width="32" height="60" rx="3" fill="white" opacity=".65" stroke="none" />
          <path d="M74 21.5h12" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="80" cy="89" r="2.6" strokeWidth="2" />
        </g>
      )}

      <text
        x="80" y="110" textAnchor="middle"
        fontSize="10" fontWeight="600" fill={ink} opacity=".85"
        fontFamily="system-ui, sans-serif"
      >
        {short}
      </text>
    </svg>
  )
}
