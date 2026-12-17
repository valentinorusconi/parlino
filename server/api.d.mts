import type { IncomingMessage, ServerResponse } from 'node:http'

/** Options of `createApi`, also accepted by `createParlinoServer`. */
export interface ApiOptions {
  /** SQLite file or `':memory:'`. Default: `DB_PATH`, else `data/parlino.sqlite` in the project. */
  dbPath?: string
  /** Clock in milliseconds, also used by the reminder scheduler. */
  now?: () => number
  /** Expect HTTPS origins and set `__Host-` cookies. Default: `SECURE_COOKIES=1`. */
  secureCookies?: boolean
  /**
   * Number of reverse proxies that append to `X-Forwarded-For`; rate limits use the address
   * that many entries from the right. `true` means 1. Default: `TRUST_PROXY`, else 0.
   */
  trustProxy?: boolean | number | string
  /** Default: `REGISTRATION`, else `'open'`. */
  registration?: 'open' | 'closed'
  /** Accounts the instance accepts. Default: `MAX_USERS`, else 1000. */
  maxUsers?: number | string
  /** VAPID `sub` claim. Default: `VAPID_SUBJECT`, else `https://` + the subscribe request's Host. */
  vapidSubject?: string
  /** Sends the push requests. Default: the global `fetch`. */
  fetch?: (url: string, init: RequestInit) => Promise<Response>
  /** Allowed push service hosts; subdomains are included. */
  pushHosts?: readonly string[]
  /** Scheduler period in milliseconds; 0 disables the timer. Default: 60 000. */
  reminderInterval?: number
  /** Newest reports to keep. Default: 50 000. */
  maxReports?: number
  /** Default: 10 000. */
  maxSubscriptions?: number
  /** Operational messages: reminder summaries and unexpected errors. Default: `console.log`. */
  log?: (message: string) => void
  /** Test hook: waits before a password check after repeated failures. */
  sleep?: (ms: number) => Promise<unknown>
  /** Test hook: the password key derivation (default salted scrypt). */
  hashPassword?: (password: string, salt: Uint8Array) => Promise<Uint8Array>
}

export interface Api {
  (req: IncomingMessage, res: ServerResponse, next: () => void): Promise<void>
  /** Stops the reminder scheduler and closes the database. Safe to call twice. */
  close(): void
  /** Runs one reminder pass now. */
  remind(): Promise<void>
}

/** Default database file, `data/parlino.sqlite` in the project. */
export const defaultDbPath: string

export function createApi(options?: ApiOptions): Api
