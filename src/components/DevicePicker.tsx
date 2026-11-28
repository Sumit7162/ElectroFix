'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'

type Device = { slug: string; name: string; category: string; brand: string; releaseYear: number | null }
type Part = { slug: string; name: string; category: string; description: string }
type Pin = { code: string; city: string }

export default function DevicePicker({
  devices, parts, pincodes, defaultPin,
}: {
  devices: Device[]; parts: Part[]; pincodes: Pin[]; defaultPin: string
}) {
  const router = useRouter()
  const [category, setCategory] = useState('PHONE')
  const [brand, setBrand] = useState('')
  const [deviceSlug, setDeviceSlug] = useState('')
  const [partSlug, setPartSlug] = useState('')
  const [pin, setPin] = useState(defaultPin)
  const [warranty, setWarranty] = useState(false)
  const [urgency, setUrgency] = useState('FEW_DAYS')

  const brands = useMemo(
    () => [...new Set(devices.filter((d) => d.category === category).map((d) => d.brand))].sort(),
    [devices, category],
  )
  const models = useMemo(
    () => devices.filter((d) => d.category === category && d.brand === brand),
    [devices, category, brand],
  )
  const partList = useMemo(() => parts.filter((p) => p.category === category), [parts, category])
  const selectedPart = partList.find((p) => p.slug === partSlug)

  function reset(next: string) {
    setCategory(next)
    setBrand('')
    setDeviceSlug('')
    setPartSlug('')
  }

  const ready = deviceSlug && partSlug

  function submit() {
    if (!ready) return
    const q = new URLSearchParams({ pin, urgency })
    if (warranty) q.set('warranty', '1')
    router.push(`/compare/${deviceSlug}/${partSlug}?${q.toString()}`)
  }

  return (
    <div className="card p-5 sm:p-6">
      <div className="mb-5 inline-flex rounded-xl border border-line p-1">
        {[
          { k: 'PHONE', label: 'Phone' },
          { k: 'LAPTOP', label: 'Laptop' },
        ].map((t) => (
          <button
            key={t.k}
            onClick={() => reset(t.k)}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
              category === t.k ? 'bg-pink text-background' : 'text-muted hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Brand</span>
          <select
            className="field"
            value={brand}
            onChange={(e) => { setBrand(e.target.value); setDeviceSlug('') }}
          >
            <option value="">Select brand</option>
            {brands.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Model</span>
          <select
            className="field"
            value={deviceSlug}
            disabled={!brand}
            onChange={(e) => setDeviceSlug(e.target.value)}
          >
            <option value="">{brand ? 'Select model' : 'Select brand first'}</option>
            {models.map((m) => (
              <option key={m.slug} value={m.slug}>{m.name} ({m.releaseYear})</option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4">
        <span className="mb-1.5 block text-xs font-medium text-muted">What is the problem?</span>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {partList.map((p) => (
            <button
              key={p.slug}
              onClick={() => setPartSlug(p.slug)}
              className={`rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                partSlug === p.slug
                  ? 'border-pink bg-pink/10'
                  : 'border-line hover:border-pinksoft'
              }`}
            >
              <span className="block font-medium">{p.name}</span>
            </button>
          ))}
        </div>
        {selectedPart && (
          <p className="mt-2 text-xs text-muted">{selectedPart.description}</p>
        )}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Your pincode</span>
          <select className="field" value={pin} onChange={(e) => setPin(e.target.value)}>
            {pincodes.map((p) => (
              <option key={p.code} value={p.code}>{p.code} — {p.city}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">How soon do you need it?</span>
          <select className="field" value={urgency} onChange={(e) => setUrgency(e.target.value)}>
            <option value="SAME_DAY">Same day</option>
            <option value="FEW_DAYS">Within a few days</option>
            <option value="FLEXIBLE">No hurry</option>
          </select>
        </label>
      </div>

      <label className="mt-4 flex items-center gap-2.5 text-sm">
        <input
          type="checkbox"
          checked={warranty}
          onChange={(e) => setWarranty(e.target.checked)}
          className="h-4 w-4 accent-pink"
        />
        <span>Device is still under brand warranty</span>
      </label>

      <button
        onClick={submit}
        disabled={!ready}
        className="mt-5 w-full rounded-xl bg-pink px-5 py-3 text-sm font-semibold text-white transition  disabled:cursor-not-allowed disabled:opacity-40"
      >
        Compare repair options
      </button>
    </div>
  )
}
