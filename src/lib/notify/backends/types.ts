export type NotifyChannelName = 'WHATSAPP' | 'SMS'

export type NotifyMessage = {
  toPhone: string
  body: string
  channel: NotifyChannelName
}

/** What a backend hands back once it has accepted the message. */
export type NotifySendResult = {
  /** the provider's own id, so a later delivery report can be matched up */
  providerId: string | null
}

export type NotifyBackendName = 'outbox' | 'twilio' | 'whatsapp' | 'off'

export interface NotifyBackend {
  name: NotifyBackendName
  available(): boolean
  /** why it is unavailable, shown on the outbox screen */
  unavailableReason(): string
  send(msg: NotifyMessage): Promise<NotifySendResult>
}

/**
 * Providers reject anything that is not E.164. Indian shop numbers are often
 * stored as "9876543210" or "098765 43210", so a bare 10-digit number gets the
 * default country code rather than being dropped.
 */
export function toE164(raw: string, defaultCc = '91'): string | null {
  const trimmed = raw.trim()
  const hadPlus = trimmed.startsWith('+')
  let digits = trimmed.replace(/\D/g, '')
  if (!digits) return null

  if (hadPlus) return '+' + digits

  // 0-prefixed trunk form: 09876543210
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1)
  // already carries the country code: 919876543210
  if (digits.length > 10 && digits.startsWith(defaultCc)) return '+' + digits
  if (digits.length === 10) return '+' + defaultCc + digits
  if (digits.length < 8) return null
  return '+' + digits
}
