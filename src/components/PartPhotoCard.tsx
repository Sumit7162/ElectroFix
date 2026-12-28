import Image from 'next/image'
import type { PartPhoto } from '@/lib/part-photos'

/** One photograph with its caption and the credit its licence requires. */
export default function PartPhotoCard({ photo }: { photo: PartPhoto }) {
  return (
    <figure className="overflow-hidden rounded-xl border border-line bg-surface">
      <a href={photo.src} target="_blank" rel="noreferrer" className="block bg-surface-2">
        <Image
          src={photo.src}
          alt={photo.caption}
          width={photo.width}
          height={photo.height}
          sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
          className="aspect-[4/3] w-full object-contain"
        />
      </a>
      <figcaption className="p-3">
        <p className="text-xs font-medium">{photo.caption}</p>
        <p className="mt-1 break-words text-[10px] leading-relaxed text-muted">
          <a href={photo.source} target="_blank" rel="noreferrer" className="underline">
            {photo.author}
          </a>
          {' · '}
          {photo.licenseUrl ? (
            <a href={photo.licenseUrl} target="_blank" rel="noreferrer" className="underline">
              {photo.license}
            </a>
          ) : (
            photo.license
          )}
          {' · resized'}
        </p>
      </figcaption>
    </figure>
  )
}
