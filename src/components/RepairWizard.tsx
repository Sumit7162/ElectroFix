'use client'

import { useCallback, useEffect, useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Combobox, { type ComboOption } from './Combobox'
import PartIcon from './PartIcon'
import DeviceDiagram from './DeviceDiagram'
import { listBrands, searchDevices, type DeviceRow } from '@/lib/catalogue'
import { lookupPincode, locateFromCoords } from '@/lib/locations'

export type WPart = {
  slug: string; name: string; category: string; description: string
  illustration: string; hotspot: string | null
  symptoms: string[]; explainer: string
}
export type WPin = { code: string; area: string; city: string; state: string }

const STEPS = ['Device type', 'Brand', 'Model', 'Problem', 'Location', 'Timing'] as const

export default function RepairWizard({
  parts, pincodes, deviceCount, brandCount,
}: { parts: WPart[]; pincodes: WPin[]; deviceCount: number; brandCount: number }) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [category, setCategory] = useState('')
  const [brand, setBrand] = useState('')
  const [deviceSlug, setDeviceSlug] = useState('')
  const [deviceLabel, setDeviceLabel] = useState('')
  const [partSlug, setPartSlug] = useState('')
  const [urgency, setUrgency] = useState('FEW_DAYS')
  const [warranty, setWarranty] = useState(false)

  const [brandRows, setBrandRows] = useState<{ name: string; count: number }[]>([])
  const [modelRows, setModelRows] = useState<DeviceRow[]>([])
  const [modelLoading, setModelLoading] = useState(false)

  const [pin, setPin] = useState('')
  const [extraPins, setExtraPins] = useState<WPin[]>([])
  const [newPin, setNewPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [looking, startLookup] = useTransition()
  const [gps, setGps] = useState<{ lat: number; lng: number; label: string } | null>(null)
  const [gpsBusy, setGpsBusy] = useState(false)
  const [gpsError, setGpsError] = useState('')

  useEffect(() => {
    if (!category) return
    let live = true
    listBrands(category as 'PHONE' | 'LAPTOP').then((r) => live && setBrandRows(r))
    return () => { live = false }
  }, [category])

  const brands = useMemo<ComboOption[]>(
    () => brandRows.map((b) => ({ value: b.name, label: b.name, hint: `${b.count} models` })),
    [brandRows],
  )

  const runModelSearch = useCallback((q: string) => {
    if (!brand || !category) return
    setModelLoading(true)
    searchDevices(category as 'PHONE' | 'LAPTOP', brand, q)
      .then(setModelRows)
      .finally(() => setModelLoading(false))
  }, [brand, category])

  const models = useMemo<ComboOption[]>(
    () => modelRows.map((d) => ({
      value: d.slug, label: `${d.brand} ${d.name}`,
      hint: d.year ? String(d.year) : undefined,
    })),
    [modelRows],
  )

  const partList = useMemo(() => parts.filter((p) => p.category === category), [parts, category])
  const selectedPart = partList.find((p) => p.slug === partSlug) ?? null
  const selectedDevice = modelRows.find((d) => d.slug === deviceSlug) ?? null

  const allPins = useMemo(() => [...extraPins, ...pincodes], [extraPins, pincodes])
  const pinOptions = useMemo<ComboOption[]>(
    () => allPins.map((p) => ({
      value: p.code, label: `${p.area}, ${p.city}`,
      keywords: `${p.code} ${p.area} ${p.city}`, hint: p.code,
    })),
    [allPins],
  )

  function findPin() {
    const code = newPin.replace(/\D/g, '')
    if (code.length !== 6) return setPinError('Enter a 6-digit pincode.')
    setPinError('')
    startLookup(async () => {
      const r = await lookupPincode(code)
      if (!r.ok) return setPinError(r.message)
      setExtraPins((prev) =>
        prev.some((p) => p.code === r.code)
          ? prev
          : [{ code: r.code, area: r.area, city: r.city, state: '' }, ...prev],
      )
      setPin(r.code)
      setNewPin('')
    })
  }

  function useMyLocation() {
    if (!('geolocation' in navigator)) return setGpsError('This browser cannot share a location.')
    setGpsBusy(true)
    setGpsError('')
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const r = await locateFromCoords(pos.coords.latitude, pos.coords.longitude)
        setGpsBusy(false)
        if (!r.ok) return setGpsError(r.message)
        setGps({
          lat: r.lat, lng: r.lng,
          label: [r.area, r.city].filter(Boolean).join(', ') || 'Your location',
        })
        if (r.code) {
          setPin(r.code)
          setExtraPins((prev) =>
            prev.some((p) => p.code === r.code)
              ? prev
              : [{ code: r.code, area: r.area, city: r.city, state: '' }, ...prev],
          )
        }
      },
      (err) => {
        setGpsBusy(false)
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was blocked. Enter your pincode instead.'
            : 'Could not get a location fix. Enter your pincode instead.',
        )
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    )
  }

  const canNext = [
    Boolean(category), Boolean(brand), Boolean(deviceSlug),
    Boolean(partSlug), Boolean(pin) || Boolean(gps), true,
  ][step]

  function next() {
    if (step < STEPS.length - 1) return setStep(step + 1)
    const q = new URLSearchParams({ urgency })
    if (pin) q.set('pin', pin)
    if (gps) { q.set('lat', String(gps.lat)); q.set('lng', String(gps.lng)) }
    if (warranty) q.set('warranty', '1')
    router.push(`/compare/${deviceSlug}/${partSlug}?${q.toString()}`)
  }

  function choose(setter: (v: string) => void, v: string, resets: (() => void)[] = []) {
    setter(v)
    resets.forEach((r) => r())
    setTimeout(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 140)
  }

  return (
    <div className="card overflow-hidden">
      <div className="border-b border-line px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Step {step + 1} of {STEPS.length} · {STEPS[step]}
          </p>
          {step > 0 && (
            <button onClick={() => setStep(step - 1)} className="text-xs text-muted hover:text-pink">
              &larr; Back
            </button>
          )}
        </div>
        <div className="mt-3 flex gap-1.5">
          {STEPS.map((s, i) => (
            <button
              key={s} title={s} disabled={i > step}
              onClick={() => i < step && setStep(i)}
              className={`h-1.5 flex-1 rounded-full transition ${
                i < step ? 'cursor-pointer bg-pink' : i === step ? 'bg-yellow' : 'bg-line'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {/* ---------------------------------------------- 1. device type */}
        {step === 0 && (
          <>
            <h2 className="text-lg font-semibold">What kind of device is it?</h2>
            <p className="mt-1 text-sm text-muted">We will ask one thing at a time.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {[
                { k: 'PHONE', t: 'Phone', d: 'Android or iPhone' },
                { k: 'LAPTOP', t: 'Laptop', d: 'Windows laptop or MacBook' },
              ].map((o) => (
                <button
                  key={o.k}
                  data-on={category === o.k}
                  onClick={() => choose(setCategory, o.k, [
                    () => setBrand(''), () => setDeviceSlug(''), () => setPartSlug(''),
                  ])}
                  className="tile p-5 text-left"
                >
                  <DeviceDiagram category={o.k} className="mx-auto h-28 w-full text-muted" />
                  <p className="mt-3 text-base font-semibold">{o.t}</p>
                  <p className="text-xs text-muted">{o.d}</p>
                </button>
              ))}
            </div>
          </>
        )}

        {/* ----------------------------------------------------- 2. brand */}
        {step === 1 && (
          <>
            <h2 className="text-lg font-semibold">Which brand?</h2>
            <p className="mt-1 text-sm text-muted">
              Start typing to find it quickly — {brandCount} brands,{' '}
              {deviceCount.toLocaleString('en-IN')} models.
            </p>
            <div className="mt-5">
              <Combobox
                options={brands}
                value={brand}
                onChange={(v) => { setBrand(v); setDeviceSlug(''); setModelRows([]) }}
                placeholder="Type a brand — Samsung, Xiaomi, Apple…"
              />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {brands.slice(0, 12).map((b) => (
                <button
                  key={b.value}
                  data-on={brand === b.value}
                  onClick={() => choose(setBrand, b.value, [
                    () => setDeviceSlug(''), () => setModelRows([]),
                  ])}
                  className="tile px-3.5 py-2 text-sm"
                >
                  {b.label}
                </button>
              ))}
            </div>
          </>
        )}

        {/* ----------------------------------------------------- 3. model */}
        {step === 2 && (
          <>
            <h2 className="text-lg font-semibold">Which model?</h2>
            <p className="mt-1 text-sm text-muted">
              Type any part of the name — &ldquo;note 12&rdquo; finds Redmi Note 12 5G.
            </p>
            <div className="mt-5">
              <Combobox
                options={models}
                value={deviceSlug}
                onChange={(v) => {
                  setDeviceSlug(v)
                  setDeviceLabel(models.find((m) => m.value === v)?.label ?? '')
                }}
                selectedLabel={deviceLabel}
                onQuery={runModelSearch}
                loading={modelLoading}
                placeholder={`Search ${brand} models…`}
                emptyText="No model matches. Try fewer words."
              />
            </div>
            <p className="mt-3 text-xs text-muted">
              The model number is in Settings &rsaquo; About phone, or printed on the SIM tray.
            </p>
          </>
        )}

        {/* --------------------------------------------------- 4. problem */}
        {step === 3 && (
          <>
            <h2 className="text-lg font-semibold">What is damaged?</h2>
            <p className="mt-1 text-sm text-muted">
              Pick the closest one. The picture shows the part that gets replaced.
            </p>
            <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_250px]">
              <div className="grid gap-2.5 sm:grid-cols-2">
                {partList.map((p) => (
                  <button
                    key={p.slug}
                    data-on={partSlug === p.slug}
                    onClick={() => setPartSlug(p.slug)}
                    className="tile flex items-start gap-3 p-3 text-left"
                  >
                    <PartIcon kind={p.illustration} className="h-10 w-10 shrink-0 text-pink" />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{p.name}</span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                        {p.description}
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              <aside className="rounded-xl border border-line bg-surface-2 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  On your device
                </p>
                <DeviceDiagram
                  category={category}
                  hotspot={selectedPart?.hotspot}
                  className="mt-2 h-40 w-full text-muted"
                />
                {selectedPart ? (
                  <>
                    <div className="mt-2 flex items-center gap-2.5 border-t border-line pt-3">
                      <PartIcon kind={selectedPart.illustration} className="h-9 w-9 shrink-0 text-pink" />
                      <p className="text-sm font-semibold">{selectedPart.name}</p>
                    </div>
                    {selectedPart.symptoms.length > 0 && (
                      <>
                        <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-yellow">
                          Does this sound like yours?
                        </p>
                        <ul className="mt-1.5 space-y-1">
                          {selectedPart.symptoms.map((sym) => (
                            <li key={sym} className="flex gap-1.5 text-[11px] leading-snug text-muted">
                              <span className="text-pink">&bull;</span>
                              <span>{sym}</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                    {selectedPart.explainer && (
                      <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
                        {selectedPart.explainer}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="mt-2 text-[11px] leading-relaxed text-muted">
                    Choose a problem and we will show you the symptoms it causes, what the repair
                    involves, and where the part sits.
                  </p>
                )}
              </aside>
            </div>
          </>
        )}

        {/* -------------------------------------------------- 5. location */}
        {step === 4 && (
          <>
            <h2 className="text-lg font-semibold">Where are you?</h2>
            <p className="mt-1 text-sm text-muted">
              We measure every result from your actual position — repair shops within 15 km,
              service centres within 20 km.
            </p>

            {gps || pin ? (
              <div className="mt-6 rounded-2xl border border-yellow/40 bg-yellow/10 p-5 text-center">
                <p className="text-[11px] font-bold uppercase tracking-widest text-yellowsoft">
                  {gps ? 'Located by GPS' : 'Using pincode'}
                </p>
                <p className="mt-1.5 text-lg font-bold">
                  {gps?.label ?? pinOptions.find((p) => p.value === pin)?.label ?? pin}
                </p>
                <button
                  onClick={() => { setGps(null); setPin(''); setGpsError('') }}
                  className="mt-3 text-[11px] text-muted underline hover:text-pink"
                >
                  use a different location
                </button>
              </div>
            ) : (
              <>
                <button
                  onClick={useMyLocation}
                  disabled={gpsBusy}
                  className="btn mt-6 flex w-full items-center justify-center gap-2.5 px-5 py-4 text-sm"
                >
                  <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="10" cy="10" r="2.5" />
                    <circle cx="10" cy="10" r="7" />
                    <path d="M10 .5v2.5M10 17v2.5M.5 10h2.5M17 10h2.5" />
                  </svg>
                  {gpsBusy ? 'Finding you…' : 'Use my current location'}
                </button>
                <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
                  Your browser will ask permission. Used only to measure distance.
                </p>

                {gpsError && (
                  <p className="mt-4 rounded-xl bg-pink/10 px-3.5 py-2.5 text-xs text-pinksoft">
                    {gpsError}
                  </p>
                )}

                <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-muted">
                  <span className="h-px flex-1 bg-line" />or pincode<span className="h-px flex-1 bg-line" />
                </div>
                <div className="flex gap-2">
                  <input
                    className="field flex-1" inputMode="numeric" maxLength={6}
                    placeholder="6-digit pincode, anywhere in India"
                    value={newPin}
                    onChange={(e) => { setNewPin(e.target.value); setPinError('') }}
                    onKeyDown={(e) => e.key === 'Enter' && findPin()}
                  />
                  <button
                    onClick={findPin}
                    disabled={looking || newPin.replace(/\D/g, '').length !== 6}
                    className="btn-ghost shrink-0 px-5 py-2 text-sm"
                  >
                    {looking ? '…' : 'Find'}
                  </button>
                </div>
                {pinError && <p className="mt-2 text-xs text-pinksoft">{pinError}</p>}
              </>
            )}
          </>
        )}

        {/* ---------------------------------------------------- 6. timing */}
        {step === 5 && (
          <>
            <h2 className="text-lg font-semibold">Last two questions</h2>
            <p className="mt-1 text-sm text-muted">
              These change which option we recommend, so they matter.
            </p>

            <p className="mt-5 mb-2 text-xs font-medium text-muted">How soon do you need it?</p>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {[
                { k: 'SAME_DAY', t: 'Same day', d: 'I need it today' },
                { k: 'FEW_DAYS', t: 'A few days', d: 'No rush' },
                { k: 'FLEXIBLE', t: 'Flexible', d: 'Cheapest is fine' },
              ].map((o) => (
                <button key={o.k} data-on={urgency === o.k} onClick={() => setUrgency(o.k)}
                  className="tile p-3 text-left">
                  <span className="block text-sm font-medium">{o.t}</span>
                  <span className="block text-[11px] text-muted">{o.d}</span>
                </button>
              ))}
            </div>

            <p className="mt-5 mb-2 text-xs font-medium text-muted">Is it still under warranty?</p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {[
                { v: true, t: 'Yes, under warranty', d: 'A local repair would cancel it' },
                { v: false, t: 'No / not sure', d: 'Out of warranty, or past 1 year' },
              ].map((o) => (
                <button key={String(o.v)} data-on={warranty === o.v} onClick={() => setWarranty(o.v)}
                  className="tile p-3 text-left">
                  <span className="block text-sm font-medium">{o.t}</span>
                  <span className="block text-[11px] text-muted">{o.d}</span>
                </button>
              ))}
            </div>

            <div className="mt-6 rounded-xl border border-line bg-surface-2 p-4 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Summary</p>
              <div className="mt-2 flex items-center gap-3">
                {selectedPart && (
                  <PartIcon kind={selectedPart.illustration} className="h-10 w-10 shrink-0 text-pink" />
                )}
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {selectedDevice ? `${selectedDevice.brand} ${selectedDevice.name}` : deviceLabel || '—'}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {selectedPart?.name} ·{' '}
                    {gps?.label ?? pinOptions.find((p) => p.value === pin)?.label ?? pin}
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="border-t border-line px-5 py-4">
        <button onClick={next} disabled={!canNext} className="btn w-full px-5 py-3 text-sm">
          {step === STEPS.length - 1 ? 'Show my repair options' : 'Continue'}
        </button>
      </div>
    </div>
  )
}
