import type { NotifyBackend, NotifyMessage, NotifySendResult } from './types'

/**
 * Meta's WhatsApp Cloud API, direct - no reseller in between.
 *
 *   WHATSAPP_PHONE_NUMBER_ID  the sender's phone number id from the dashboard
 *   WHATSAPP_TOKEN            a permanent system-user access token
 *   WHATSAPP_TEMPLATE         an approved template name (optional)
 *   WHATSAPP_TEMPLATE_LANG    template language, default en
 *
 * Meta only allows a free-form message inside the 24 hours after the shop last
 * messaged us. Outside that window a business-initiated message must use an
 * approved template, so WHATSAPP_TEMPLATE is the production path: the alert
 * body is passed as the template's first body variable.
 */
const VERSION = 'v21.0'

function creds() {
  return {
    phoneId: process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() ?? '',
    token: process.env.WHATSAPP_TOKEN?.trim() ?? '',
    template: process.env.WHATSAPP_TEMPLATE?.trim() ?? '',
    lang: process.env.WHATSAPP_TEMPLATE_LANG?.trim() || 'en',
  }
}

export const whatsappBackend: NotifyBackend = {
  name: 'whatsapp',

  available() {
    const c = creds()
    return Boolean(c.phoneId && c.token)
  },

  unavailableReason: () =>
    'WhatsApp Cloud API is selected but WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_TOKEN are not set in .env.',

  async send(msg: NotifyMessage): Promise<NotifySendResult> {
    const c = creds()
    // the Cloud API wants the number without the leading +
    const to = msg.toPhone.replace(/^\+/, '')

    const payload = c.template
      ? {
          messaging_product: 'whatsapp',
          to,
          type: 'template',
          template: {
            name: c.template,
            language: { code: c.lang },
            components: [
              { type: 'body', parameters: [{ type: 'text', text: msg.body }] },
            ],
          },
        }
      : {
          messaging_product: 'whatsapp',
          to,
          type: 'text',
          text: { preview_url: false, body: msg.body },
        }

    const res = await fetch(`https://graph.facebook.com/${VERSION}/${c.phoneId}/messages`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${c.token}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    const json = (await res.json().catch(() => null)) as {
      messages?: { id: string }[]
      error?: { message?: string }
    } | null

    if (!res.ok) {
      throw new Error(`WhatsApp ${res.status}: ${json?.error?.message ?? 'request failed'}`)
    }
    return { providerId: json?.messages?.[0]?.id ?? null }
  },
}
