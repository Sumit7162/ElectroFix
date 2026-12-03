import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { notifyStatus } from '@/lib/notify/client'
import { retryNotification, retryAllFailed } from '@/lib/notify/actions'
import { isPlaceholderNumber } from '@/lib/notify/dispatch'

export const dynamic = 'force-dynamic'

const STATUS_CHIP: Record<string, string> = {
  SENT: 'chip chip-cyan',
  QUEUED: 'chip chip-yellow',
  FAILED: 'chip chip-pink',
}

const KIND_LABEL: Record<string, string> = {
  NEW_REQUEST: 'New request',
  QUOTE_ACCEPTED: 'Quote accepted',
}

function when(d: Date): string {
  return d.toLocaleString('en-IN', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

export default async function Outbox() {
  const status = notifyStatus()

  const [rows, counts] = await Promise.all([
    prisma.notification.findMany({
      include: {
        shop: { select: { name: true } },
        request: { select: { publicId: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
    }),
    prisma.notification.groupBy({ by: ['status'], _count: { _all: true } }),
  ])

  const count = (s: string) => counts.find((c) => c.status === s)?._count._all ?? 0
  const failed = count('FAILED')

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Shop alerts</h1>
      <p className="mt-1.5 text-sm text-muted">
        Every message sent to a shop when a request matching its services comes in. This screen
        exists so the alert flow can be seen and tested without a provider account.
      </p>

      <div className="card mt-5 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className={status.on ? 'chip chip-cyan' : 'chip chip-yellow'}>
            {status.on ? 'Notifier on' : 'Notifier off'}
          </span>
          <span className="chip chip-pink font-mono">{status.backend}</span>
          <span className="text-xs text-muted">
            {count('SENT')} sent · {count('QUEUED')} queued · {failed} failed
          </span>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-muted">{status.message}</p>
        {rows.some((r) => isPlaceholderNumber(r.toPhone)) && (
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            Shops marked <span className="chip chip-yellow">sample shop</span> are seeded demo rows
            with no phone number, so nobody can message an invented business. The outbox still
            renders their alert; a live provider would fail these instead of sending.
          </p>
        )}
        {status.backend === 'outbox' && (
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
            To send for real, set <span className="font-mono">NOTIFY_BACKEND</span> to{' '}
            <span className="font-mono">twilio</span> or <span className="font-mono">whatsapp</span>{' '}
            in <span className="font-mono">.env</span> and add that provider&rsquo;s keys. Nothing
            else changes.
          </p>
        )}
        {failed > 0 && (
          <form action={retryAllFailed} className="mt-3">
            <button className="btn-ghost rounded-lg px-3 py-1.5 text-xs">
              Retry {failed} failed
            </button>
          </form>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="card mt-6 p-6 text-center text-sm text-muted">
          Nothing sent yet. Create a request from the{' '}
          <Link href="/" className="underline hover:text-foreground">customer side</Link> and every
          matching shop will be alerted here.
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((n) => (
            <li key={n.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {n.shop?.name ?? 'Shop removed'}
                    {isPlaceholderNumber(n.toPhone) ? (
                      <span className="chip chip-yellow">sample shop · no real number</span>
                    ) : (
                      <span className="font-mono text-[11px] font-normal text-muted">
                        {n.toPhone}
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {KIND_LABEL[n.kind] ?? n.kind} · {n.channel.toLowerCase()} · via {n.backend} ·{' '}
                    {when(n.createdAt)}
                    {n.attempts > 1 ? ` · ${n.attempts} attempts` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {n.request && (
                    <span className="rounded-lg border border-line px-2 py-0.5 font-mono text-[11px]">
                      {n.request.publicId}
                    </span>
                  )}
                  <span className={STATUS_CHIP[n.status] ?? 'chip'}>{n.status.toLowerCase()}</span>
                </div>
              </div>

              <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-surface-2 p-3 text-[11px] leading-relaxed text-muted">
                {n.body}
              </pre>

              {n.error && <p className="mt-2 text-[11px] text-pink">{n.error}</p>}

              {n.status !== 'SENT' && (
                <form action={retryNotification} className="mt-3">
                  <input type="hidden" name="notificationId" value={n.id} />
                  <button className="btn-ghost rounded-lg px-3 py-1.5 text-xs">Retry</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
