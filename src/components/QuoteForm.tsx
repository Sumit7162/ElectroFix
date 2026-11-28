'use client'

import { useActionState } from 'react'
import { submitQuote } from '@/lib/actions'
import { money } from '@/lib/format'

type State = { error?: string } | { ok: true } | null

export default function QuoteForm({
  requestId, shopId, suggestPart, suggestLabour,
}: {
  requestId: string; shopId: string; suggestPart: number; suggestLabour: number
}) {
  const [state, action, pending] = useActionState<State, FormData>(submitQuote, null)
  const sent = state && 'ok' in state

  if (sent) {
    return (
      <p className="mt-3 rounded-lg bg-yellow/10 px-3 py-2 text-xs font-medium text-yellowsoft">
        Quote sent. The customer can see it now.
      </p>
    )
  }

  return (
    <form action={action} className="mt-3 border-t border-line pt-3">
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="shopId" value={shopId} />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted">Part price</span>
          <input name="partPrice" type="number" min={0} defaultValue={suggestPart} className="field" required />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted">Labour</span>
          <input name="labourPrice" type="number" min={0} defaultValue={suggestLabour} className="field" required />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted">Part quality</span>
          <select name="partGrade" className="field" defaultValue="OEM">
            <option value="ORIGINAL">Original</option>
            <option value="OEM">OEM</option>
            <option value="COMPATIBLE">Compatible</option>
            <option value="REFURBISHED">Refurbished</option>
            <option value="USED">Used</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted">Warranty (months)</span>
          <input name="warrantyMonths" type="number" min={0} max={36} defaultValue={3} className="field" required />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted">Ready in (hours)</span>
          <input name="turnaroundHours" type="number" min={1} max={720} defaultValue={24} className="field" required />
        </label>
        <label className="block sm:col-span-1">
          <span className="mb-1 block text-[11px] text-muted">Note (optional)</span>
          <input name="note" className="field" placeholder="Original screen in stock" />
        </label>
      </div>

      {state && 'error' in state && state.error && (
        <p className="mt-2 text-xs text-pink">{state.error}</p>
      )}

      <div className="mt-3 flex items-center gap-3">
        <button
          disabled={pending}
          className="rounded-lg btn px-4 py-2 text-xs disabled:opacity-50"
        >
          {pending ? 'Sending…' : 'Send quote'}
        </button>
        <span className="text-[11px] text-muted">
          Market estimate: {money(suggestPart + suggestLabour)} all-in
        </span>
      </div>
    </form>
  )
}
