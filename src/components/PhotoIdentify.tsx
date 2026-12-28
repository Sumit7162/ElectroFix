'use client'

import { useActionState, useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { analyzeUpload, type UploadState } from '@/lib/bridge/actions'
import { shrinkPhoto } from '@/lib/shrink-photo'
import Combobox, { type ComboOption } from './Combobox'
import { searchAllDevices, type DeviceRow } from '@/lib/catalogue'
import PartIcon from './PartIcon'
import DeviceDiagram from './DeviceDiagram'

type Part = {
  slug: string; name: string; category: string; description: string
  illustration: string; hotspot: string | null
}
type Pin = { code: string; area: string; city: string }

export default function PhotoIdentify({
  parts, pincodes, status,
}: {
  parts: Part[]; pincodes: Pin[]
  status: { on: boolean; backend: string; message: string }
}) {
  const router = useRouter()
  const [state, action, pending] = useActionState<UploadState, FormData>(analyzeUpload, null)
  const [preview, setPreview] = useState<string | null>(null)
  const [shrinking, setShrinking] = useState(false)

  const [deviceSlug, setDeviceSlug] = useState('')
  const [partSlug, setPartSlug] = useState('')
  const [pin, setPin] = useState(pincodes[0]?.code ?? '110001')
  const [urgency, setUrgency] = useState('FEW_DAYS')
  const [warranty, setWarranty] = useState(false)
  const [manual, setManual] = useState(false)
  const [deviceLabel, setDeviceLabel] = useState('')

  const res = state?.result
  const detected = res?.ok ? res : null

  // seed the confirm controls from whatever the bridge proposed
  useEffect(() => {
    if (!detected) return
    if (detected.devices.length) {
      setDeviceSlug(detected.devices[0].slug)
      setDeviceLabel(detected.devices[0].label)
      setCategory(detected.devices[0].category)
    }
    if (detected.partSlug) {
      setPartSlug(detected.partSlug)
      const p = parts.find((x) => x.slug === detected.partSlug)
      if (p) setCategory(p.category)
    }
    setManual(detected.devices.length === 0)
  }, [detected, parts])

  const [category, setCategory] = useState('PHONE')
  const partList = useMemo(() => {
    const inCategory = parts.filter((p) => p.category === category)
    if (!detected) return inCategory
    const order = [detected.partSlug, ...detected.alternatives].filter(Boolean) as string[]
    return [...inCategory].sort(
      (a, b) =>
        (order.indexOf(a.slug) === -1 ? 99 : order.indexOf(a.slug)) -
        (order.indexOf(b.slug) === -1 ? 99 : order.indexOf(b.slug)),
    )
  }, [parts, category, detected])

  const pinOptions = useMemo<ComboOption[]>(
    () => pincodes.map((p) => ({
      value: p.code, label: `${p.area}, ${p.city}`,
      keywords: `${p.code} ${p.area} ${p.city}`, hint: p.code,
    })),
    [pincodes],
  )
  const chosenPart = partList.find((p) => p.slug === partSlug) ?? null

  const [found, setFound] = useState<DeviceRow[]>([])
  const [searching, setSearching] = useState(false)

  const runSearch = useCallback((q: string) => {
    if (!q.trim()) return setFound([])
    setSearching(true)
    searchAllDevices(q).then(setFound).finally(() => setSearching(false))
  }, [])

  // suggestions from the photo first; typing searches the whole catalogue
  const deviceOptions = useMemo<ComboOption[]>(() => {
    if (!manual && detected && detected.devices.length > 0 && found.length === 0) {
      return detected.devices.map((d) => ({ value: d.slug, label: d.label }))
    }
    return found.map((d) => ({
      value: d.slug, label: `${d.brand} ${d.name}`,
      hint: d.year ? String(d.year) : undefined,
    }))
  }, [manual, detected, found])
  const partOptions = useMemo<ComboOption[]>(
    () => partList.map((p) => ({
      value: p.slug, label: p.name, keywords: `${p.name} ${p.description}`,
    })),
    [partList],
  )

  function go() {
    if (!deviceSlug || !partSlug) return
    const q = new URLSearchParams({ pin, urgency })
    if (warranty) q.set('warranty', '1')
    router.push(`/compare/${deviceSlug}/${partSlug}?${q.toString()}`)
  }

  const pct = (n: number) => Math.round(n * 100)

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
      {/* ------------------------------------------------ step 1: upload */}
      <form action={action} className="card p-5">
        <div className="flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-lg bg-pink text-[11px] font-bold text-white">1</span>
          <h2 className="text-sm font-semibold">Upload a photo of the damage</h2>
        </div>

        <label className="mt-4 block cursor-pointer rounded-xl border-2 border-dashed border-line p-5 text-center transition hover:border-pinksoft">
          <input
            type="file"
            name="photo"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            className="hidden"
            onChange={async (e) => {
              const input = e.currentTarget
              const f = input.files?.[0]
              setPreview(f ? URL.createObjectURL(f) : null)
              if (!f) return
              setShrinking(true)
              const small = await shrinkPhoto(f)
              // skip if another photo was chosen meanwhile
              if (small !== f && input.files?.[0] === f) {
                const dt = new DataTransfer()
                dt.items.add(small)
                input.files = dt.files
              }
              setShrinking(false)
            }}
            required
          />
          {preview ? (
            <img src={preview} alt="" className="mx-auto max-h-56 rounded-lg object-contain" />
          ) : (
            <>
              <p className="text-sm font-medium">Tap to take or choose a photo</p>
              <p className="mt-1 text-xs text-muted">JPG, PNG or WebP · up to 8 MB</p>
            </>
          )}
        </label>

        <label className="mt-4 block">
          <span className="mb-1.5 block text-xs font-medium text-muted">
            Describe the problem in your own words (optional)
          </span>
          <textarea
            name="userText"
            rows={3}
            className="field resize-none"
            placeholder="Dropped it yesterday, screen has lines and touch is not working at the bottom"
          />
        </label>

        <button
          disabled={pending || shrinking}
          className="mt-4 w-full rounded-xl btn px-5 py-3 text-sm disabled:opacity-50"
        >
          {pending ? 'Looking at the photo…' : 'Identify my device and the damage'}
        </button>

        <p
          className={`mt-3 rounded-lg px-3 py-2 text-[11px] leading-relaxed ${
            status.on
              ? 'bg-yellow/10 text-yellowsoft'
              : 'bg-yellow/10 text-yellowsoft'
          }`}
        >
          <span className="font-semibold">
            Bridge: {status.backend}
            {status.on ? ' · on' : ' · off'}
          </span>{' '}
          {status.message}
          {status.on && status.backend === 'local' && ' First read takes a few seconds.'}
        </p>
      </form>

      {/* ----------------------------------------------- step 2: confirm */}
      <div className="card p-5">
        <div className="flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-lg bg-pink text-[11px] font-bold text-white">2</span>
          <h2 className="text-sm font-semibold">Confirm before we compare prices</h2>
        </div>

        {res && !res.ok && (
          <p className="mt-4 rounded-lg bg-yellow/10 px-3 py-2 text-xs leading-relaxed text-yellowsoft">
            {res.message}
          </p>
        )}

        {detected && (
          <div className="mt-4 rounded-xl border border-line bg-surface-2 p-3.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="rounded-full bg-pink/15 px-2 py-0.5 font-semibold text-pink">
                Device {pct(detected.deviceConfidence)}% sure
              </span>
              <span className="rounded-full bg-pink/15 px-2 py-0.5 font-semibold text-pink">
                Damage {pct(detected.partConfidence)}% sure
              </span>
              {detected.needsConfirmation && (
                <span className="rounded-full bg-yellow/15 px-2 py-0.5 font-semibold text-yellowsoft">
                  Please check this
                </span>
              )}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">{detected.evidence}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">{detected.reasoning}</p>
          </div>
        )}

        <div className="mt-4">
          <span className="mb-1.5 flex items-center justify-between text-xs font-medium text-muted">
            <span>Your device</span>
            {detected && detected.devices.length > 0 && (
              <button
                type="button"
                onClick={() => setManual((m) => !m)}
                className="text-[11px] underline hover:text-foreground"
              >
                {manual ? 'show suggestions only' : 'not in the list?'}
              </button>
            )}
          </span>
          <Combobox
            options={deviceOptions}
            value={deviceSlug}
            onChange={(v) => {
              setDeviceSlug(v)
              setDeviceLabel(deviceOptions.find((o) => o.value === v)?.label ?? '')
            }}
            selectedLabel={deviceLabel}
            onQuery={runSearch}
            loading={searching}
            placeholder="Type your model — any brand…"
            emptyText="Start typing your model name"
          />
        </div>

        <div className="mt-4">
          <span className="mb-1.5 block text-xs font-medium text-muted">What is damaged</span>
          <Combobox
            options={partOptions}
            value={partSlug}
            onChange={setPartSlug}
            placeholder="Type the problem…"
          />
          {chosenPart && (
            <div className="mt-3 flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-3">
              <PartIcon kind={chosenPart.illustration} className="h-10 w-10 shrink-0 text-pink" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{chosenPart.name}</p>
                <p className="text-[11px] leading-snug text-muted">{chosenPart.description}</p>
              </div>
              <DeviceDiagram
                category={category}
                hotspot={chosenPart.hotspot}
                className="h-16 w-24 shrink-0 text-muted"
              />
            </div>
          )}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Combobox
            label="Your area or pincode"
            options={pinOptions}
            value={pin}
            onChange={setPin}
            placeholder="Area or pincode…"
          />
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">How soon?</span>
            <select className="field" value={urgency} onChange={(e) => setUrgency(e.target.value)}>
              <option value="SAME_DAY">Same day</option>
              <option value="FEW_DAYS">Within a few days</option>
              <option value="FLEXIBLE">No hurry</option>
            </select>
          </label>
        </div>

        <label className="mt-4 flex items-center gap-2.5 text-sm">
          <input type="checkbox" checked={warranty} onChange={(e) => setWarranty(e.target.checked)}
            className="h-4 w-4 accent-pink" />
          <span>Device is still under brand warranty</span>
        </label>

        <button
          onClick={go}
          disabled={!deviceSlug || !partSlug}
          className="mt-5 w-full rounded-xl btn px-5 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-40"
        >
          Compare repair options
        </button>
        <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
          A photo rarely proves the exact model number, so nothing is decided until you confirm it here.
        </p>
      </div>
    </div>
  )
}
