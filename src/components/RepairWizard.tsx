'use client'

import { useCallback, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Combobox, { type ComboOption } from './Combobox'
import PartIcon from './PartIcon'
import DeviceDiagram from './DeviceDiagram'
import { searchAllDevices, type DeviceRow } from '@/lib/catalogue'
import { lookupPincode, locateFromCoords } from '@/lib/locations'

export type WPart = {
  slug: string; name: string; category: string; description: string
  illustration: string; hotspot: string | null
  symptoms: string[]; explainer: string
}

const STEPS = ['Device', 'Problem', 'Location', 'Timing'] as const

export default function RepairWizard({
  parts, deviceCount, brandCount,
}: { parts: WPart[]; deviceCount: number; brandCount: number }) {
  const router = useRouter()
  const [step, setStep] = useState(0)

  const [device, setDevice] = useState<DeviceRow | null>(null)
  const [found, setFound] = useState<DeviceRow[]>([])
  const [searching, setSearching] = useState(false)

  const [partSlug, setPartSlug] = useState('')
  const [urgency, setUrgency] = useState('FEW_DAYS')
  const [warranty, setWarranty] = useState(false)

  const [gps, setGps] = useState<{ lat: number; lng: number; label: string } | null>(null)
  const [gpsBusy, setGpsBusy] = useState(false)
  const [gpsError, setGpsError] = useState('')
  const [pin, setPin] = useState('')
  const [pinLabel, setPinLabel] = useState('')
  const [newPin, setNewPin] = useState('')
  const [pinBusy, setPinBusy] = useState(false)
  const [pinError, setPinError] = useState('')

  const category = device?.category ?? 'PHONE'
  const partList = useMemo(
    () => parts.filter((p) => p.category === category),
    [parts, category],
  )
  const part = partList.find((p) => p.slug === partSlug) ?? null

  const runSearch = useCallback((q: string) => {
    if (q.trim().length < 2) return setFound([])
    setSearching(true)
    searchAllDevices(q).then(setFound).finally(() => setSearching(false))
  }, [])

  const deviceOptions = useMemo<ComboOption[]>(
    () => found.map((d) => ({
      value: d.slug,
      label: `${d.brand} ${d.name}`,
      hint: d.year ? String(d.year) : d.category === 'LAPTOP' ? 'laptop' : 'phone',
    })),
    [found],
  )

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
        if (r.code) setPin(r.code)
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

  async function findPin() {
    const code = newPin.replace(/\D/g, '')
    if (code.length !== 6) return setPinError('Enter a 6-digit pincode.')
    setPinBusy(true)
    setPinError('')
    const r = await lookupPincode(code)
    setPinBusy(false)
    if (!r.ok) return setPinError(r.message)
    setPin(r.code)
    setPinLabel([r.area, r.city].filter(Boolean).join(', '))
    setNewPin('')
  }

  const canNext = [Boolean(device), Boolean(partSlug), Boolean(gps) || Boolean(pin), true][step]

  function next() {
    if (step < STEPS.length - 1) return setStep(step + 1)
    const q = new URLSearchParams({ urgency })
    if (pin) q.set('pin', pin)
    if (gps) { q.set('lat', String(gps.lat)); q.set('lng', String(gps.lng)) }
    if (warranty) q.set('warranty', '1')
    router.push(`/compare/${device!.slug}/${partSlug}?${q.toString()}`)
  }

  return (
    <div className="card overflow-hidden">
      <div className="border-b border-line px-5 pb-4 pt-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            {STEPS[step]} · {step + 1} of {STEPS.length}
          </p>
          {step > 0 && (
            <button onClick={() => setStep(step - 1)} className="text-xs font-medium text-muted hover:text-pink">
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

      <div className="p-5 sm:p-7">
        {/* --------------------------------------------------- 1. device */}
        {step === 0 && (
          <>
            <h2 className="text-xl font-bold tracking-tight">Which device broke?</h2>
            <p className="mt-1.5 text-sm text-muted">
              Phone or laptop — type any part of the name.
            </p>
            <div className="mt-5">
              <Combobox
                options={deviceOptions}
                value={device?.slug ?? ''}
                onChange={(v) => {
                  const d = found.find((x) => x.slug === v) ?? null
                  setDevice(d)
                  setPartSlug('')
                  if (d) setTimeout(() => setStep(1), 140)
                }}
                selectedLabel={device ? `${device.brand} ${device.name}` : ''}
                onQuery={runSearch}
                loading={searching}
                placeholder="e.g. redmi note 12, iphone 13, vivobook"
                emptyText="Keep typing — we search every model"
              />
            </div>
            <p className="mt-4 text-xs text-muted">
              {deviceCount.toLocaleString('en-IN')} models from {brandCount} brands. The model
              number is in Settings &rsaquo; About, or printed on the SIM tray.
            </p>
          </>
        )}

        {/* -------------------------------------------------- 2. problem */}
        {step === 1 && (
          <>
            <h2 className="text-xl font-bold tracking-tight">What is wrong with it?</h2>
            <p className="mt-1.5 text-sm text-muted">
              Pick the closest match for your {device?.brand} {device?.name}.
            </p>

            <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_250px]">
              <div className="grid gap-2 sm:grid-cols-2">
                {partList.map((p) => (
                  <button
                    key={p.slug}
                    onClick={() => setPartSlug(p.slug)}
                    data-on={partSlug === p.slug}
                    className="tile flex items-start gap-3 p-3 text-left"
                  >
                    <PartIcon kind={p.illustration} className="h-9 w-9 shrink-0 text-pink" />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{p.name}</span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                        {p.description}
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              <aside className="rounded-2xl border border-line bg-surface-2 p-4">
                <DeviceDiagram
                  category={category}
                  hotspot={part?.hotspot}
                  className="h-36 w-full text-muted"
                />
                {part ? (
                  <>
                    <p className="mt-2 border-t border-line pt-3 text-sm font-bold">{part.name}</p>
                    {part.symptoms.length > 0 && (
                      <>
                        <p className="mt-2.5 text-[10px] font-bold uppercase tracking-widest text-yellow">
                          Sound familiar?
                        </p>
                        <ul className="mt-1.5 space-y-1">
                          {part.symptoms.map((sym) => (
                            <li key={sym} className="flex gap-1.5 text-[11px] leading-snug text-muted">
                              <span className="text-pink">&bull;</span>
                              <span>{sym}</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                    {part.explainer && (
                      <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
                        {part.explainer}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="mt-3 text-[11px] leading-relaxed text-muted">
                    Choose a problem and we will show the symptoms it causes, what the repair
                    involves, and where the part sits.
                  </p>
                )}
              </aside>
            </div>
          </>
        )}

        {/* ------------------------------------------------- 3. location */}
        {step === 2 && (
          <>
            <h2 className="text-xl font-bold tracking-tight">Where are you?</h2>
            <p className="mt-1.5 text-sm text-muted">
              Every result is measured from your position — repair shops within 15 km, service
              centres within 20 km.
            </p>

            {gps || pin ? (
              <div className="mt-6 rounded-2xl border border-yellow/40 bg-yellow/10 p-5 text-center">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-yellowsoft">
                  {gps ? 'Located by GPS' : 'Using pincode'}
                </p>
                <p className="mt-1.5 text-lg font-bold">{gps?.label || pinLabel || pin}</p>
                <button
                  onClick={() => { setGps(null); setPin(''); setPinLabel(''); setGpsError('') }}
                  className="mt-2 text-[11px] text-muted underline hover:text-pink"
                >
                  change location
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
                <p className="mt-2.5 text-center text-[11px] text-muted">
                  Used only to measure distance. Never stored against your name.
                </p>

                {gpsError && (
                  <p className="mt-4 rounded-xl bg-pink/10 px-3.5 py-2.5 text-xs text-pinksoft">
                    {gpsError}
                  </p>
                )}

                <div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-[0.16em] text-muted">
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
                    disabled={pinBusy || newPin.replace(/\D/g, '').length !== 6}
                    className="btn-ghost shrink-0 px-5 py-2 text-sm"
                  >
                    {pinBusy ? '…' : 'Find'}
                  </button>
                </div>
                {pinError && <p className="mt-2 text-xs text-pinksoft">{pinError}</p>}
              </>
            )}
          </>
        )}

        {/* --------------------------------------------------- 4. timing */}
        {step === 3 && (
          <>
            <h2 className="text-xl font-bold tracking-tight">Two last things</h2>
            <p className="mt-1.5 text-sm text-muted">Both change which route we recommend.</p>

            <p className="mt-6 mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
              How soon do you need it?
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                { k: 'SAME_DAY', t: 'Today', d: 'I need it back fast' },
                { k: 'FEW_DAYS', t: 'A few days', d: 'No real rush' },
                { k: 'FLEXIBLE', t: 'Flexible', d: 'Cheapest wins' },
              ].map((o) => (
                <button key={o.k} onClick={() => setUrgency(o.k)} data-on={urgency === o.k}
                  className="tile p-3 text-left">
                  <span className="block text-sm font-semibold">{o.t}</span>
                  <span className="block text-[11px] text-muted">{o.d}</span>
                </button>
              ))}
            </div>

            <p className="mt-6 mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
              Still under brand warranty?
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                { v: true, t: 'Yes', d: 'A local repair would cancel it' },
                { v: false, t: 'No, or not sure', d: 'Out of warranty or over a year old' },
              ].map((o) => (
                <button key={String(o.v)} onClick={() => setWarranty(o.v)} data-on={warranty === o.v}
                  className="tile p-3 text-left">
                  <span className="block text-sm font-semibold">{o.t}</span>
                  <span className="block text-[11px] text-muted">{o.d}</span>
                </button>
              ))}
            </div>

            <div className="mt-7 flex items-center gap-3 rounded-2xl border border-line bg-surface-2 p-4">
              {part && <PartIcon kind={part.illustration} className="h-10 w-10 shrink-0 text-pink" />}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">
                  {device ? `${device.brand} ${device.name}` : '—'}
                </p>
                <p className="truncate text-xs text-muted">
                  {part?.name} · {gps?.label || pinLabel || pin}
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="border-t border-line px-5 py-4">
        <button onClick={next} disabled={!canNext} className="btn w-full px-5 py-3.5 text-sm">
          {step === STEPS.length - 1 ? 'Show my repair options' : 'Continue'}
        </button>
      </div>
    </div>
  )
}
