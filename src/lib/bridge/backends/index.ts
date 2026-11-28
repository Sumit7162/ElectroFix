import { apiBackend } from './api'
import { localBackend } from './local'
import type { BackendName, BridgeBackend } from './types'

/**
 * One interface, three backends. Swap with BRIDGE_BACKEND in .env:
 *   local -> the Claude Code CLI on this machine, no API key  (development)
 *   api   -> the Anthropic API with a key                     (production)
 *   off   -> no detection at all, manual picker only
 */
export function selectedBackendName(): BackendName {
  const raw = (process.env.BRIDGE_BACKEND ?? '').trim().toLowerCase()
  if (raw === 'local' || raw === 'api' || raw === 'off') return raw
  // nothing configured: use a key if one exists, otherwise stay off
  return apiBackend.available() ? 'api' : 'off'
}

export function getBackend(): BridgeBackend | null {
  switch (selectedBackendName()) {
    case 'api':
      return apiBackend
    case 'local':
      return localBackend
    default:
      return null
  }
}

export type { BridgeBackend, BridgeRequest, BridgeResponse, BackendName } from './types'
