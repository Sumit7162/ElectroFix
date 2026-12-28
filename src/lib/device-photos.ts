import photos from './device-photos.json'
import type { PartPhoto } from './part-photos'

/// Credits for the device photos in public/devices. Device.imageUrl says which
/// photo to show; the licence requires the author and source to be shown too.
/// `similar` is set when the photo is not this exact model, and names the range
/// it comes from. Such a photo must always be labelled on screen.
export type DevicePhoto = Omit<PartPhoto, 'caption'> & { similar?: string }

export function devicePhoto(slug: string): DevicePhoto | null {
  return (photos as Record<string, DevicePhoto>)[slug] ?? null
}
