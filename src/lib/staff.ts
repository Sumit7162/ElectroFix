import { headers } from 'next/headers'

/**
 * One shared password in front of the shop dashboard and the outbox, until
 * shops have their own accounts. The user name is ignored.
 *
 * Without STAFF_PASSWORD the pages stay open in development and are closed in
 * production, so a forgotten setting never exposes customers' phone numbers.
 */
export function staffAllowed(authorization: string | null): boolean {
  const password = process.env.STAFF_PASSWORD
  if (!password) return process.env.NODE_ENV !== 'production'
  if (!authorization?.startsWith('Basic ')) return false
  try {
    const bytes = Uint8Array.from(atob(authorization.slice(6)), (c) => c.charCodeAt(0))
    const given = new TextDecoder().decode(bytes)
    return given.slice(given.indexOf(':') + 1) === password
  } catch {
    return false
  }
}

/** For server actions: they can be called without opening the page first. */
export async function isStaff(): Promise<boolean> {
  return staffAllowed((await headers()).get('authorization'))
}
