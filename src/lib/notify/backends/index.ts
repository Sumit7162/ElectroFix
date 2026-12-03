import { outboxBackend } from './outbox'
import { twilioBackend } from './twilio'
import { whatsappBackend } from './whatsapp'
import type { NotifyBackend, NotifyBackendName } from './types'

/**
 * One interface, three senders plus off. Swap with NOTIFY_BACKEND in .env:
 *   outbox   -> nothing leaves the machine, every message lands in /outbox  (development)
 *   twilio   -> Twilio WhatsApp or SMS                                      (production)
 *   whatsapp -> Meta WhatsApp Cloud API, direct                             (production)
 *   off      -> no alerts at all
 *
 * The same shape as the Claude Bridge, on purpose: a feature that needs a paid
 * account should still be fully buildable and demoable without one.
 */
export function selectedNotifyBackendName(): NotifyBackendName {
  const raw = (process.env.NOTIFY_BACKEND ?? '').trim().toLowerCase()
  if (raw === 'outbox' || raw === 'twilio' || raw === 'whatsapp' || raw === 'off') return raw
  // nothing configured: use a real provider if its keys happen to exist,
  // otherwise fall back to the outbox rather than silently sending nothing
  if (twilioBackend.available()) return 'twilio'
  if (whatsappBackend.available()) return 'whatsapp'
  return 'outbox'
}

export function getNotifyBackend(): NotifyBackend | null {
  switch (selectedNotifyBackendName()) {
    case 'twilio':
      return twilioBackend
    case 'whatsapp':
      return whatsappBackend
    case 'outbox':
      return outboxBackend
    default:
      return null
  }
}

export type { NotifyBackend, NotifyBackendName, NotifyMessage, NotifySendResult } from './types'
export { toE164 } from './types'
