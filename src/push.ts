import { api } from './account'
import { ApiError } from './account/api'
import { dateKey } from './progress'

// Daily reminders as push notifications through the optional server.
// The service worker shows the text saved by offline.ts savePrefs().

export function pushSupport(): 'yes' | 'install' | 'no' {
  if (typeof window === 'undefined' || !import.meta.env.PROD) return 'no'
  if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) return 'yes'
  // iOS offers push only to web apps added to the Home Screen.
  return /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'install' : 'no'
}

async function subscription() {
  if (pushSupport() !== 'yes') return null
  const registration = await navigator.serviceWorker.getRegistration()
  return await registration?.pushManager.getSubscription() ?? null
}

export async function pushEnabled() {
  return !!await subscription().catch(() => null) && Notification.permission === 'granted'
}

function bytes(base64: string) {
  const text = atob(base64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - base64.length % 4) % 4))
  return Uint8Array.from(text, c => c.charCodeAt(0))
}

let serverKey: Promise<string> | undefined
/**
 * Fetch the server's key for reminders ahead of time, e.g. when the reminder setting
 * appears: some browsers only show the permission prompt right after a click.
 */
export function preparePush() {
  if (pushSupport() !== 'yes') return
  serverKey ??= api<{ key: string }>('/api/push').then(({ key }) => key)
  serverKey.catch(() => { serverKey = undefined })
}

/** Ask for permission if needed and (re)register the daily reminder. */
export async function enablePush(time: string, lang: string) {
  if (pushSupport() !== 'yes') throw new Error('unsupported')
  preparePush()
  // Without the server (a static deployment) a granted permission could never be used.
  const key = await serverKey!.catch(error => {
    throw error instanceof ApiError && error.status === 0 ? error : new Error('unsupported')
  })
  if (await Notification.requestPermission() !== 'granted') throw new Error('blocked')
  const registration = await navigator.serviceWorker.ready
  const server = bytes(key)
  let sub = await registration.pushManager.getSubscription()
  // A subscription for a different server key (e.g. a restored database) can't receive reminders.
  const current = sub?.options.applicationServerKey
  if (sub && (!current || new Uint8Array(current).join() !== server.join())) {
    await sub.unsubscribe()
    sub = null
  }
  sub ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: server })
  await api('/api/push/subscribe', {
    subscription: sub.toJSON(), time, zone: Intl.DateTimeFormat().resolvedOptions().timeZone, lang,
  })
}

export async function disablePush() {
  const sub = await subscription()
  if (!sub) return
  await api('/api/push/unsubscribe', { endpoint: sub.endpoint }).catch(() => {})
  await sub.unsubscribe()
}

/** Keep the time and language of an existing reminder up to date. */
export async function updatePush(time: string, lang: string) {
  if (!await pushEnabled()) return
  if (!time) return disablePush()
  await enablePush(time, lang)
}

/** No reminder is needed today. */
export function markPracticed() {
  void subscription().then(sub => sub && api('/api/push/practiced', { endpoint: sub.endpoint, day: dateKey() }))
    .catch(() => {})
}
