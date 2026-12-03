import { getNotifyBackend, selectedNotifyBackendName } from './backends'

export function notifyEnabled(): boolean {
  const backend = getNotifyBackend()
  return Boolean(backend?.available())
}

/** Shown on /outbox so it is always obvious what is actually running. */
export function notifyStatus(): { on: boolean; backend: string; message: string } {
  const name = selectedNotifyBackendName()
  const backend = getNotifyBackend()

  if (!backend) {
    return {
      on: false,
      backend: 'off',
      message:
        'Shop alerts are off. Set NOTIFY_BACKEND=outbox in .env to run the whole flow on this machine with no provider account.',
    }
  }
  if (!backend.available()) {
    return { on: false, backend: name, message: backend.unavailableReason() }
  }

  const message =
    name === 'outbox'
      ? 'Development notifier: nothing is actually sent. Every message a shop would have received is listed below.'
      : name === 'twilio'
        ? 'Live through Twilio. Messages below were handed to the provider.'
        : 'Live through the WhatsApp Cloud API. Messages below were handed to Meta.'

  return { on: true, backend: name, message }
}

/** Where a shop should land when it taps the link in an alert. */
export function appUrl(path = ''): string {
  const base = (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')
  return base + path
}
