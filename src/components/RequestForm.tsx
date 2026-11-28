'use client'

import { useActionState, useState } from 'react'
import { createRequest } from '@/lib/actions'
import Combobox from './Combobox'

type State = { error?: string } | null

export default function RequestForm({
  deviceSlug, partSlug, deviceName, partName, pincodes, defaultPin, urgency, inWarranty,
}: {
  deviceSlug: string; partSlug: string; deviceName: string; partName: string
  pincodes: { code: string; area: string; city: string }[]; defaultPin: string
  urgency: string; inWarranty: boolean
}) {
  const [state, action, pending] = useActionState<State, FormData>(createRequest, null)
  const [pin, setPin] = useState(defaultPin)

  return (
    <form action={action} className="card p-5 sm:p-6">
      <input type="hidden" name="deviceSlug" value={deviceSlug} />
      <input type="hidden" name="partSlug" value={partSlug} />

      <div className="mb-5 rounded-xl border border-line bg-surface-2 p-3.5 text-sm">
        <p className="font-medium">{deviceName}</p>
        <p className="mt-0.5 text-xs text-muted">{partName}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Your name</span>
          <input name="customerName" className="field" placeholder="Full name" required />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Phone number</span>
          <input name="phone" className="field" placeholder="10-digit mobile" required />
        </label>
        <div className="block">
          <input type="hidden" name="pincode" value={pin} />
          <Combobox
            label="Your area or pincode"
            options={pincodes.map((p) => ({
              value: p.code, label: `${p.area}, ${p.city}`,
              keywords: `${p.code} ${p.area} ${p.city}`, hint: p.code,
            }))}
            value={pin}
            onChange={setPin}
            placeholder="Area or pincode…"
          />
        </div>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">How soon?</span>
          <select name="urgency" className="field" defaultValue={urgency}>
            <option value="SAME_DAY">Same day</option>
            <option value="FEW_DAYS">Within a few days</option>
            <option value="FLEXIBLE">No hurry</option>
          </select>
        </label>
      </div>

      <label className="mt-4 block">
        <span className="mb-1.5 block text-xs font-medium text-muted">
          Describe the problem (optional)
        </span>
        <textarea
          name="description"
          rows={3}
          className="field resize-none"
          placeholder="Dropped it yesterday, touch works but there are lines on the screen..."
        />
      </label>

      <label className="mt-4 flex items-center gap-2.5 text-sm">
        <input
          type="checkbox"
          name="inWarranty"
          defaultChecked={inWarranty}
          className="h-4 w-4 accent-pink"
        />
        <span>Device is still under brand warranty</span>
      </label>

      {state?.error && (
        <p className="mt-4 rounded-lg bg-pink/10 px-3 py-2 text-sm text-pink">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-5 w-full rounded-xl btn px-5 py-3 text-sm disabled:opacity-50"
      >
        {pending ? 'Sending to nearby shops…' : 'Send request to nearby shops'}
      </button>
      <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
        Your number is shared only with shops that send you a quote.
      </p>
    </form>
  )
}
