import Link from 'next/link'
import DeviceImage from '@/components/DeviceImage'
import { devicePhoto } from '@/lib/device-photos'
import { priceInfo } from '@/lib/device-prices'
import { moneyRange } from '@/lib/format'

export type DeviceCardItem = {
  slug: string
  name: string
  brandName: string
  category: string
  releaseYear: number | null
  imageUrl: string | null
  priceMin: number | null
  priceMax: number | null
  priceVerified: boolean
  repairCount?: number
}

/** One product tile, used by the home page rows and the catalogue grid. */
export default function DeviceCard({ item }: { item: DeviceCardItem }) {
  const similar = item.imageUrl ? devicePhoto(item.slug)?.similar : undefined
  return (
    <Link
      href={`/catalog/${item.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface transition hover:shadow-lg"
    >
      <div className={`relative aspect-square w-full ${item.imageUrl ? 'bg-white' : 'bg-surface-2'}`}>
        <DeviceImage
          brand={item.brandName}
          model={item.name}
          category={item.category}
          imageUrl={item.imageUrl}
          className={`absolute inset-0 h-full w-full ${item.imageUrl ? 'p-4' : ''}`}
        />
        {similar && (
          <span className="absolute bottom-2 left-2 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-white">
            Similar model shown
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col border-t border-line p-3">
        <p className="text-[11px] text-muted">{item.brandName}</p>
        <h3 className="line-clamp-2 text-sm font-medium leading-snug group-hover:text-pinksoft">
          {item.name}
          {item.releaseYear ? <span className="text-muted"> ({item.releaseYear})</span> : null}
        </h3>
        <div className="mt-auto pt-2">
          {item.priceMin != null && item.priceMax != null ? (
            <p className="text-base font-bold tracking-tight">
              {moneyRange(item.priceMin, item.priceMax)}
            </p>
          ) : (
            <p className="text-sm text-muted">Not priced yet</p>
          )}
          <p className="text-[11px] text-muted">
            {item.priceMin != null && priceInfo(item.slug, item.priceVerified).label}
            {item.repairCount ? `${item.priceMin != null ? ' · ' : ''}${item.repairCount} repairs` : ''}
          </p>
        </div>
      </div>
    </Link>
  )
}
