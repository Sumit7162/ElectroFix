import { getBackend, selectedBackendName } from './backends'

/** Confidence below this is never auto-accepted - the customer confirms. */
export const CONFIDENCE_THRESHOLD = 0.8

export function bridgeEnabled(): boolean {
  const backend = getBackend()
  return Boolean(backend?.available())
}

/** Shown on the upload screen so it is always obvious what is running. */
export function bridgeStatus(): { on: boolean; backend: string; message: string } {
  const name = selectedBackendName()
  const backend = getBackend()

  if (!backend) {
    return {
      on: false,
      backend: 'off',
      message:
        process.env.NODE_ENV === 'production'
          ? 'Photo reading is not available yet. Pick your device and the problem below.'
          : 'Photo detection is off. Set BRIDGE_BACKEND=local in .env to use the Claude Code already installed on this machine, or add an ANTHROPIC_API_KEY.',
    }
  }
  if (!backend.available()) {
    return { on: false, backend: name, message: backend.unavailableReason() }
  }
  return {
    on: true,
    backend: name,
    message:
      name === 'local'
        ? 'Running through the Claude Code session on this machine - no API key, development use only.'
        : 'Running through the Anthropic API.',
  }
}
