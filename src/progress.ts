import { z } from 'zod'

const count = z.int().nonnegative()
const ids = z.array(z.string().max(128)).max(4000)
const day = z.iso.date()
const settings = z.object({
  goal: count.min(1).max(500),
  sound: z.boolean(), autoSpeak: z.boolean(), mic: z.boolean(),
  reminder: z.string().regex(/^$|^([01]\d|2[0-3]):[0-5]\d$/),
})
const schema = z.object({
  version: z.literal(1), course: z.literal('de-it'),
  name: z.string().trim().min(1).max(30), avatar: z.string().max(32), settings,
  xp: count, gems: count, hearts: count.max(5), recharge: count, boost: count,
  streak: count, best: count, lastDay: day.nullable(), freezes: count.max(2), frozen: z.array(day),
  days: z.record(day, z.object({
    lessons: count, xp: count, correct: count, perfect: count, seconds: count, claimed: ids,
  })),
  done: ids, mastered: ids, chests: ids, mistakes: ids, favorites: ids,
  review: z.record(z.string().max(128), z.object({ level: count.max(6), due: count })),
  badges: ids, league: count.max(4), week: day,
})
export type Progress = z.infer<typeof schema>
export type Update = (fn: (p: Progress) => Progress) => void
export type Mode = 'path' | 'practice' | 'legend' | 'placement' | 'timed' | 'talk'
export interface Result {
  id: string
  mode: Mode
  correct: number
  attempts: number
  seconds: number
  missed: string[]
  reviewed: string[]
  passed?: boolean
  skip?: string[]
}
export function parseProgress(data: unknown): Progress | null {
  return schema.safeParse(data).data ?? null
}

const minute = 60_000
const interval = 30 * minute
const pad = (n: number) => String(n).padStart(2, '0')
export function dateKey(now = Date.now(), offset = 0) {
  const date = new Date(now)
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
export function monday(now = Date.now()) {
  return dateKey(now, -(new Date(now).getDay() + 6) % 7)
}
export function weekly(p: Progress, start = monday()) {
  const end = dateKey(new Date(`${start}T12:00:00`).getTime(), 7)
  return Object.entries(p.days).reduce((sum, [key, d]) =>
    key >= start && key < end ? sum + d.xp : sum, 0)
}
export function fresh(now = Date.now()): Progress {
  return {
    version: 1, course: 'de-it', name: 'Gast', avatar: 'fox',
    settings: { goal: 30, sound: true, autoSpeak: true, mic: true, reminder: '' },
    xp: 0, gems: 150, hearts: 5, recharge: 0, boost: 0, streak: 0, best: 0,
    lastDay: null, freezes: 0, days: {}, frozen: [], done: [], mastered: [],
    chests: [], mistakes: [], favorites: [], review: {}, badges: [], league: 0, week: monday(now),
  }
}
export function daily(p: Progress, now = Date.now()) {
  return p.days[dateKey(now)] ?? { lessons: 0, xp: 0, correct: 0, perfect: 0, seconds: 0, claimed: [] }
}
export const leagues = ['Bronze', 'Silber', 'Gold', 'Smaragd', 'Diamant']
export const promoteAt = [100, 160, 220, 300, 400]

export function refresh(p: Progress, now = Date.now()): Progress {
  if (p.hearts < 5 && now >= p.recharge) {
    const earned = Math.floor((now - p.recharge) / interval) + 1
    const hearts = Math.min(5, p.hearts + earned)
    p = { ...p, hearts, recharge: hearts === 5 ? 0 : p.recharge + earned * interval }
  }
  if (p.streak && p.lastDay && p.lastDay < dateKey(now, -1)) {
    // UTC day numbers only measure the distance between two local calendar dates.
    const gap = (Date.parse(dateKey(now, -1)) - Date.parse(p.lastDay)) / 86_400_000
    if (gap > p.freezes) p = { ...p, streak: 0, lastDay: null }
    else p = {
      ...p, freezes: p.freezes - gap, lastDay: dateKey(now, -1),
      frozen: p.frozen.concat(Array.from({ length: gap }, (_, i) => dateKey(now, -i - 1))),
    }
  }
  if (p.week < monday(now)) {
    const score = weekly(p, p.week)
    const change = score >= promoteAt[p.league] ? 1 : score < 30 ? -1 : 0
    p = { ...p, week: monday(now), league: Math.max(0, Math.min(4, p.league + change)) }
  }
  return p
}
export function loseHeart(p: Progress, now = Date.now()): Progress {
  return { ...p, hearts: Math.max(p.hearts - 1, 0), recharge: p.recharge || now + interval }
}
const add = (a: string[], b: string[]) => [...new Set([...a, ...b])]
const reviewDays = [0, 1, 3, 7, 14, 30, 60]
export function complete(before: Progress, r: Result, now = Date.now()): Progress {
  const p = refresh(before, now)
  const today = dateKey(now)
  const d = daily(p, now)
  const perfect = r.correct === r.attempts && r.attempts > 0
  const passed = r.passed !== false
  const isNew = r.mode === 'path' && !p.done.includes(r.id)
  const base = !passed ? 0 : isNew ? 15 : r.mode === 'legend' || r.mode === 'placement' ? 25 : 10
  const xp = (base + (passed && perfect ? 5 : 0)) * (p.boost > now ? 2 : 1)
  const streak = p.streak + Number(p.lastDay !== today && passed)
  const review = { ...p.review }
  for (const id of r.reviewed) {
    const level = r.missed.includes(id) ? 0 : Math.min(6, (review[id]?.level ?? 0) + 1)
    review[id] = { level, due: now + reviewDays[level] * 86_400_000 }
  }
  const days = { ...p.days, [today]: {
    ...d, xp: d.xp + xp, lessons: d.lessons + Number(passed),
    correct: d.correct + r.correct, perfect: d.perfect + Number(perfect && passed), seconds: d.seconds + r.seconds,
  } }
  const hearts = Math.min(5, p.hearts + Number(passed && r.mode === 'practice'))
  const badges = [...p.badges]
  const month = today.slice(0, 7)
  if (!badges.includes(month) && monthlyQuests({ ...p, days }, now) >= 20) badges.push(month)
  return {
    ...p, xp: p.xp + xp, gems: p.gems + (passed && isNew ? 5 : 0),
    streak, best: Math.max(p.best, streak), lastDay: passed ? today : p.lastDay,
    days, review, badges, hearts, recharge: hearts === 5 ? 0 : p.recharge,
    done: passed ? add(p.done, isNew ? [r.id] : r.skip ?? []) : p.done,
    mastered: passed && r.mode === 'legend' ? add(p.mastered, [r.id]) : p.mastered,
    mistakes: add(p.mistakes.filter(id => !r.reviewed.includes(id)), r.missed),
  }
}

export const prices = { freeze: 50, refill: 30, boost: 75 }
export type Item = keyof typeof prices
export function buy(p: Progress, item: Item, now = Date.now()): Progress {
  const gems = p.gems - prices[item]
  if (gems < 0) return p
  if (item === 'freeze' && p.freezes < 2) return { ...p, gems, freezes: p.freezes + 1 }
  if (item === 'refill' && p.hearts < 5) return { ...p, gems, hearts: 5, recharge: 0 }
  if (item === 'boost' && p.boost <= now) return { ...p, gems, boost: now + 15 * minute }
  return p
}
export function chest(p: Progress, id: string): Progress {
  if (p.chests.includes(id)) return p
  return { ...p, chests: [...p.chests, id], gems: p.gems + 25 }
}
export const quests = [
  { id: 'xp', label: 'Sammle 30 XP', target: 30, reward: 10, icon: 'bolt' },
  { id: 'lessons', label: 'Schließe 2 Lektionen ab', target: 2, reward: 15, icon: 'target' },
  { id: 'perfect', label: 'Schaffe 1 perfekte Lektion', target: 1, reward: 20, icon: 'medal' },
] as const
export function monthlyQuests(p: Progress, now = Date.now()) {
  return Object.entries(p.days).filter(([day]) => day.startsWith(dateKey(now).slice(0, 7)))
    .reduce((sum, [, d]) => sum + quests.filter(q => d[q.id] >= q.target).length, 0)
}
export function claimQuest(p: Progress, id: string, now = Date.now()): Progress {
  const q = quests.find(q => q.id === id)
  const d = daily(p, now)
  if (!q || d[q.id] < q.target || d.claimed.includes(id)) return p
  return {
    ...p, gems: p.gems + q.reward,
    days: { ...p.days, [dateKey(now)]: { ...d, claimed: [...d.claimed, id] } },
  }
}
