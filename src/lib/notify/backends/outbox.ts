import type { NotifyBackend, NotifyMessage, NotifySendResult } from './types'

/**
 * The development notifier. Nothing leaves this machine: the message is
 * written to the Notification table by the dispatcher and echoed to the
 * server log, and /outbox shows exactly what a shop would have received.
 *
 * This exists so the whole Phase 3 flow - matching, fan-out, dedupe, retry,
 * status - can be built and demoed before anyone pays for a Twilio or Meta
 * account. Switch NOTIFY_BACKEND when a real account exists.
 */
export const outboxBackend: NotifyBackend = {
  name: 'outbox',

  available: () => true,

  unavailableReason: () => '',

  async send(msg: NotifyMessage): Promise<NotifySendResult> {
    console.log(
      `[notify:outbox] ${msg.channel} -> ${msg.toPhone}\n${msg.body.replace(/^/gm, '  | ')}`,
    )
    return { providerId: null }
  },
}
