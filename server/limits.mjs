import { isIP } from 'node:net'

/**
 * Counts events per key in fixed windows that start with each key's first event.
 * The table is bounded: when it is full, the oldest entry makes room, so a flood
 * of new keys weakens the limit instead of rejecting every new client.
 */
export function createLimiter({ max, window, size = 10_000 }) {
  // Insertion order is also expiry order, because every window has the same length.
  const entries = new Map()
  function current(key, time) {
    for (const [oldest, entry] of entries) {
      if (entry.reset > time) break
      entries.delete(oldest)
    }
    const entry = entries.get(key)
    if (entry && entry.reset <= time) {
      entries.delete(key)
      return undefined
    }
    return entry
  }
  return {
    /** Seconds until `key` may act again, or 0. Does not count an event. */
    wait(key, time) {
      const entry = current(key, time)
      return entry && entry.count >= max ? Math.ceil((entry.reset - time) / 1000) : 0
    },
    /** Counts an event unless the limit is reached; returns the seconds to wait, or 0. */
    hit(key, time) {
      let entry = current(key, time)
      if (!entry) {
        if (entries.size >= size) entries.delete(entries.keys().next().value)
        entry = { count: 0, reset: time + window }
        entries.set(key, entry)
      }
      if (entry.count >= max) return Math.ceil((entry.reset - time) / 1000)
      entry.count++
      return 0
    },
  }
}

function expandIPv6(ip) {
  let text = ip.toLowerCase()
  const ipv4 = /(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(text)
  if (ipv4) {
    const [a, b, c, d] = ipv4.slice(1).map(Number)
    text = `${text.slice(0, ipv4.index)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`
  }
  const [head, tail] = text.split('::')
  const groups = part => part ? part.split(':').map(group => parseInt(group, 16)) : []
  const left = groups(head)
  const right = tail === undefined ? [] : groups(tail)
  return [...left, ...new Array(8 - left.length - right.length).fill(0), ...right]
}

/**
 * The rate-limit key of an address: IPv4 as is, also when written as `::ffff:a.b.c.d`,
 * and IPv6 by its /64 prefix, the block a single customer usually gets.
 */
export function addressKey(address) {
  const ip = typeof address === 'string' ? address.split('%', 1)[0] : ''
  const version = isIP(ip)
  if (version === 4) return ip
  if (version !== 6) return 'unknown'
  const groups = expandIPv6(ip)
  if (groups.slice(0, 5).every(group => group === 0) && groups[5] === 0xffff) {
    return [groups[6] >> 8, groups[6] & 255, groups[7] >> 8, groups[7] & 255].join('.')
  }
  return `${groups.slice(0, 4).map(group => group.toString(16)).join(':')}::/64`
}

/**
 * The socket peer or, behind `hops` trusted proxies that each append the address they
 * received the request from to X-Forwarded-For, the entry that many places from the
 * right. With fewer entries, the left-most one: the proxies replaced the header.
 */
export function clientAddress(req, hops) {
  if (hops > 0) {
    const forwarded = req.headers['x-forwarded-for']?.split(',').map(part => part.trim())
    const candidate = forwarded?.[Math.max(forwarded.length - hops, 0)]
    if (candidate && isIP(candidate)) return candidate
  }
  return req.socket.remoteAddress
}

/**
 * Slows down password guessing per account name, whether or not the account exists:
 * from the third wrong password within 15 minutes, every further check for that
 * name waits 0.5, 1, 2, 4, 8 and then 10 seconds. Nobody is locked out.
 */
export function createFailureDelays({ now, sleep, size = 10_000 }) {
  const entries = new Map()
  const keyOf = username => username.toLowerCase()
  function delay(username) {
    const entry = entries.get(keyOf(username))
    if (!entry || entry.expires <= now() || entry.count < 3) return 0
    return Math.min(500 * 2 ** (entry.count - 3), 10_000)
  }
  return {
    delay,
    async wait(username) {
      const ms = delay(username)
      if (ms) await sleep(ms)
    },
    failed(username) {
      const key = keyOf(username)
      const entry = entries.get(key)
      const count = entry && entry.expires > now() ? entry.count + 1 : 1
      entries.delete(key)
      if (entries.size >= size) entries.delete(entries.keys().next().value)
      entries.set(key, { count, expires: now() + 15 * 60_000 })
    },
    succeeded(username) {
      entries.delete(keyOf(username))
    },
  }
}
