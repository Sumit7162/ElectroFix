import type { NotifyBackend, NotifyMessage, NotifySendResult } from './types'

/**
 * Twilio, over the plain REST API - deliberately no SDK, so adding a provider
 * does not add a dependency.
 *
 *   TWILIO_ACCOUNT_SID   ACxxxxxxxx
 *   TWILIO_AUTH_TOKEN    the auth token
 *   TWILIO_FROM          +15551234567        (used for SMS)
 *   TWILIO_WHATSAPP_FROM whatsapp:+14155238886  (the sandbox or your sender)
 *
 * Note on WhatsApp: outside a 24-hour window opened by the shop messaging you
 * first, Twilio will only deliver a pre-approved template. A shop that has
 * never replied will not receive a free-form alert - that is Meta's rule, not
 * ours. The sandbox sidesteps it for testing only.
 */
const API = 'https://api.twilio.com/2010-04-01'

function creds() {
  return {
    sid: process.env.TWILIO_ACCOUNT_SID?.trim() ?? '',
    token: process.env.TWILIO_AUTH_TOKEN?.trim() ?? '',
    sms: process.env.TWILIO_FROM?.trim() ?? '',
    wa: process.env.TWILIO_WHATSAPP_FROM?.trim() ?? '',
  }
}

export const twilioBackend: NotifyBackend = {
  name: 'twilio',

  available() {
    const c = creds()
    return Boolean(c.sid && c.token && (c.sms || c.wa))
  },

  unavailableReason: () =>
    'Twilio is selected but TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and a sender number are not all set in .env.',

  async send(msg: NotifyMessage): Promise<NotifySendResult> {
    const c = creds()
    const useWhatsApp = msg.channel === 'WHATSAPP' && Boolean(c.wa)
    const from = useWhatsApp ? c.wa : c.sms
    if (!from) throw new Error(`No Twilio sender configured for ${msg.channel}`)

    const to = useWhatsApp ? `whatsapp:${msg.toPhone}` : msg.toPhone

    const body = new URLSearchParams({ To: to, From: from, Body: msg.body })
    const res = await fetch(`${API}/Accounts/${c.sid}/Messages.json`, {
      method: 'POST',
      headers: {
        authorization: 'Basic ' + Buffer.from(`${c.sid}:${c.token}`).toString('base64'),
        'content-type': 'application/x-www-form-urlencoded',
      },
      body,
    })

    const json = (await res.json().catch(() => null)) as { sid?: string; message?: string } | null
    if (!res.ok) {
      throw new Error(`Twilio ${res.status}: ${json?.message ?? 'request failed'}`)
    }
    return { providerId: json?.sid ?? null }
  },
}
