'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

export type ComboOption = {
  value: string
  label: string
  /** extra words that should also match, e.g. area name or brand */
  keywords?: string
  hint?: string
}

/**
 * Type-to-filter picker. Keyboard driven, works with hundreds of options,
 * and matches on any word - "karol" finds 110005 Karol Bagh, "note 12"
 * finds Xiaomi Redmi Note 12 5G.
 */
export default function Combobox({
  options, value, onChange, placeholder = 'Type to search…', disabled, label,
  emptyText = 'No match', onQuery, loading, selectedLabel,
}: {
  options: ComboOption[]
  value: string
  onChange: (v: string) => void
  placeholder?: string
  disabled?: boolean
  label?: string
  emptyText?: string
  /** when given, filtering happens server-side and `options` is the result */
  onQuery?: (q: string) => void
  loading?: boolean
  /** label for the current value when it is not in `options` */
  selectedLabel?: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const wrap = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const selected =
    options.find((o) => o.value === value) ??
    (value && selectedLabel ? { value, label: selectedLabel } : null)

  const results = useMemo(() => {
    if (onQuery) return options
    const q = query.trim().toLowerCase()
    if (!q) return options.slice(0, 80)
    const terms = q.split(/\s+/)
    return options
      .map((o) => {
        const hay = `${o.label} ${o.keywords ?? ''} ${o.hint ?? ''}`.toLowerCase()
        if (!terms.every((t) => hay.includes(t))) return null
        // earlier match in the label ranks higher
        const pos = o.label.toLowerCase().indexOf(terms[0])
        return { o, rank: pos === -1 ? 500 : pos }
      })
      .filter((x): x is { o: ComboOption; rank: number } => x !== null)
      .sort((a, b) => a.rank - b.rank || a.o.label.localeCompare(b.o.label))
      .slice(0, 80)
      .map((x) => x.o)
  }, [options, query, onQuery])

  useEffect(() => setActive(0), [query, options])

  // server-side mode: debounce the keystrokes
  useEffect(() => {
    if (!onQuery) return
    const id = setTimeout(() => onQuery(query), 180)
    return () => clearTimeout(id)
  }, [query, onQuery])

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  useEffect(() => {
    if (!open) return
    listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  function pick(o: ComboOption) {
    onChange(o.value)
    setQuery('')
    setOpen(false)
  }

  return (
    <div ref={wrap} className="relative">
      {label && <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>}

      <div
        className={`field flex items-center gap-2 ${disabled ? 'opacity-50' : 'cursor-text'}`}
        onClick={() => !disabled && setOpen(true)}
      >
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-muted" fill="none"
          stroke="currentColor" strokeWidth="2">
          <circle cx="9" cy="9" r="6" /><path d="M14 14l4 4" />
        </svg>
        <input
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
          value={open ? query : selected?.label ?? ''}
          placeholder={selected ? selected.label : placeholder}
          disabled={disabled}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, results.length - 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
            else if (e.key === 'Enter') { e.preventDefault(); if (open && results[active]) pick(results[active]) }
            else if (e.key === 'Escape') { setOpen(false); setQuery('') }
          }}
        />
        {selected && !disabled && (
          <button
            type="button"
            aria-label="Clear"
            onClick={(e) => { e.stopPropagation(); onChange(''); setQuery(''); setOpen(false) }}
            className="shrink-0 text-muted hover:text-foreground"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        )}
      </div>

      {open && !disabled && (
        <ul
          ref={listRef}
          className="absolute z-30 mt-1.5 max-h-72 w-full overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-xl"
        >
          {loading && (
            <li className="px-3 py-2.5 text-sm text-muted">Searching…</li>
          )}
          {!loading && results.length === 0 && (
            <li className="px-3 py-2.5 text-sm text-muted">{emptyText}</li>
          )}
          {results.map((o, i) => (
            <li key={o.value}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(o)}
                className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm ${
                  i === active ? 'bg-pink text-background' : 'hover:bg-surface-2'
                }`}
              >
                <span className="truncate">{o.label}</span>
                {o.hint && (
                  <span className={`shrink-0 text-xs ${i === active ? 'text-white/75' : 'text-muted'}`}>
                    {o.hint}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
