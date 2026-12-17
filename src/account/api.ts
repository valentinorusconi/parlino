import { preferredUi } from '../lang'
import { fresh, parseProgress } from '../progress'

/** `message` is a code from the `errors` messages, or a localised server message. */
export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

let language: string = preferredUi()
/** The server answers in the interface language. */
export function setApiLanguage(lang: string) {
  language = lang
}

export async function api<T>(path: string, body?: object, method = body ? 'POST' : 'GET'): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method, mode: 'same-origin', credentials: 'same-origin', cache: 'no-store',
      headers: { 'Accept-Language': language, ...body && { 'Content-Type': 'application/json' } },
      body: JSON.stringify(body), signal: AbortSignal.timeout?.(12_000),
    })
  } catch {
    throw new ApiError(0, 'offline')
  }
  const data = await response.json().catch(() => {
    throw new ApiError(response.status, 'response')
  })
  if (!response.ok) {
    throw new ApiError(response.status, typeof data?.error === 'string' && data.error ? data.error : 'request')
  }
  return data
}

export async function readAccount(path = '/api/me', body?: { username: string, password: string }) {
  const data = await api<{ user: { username: string } | null, progress: unknown, revision: number }>(path, body)
  if (!body && data?.user === null) return null
  const username = data?.user?.username
  if (typeof username !== 'string' || !/^[A-Za-z0-9_]{3,24}$/.test(username) ||
      (body && body.username.toLowerCase() !== username.toLowerCase())) {
    throw new Error('account')
  }
  const p = data.progress === null ? { ...fresh(), name: username } : parseProgress(data.progress)
  if (!p || !Number.isSafeInteger(data.revision) || data.revision < 0) {
    throw new Error('progress')
  }
  return { username, p, revision: data.revision }
}

// All tabs share the session cookie. Keep a verified read + write together, even
// when a second tab is trying to sign in or out at the same time.
export async function withSession<T>(run: () => Promise<T>): Promise<T> {
  const locks = globalThis.navigator?.locks
  return locks ? await locks.request('parlino:session', run) : run()
}
