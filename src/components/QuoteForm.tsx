'use client'

import { useActionState, useEffect, useState } from 'react'
import { submitQuote } from '@/lib/actions'
import { readQuoteText, type QuoteParseState } from '@/lib/bridge/quote-actions'
import { money } from '@/lib/format'

type State = { error?: string } | { ok: true } | null

const UNCLEAR_LABEL: Record<string, string> = {
  partPrice: 'part price',
  labourPrice: 'labour',
  totalPrice: 'total',
  partGrade: 'part quality',
  warrantyMonths: 'warranty',
  turnaroundHours: 'ready in',
  note: 'note',
}

export default function QuoteForm({
  requestId, shopId, suggestPart, suggestLabour, canRead,
}: {
  requestId: string
  shopId: string
  suggestPart: number
  suggestLabour: number
  /** false when the Claude Bridge is off - the plain-words box is then hidden */
  canRead: boolean
}) {
  const [state, action, pending] = useActionState<State, FormData>(submitQuote, null)
  const [parse, parseAction, parsing] = useActionState<QuoteParseState, FormData>(
    readQuoteText,
    null,
  )

  // controlled, so a reading can fill them in - the shop still presses send
  const [partPrice, setPartPrice] = useState(String(suggestPart))
  const [labourPrice, setLabourPrice] = useState(String(suggestLabour))
  const [partGrade, setPartGrade] = useState('OEM')
  const [warrantyMonths, setWarrantyMonths] = useState('3')
  const [turnaroundHours, setTurnaroundHours] = useState('24')
  const [note, setNote] = useState('')
  const [filled, setFilled] = useState(false)

  useEffect(() => {
    if (!parse?.ok) return
    const f = parse.fields
    setPartPrice(String(f.partPrice))
    setLabourPrice(String(f.labourPrice))
    setPartGrade(f.partGrade)
    if (f.warrantyMonths !== null) setWarrantyMonths(String(f.warrantyMonths))
    if (f.turnaroundHours !== null) setTurnaroundHours(String(f.turnaroundHours))
    if (f.note) setNote(f.note)
    setFilled(true)
  }, [parse])

  const sent = state && 'ok' in state

  if (sent) {
    return (
      <p className="mt-3 rounded-lg bg-yellow/10 px-3 py-2 text-xs font-medium text-yellowsoft">
        Quote sent. The customer can see it now.
      </p>
    )
  }

  const total = (Number(partPrice) || 0) + (Number(labourPrice) || 0)

  return (
    <div className="mt-3 border-t border-line pt-3">
      {canRead && (
        <form action={parseAction} className="mb-3">
          <input type="hidden" name="requestId" value={requestId} />
          <label className="block">
            <span className="mb-1 block text-[11px] text-muted">
              Type your price in your own words — the form fills itself
            </span>
            <textarea
              name="quoteText"
              rows={2}
              className="field resize-y"
              placeholder="original screen 4500 plus 600 fitting, 6 month warranty, ready tomorrow"
            />
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              disabled={parsing}
              className="btn-ghost rounded-lg px-3 py-1.5 text-xs disabled:opacity-50"
            >
              {parsing ? 'Reading…' : 'Read it'}
            </button>
            {parse && !parse.ok && <span className="text-[11px] text-pink">{parse.message}</span>}
            {parse?.ok && filled && (
              <span className="text-[11px] text-yellowsoft">
                Filled in below — check it before sending
                {parse.confidence < 0.8 ? ' (read with low confidence)' : ''}
              </span>
            )}
          </div>
          {parse?.ok && parse.unclear.length > 0 && (
            <p className="mt-1.5 text-[11px] text-muted">
              You did not mention{' '}
              {parse.unclear.map((u) => UNCLEAR_LABEL[u] ?? u).join(', ')} — those kept their
              default.
            </p>
          )}
        </form>
      )}

      <form action={action}>
        <input type="hidden" name="requestId" value={requestId} />
        <input type="hidden" name="shopId" value={shopId} />

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-[11px] text-muted">Part price</span>
            <input
              name="partPrice" type="number" min={0} required className="field"
              value={partPrice} onChange={(e) => setPartPrice(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] text-muted">Labour</span>
            <input
              name="labourPrice" type="number" min={0} required className="field"
              value={labourPrice} onChange={(e) => setLabourPrice(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] text-muted">Part quality</span>
            <select
              name="partGrade" className="field"
              value={partGrade} onChange={(e) => setPartGrade(e.target.value)}
            >
              <option value="ORIGINAL">Original</option>
              <option value="OEM">OEM</option>
              <option value="COMPATIBLE">Compatible</option>
              <option value="REFURBISHED">Refurbished</option>
              <option value="USED">Used</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] text-muted">Warranty (months)</span>
            <input
              name="warrantyMonths" type="number" min={0} max={36} required className="field"
              value={warrantyMonths} onChange={(e) => setWarrantyMonths(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] text-muted">Ready in (hours)</span>
            <input
              name="turnaroundHours" type="number" min={1} max={720} required className="field"
              value={turnaroundHours} onChange={(e) => setTurnaroundHours(e.target.value)}
            />
          </label>
          <label className="block sm:col-span-1">
            <span className="mb-1 block text-[11px] text-muted">Note (optional)</span>
            <input
              name="note" className="field" placeholder="Original screen in stock"
              value={note} onChange={(e) => setNote(e.target.value)}
            />
          </label>
        </div>

        {state && 'error' in state && state.error && (
          <p className="mt-2 text-xs text-pink">{state.error}</p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            disabled={pending}
            className="rounded-lg btn px-4 py-2 text-xs disabled:opacity-50"
          >
            {pending ? 'Sending…' : `Send quote · ${money(total)}`}
          </button>
          <span className="text-[11px] text-muted">
            Market estimate: {money(suggestPart + suggestLabour)} all-in
          </span>
        </div>
      </form>
    </div>
  )
}
