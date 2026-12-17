import { z } from 'zod'

const count = z.int().nonnegative()
const ids = z.array(z.string().max(160)).max(4000)
const day = z.iso.date()
const courseId = z.string().regex(/^[a-z]{2}-[a-z]{2}$/)
const reminder = z.string().regex(/^$|^([01]\d|2[0-3]):[0-5]\d$/)
const toggles = { goal: count.min(1).max(500), sound: z.boolean(), autoSpeak: z.boolean(), mic: z.boolean(), reminder }
const review = z.record(z.string().max(160), z.object({ level: count.max(6), due: count }))
const courseState = z.object({ done: ids, mastered: ids, chests: ids, mistakes: ids, favorites: ids, review })
const shared = {
  name: z.string().trim().min(1).max(30), avatar: z.string().max(32),
  xp: count, gems: count, hearts: count.max(5), recharge: count, boost: count,
  streak: count, best: count, lastDay: day.nullable(), freezes: count.max(2), frozen: z.array(day),
  days: z.record(day, z.object({
    lessons: count, xp: count, correct: count, perfect: count, seconds: count, claimed: ids,
  })),
  badges: ids, league: count.max(4), week: day,
}
const schema = z.object({
  version: z.literal(2),
  /** The active course. Progress of every course is kept. */
  course: courseId,
  /** The welcome screen was completed. */
  welcomed: z.boolean(),
  settings: z.object({ ...toggles, theme: z.enum(['system', 'light', 'dark']) }),
  courses: z.record(courseId, courseState),
  ...shared,
})
// Version 1 had a single German → Italian course.
const legacy = z.object({
  version: z.literal(1), course: z.literal('de-it'), settings: z.object(toggles),
  ...courseState.shape, ...shared,
})
export type Progress = z.infer<typeof schema>
export type CourseProgress = z.infer<typeof courseState>
export type Update = (fn: (p: Progress) => Progress) => void
export type Mode = 'path' | 'practice' | 'legend' | 'placement' | 'timed' | 'talk'
export interface Result {
  course: string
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
  const current = schema.safeParse(data)
  if (current.success) return current.data
  const old = legacy.safeParse(data)
  if (!old.success) return null
  const { done, mastered, chests, mistakes, favorites, review, settings, version: _, ...rest } = old.data
  return {
    ...rest, version: 2, welcomed: true, settings: { ...settings, theme: 'system' },
    courses: { 'de-it': { done, mastered, chests, mistakes, favorites, review } },
  }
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
export function fresh(now = Date.now(), course = 'de-it'): Progress {
  return {
    version: 2, course, welcomed: false, name: 'Gast', avatar: 'fox',
    settings: { goal: 30, sound: true, autoSpeak: true, mic: true, reminder: '', theme: 'system' },
    xp: 0, gems: 150, hearts: 5, recharge: 0, boost: 0, streak: 0, best: 0,
    lastDay: null, freezes: 0, days: {}, frozen: [], courses: {}, badges: [], league: 0, week: monday(now),
  }
}
const blank: CourseProgress = { done: [], mastered: [], chests: [], mistakes: [], favorites: [], review: {} }
/** Progress in one course (the active one by default). */
export function courseOf(p: Progress, course = p.course): CourseProgress {
  return p.courses[course] ?? blank
}
export function inCourse(p: Progress, course: string, fn: (c: CourseProgress) => CourseProgress): Progress {
  const before = courseOf(p, course)
  const after = fn(before)
  return after === before ? p : { ...p, courses: { ...p.courses, [course]: after } }
}
export function daily(p: Progress, now = Date.now()) {
  return p.days[dateKey(now)] ?? { lessons: 0, xp: 0, correct: 0, perfect: 0, seconds: 0, claimed: [] }
}
export const promoteAt = [100, 160, 220, 300, 400]

/** Calendar days of activity kept in progress. */
export const keptDays = 400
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
  // Streaks, leagues and monthly badges only look back a few weeks; the server limits the size.
  const oldest = dateKey(now, -keptDays)
  if (Object.keys(p.days).some(day => day < oldest) || p.frozen.some(day => day < oldest)) {
    p = {
      ...p, days: Object.fromEntries(Object.entries(p.days).filter(([day]) => day >= oldest)),
      frozen: p.frozen.filter(day => day >= oldest),
    }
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
  const c = courseOf(p, r.course)
  const today = dateKey(now)
  const d = daily(p, now)
  const perfect = r.correct === r.attempts && r.attempts > 0
  const passed = r.passed !== false
  const isNew = r.mode === 'path' && !c.done.includes(r.id)
  const base = !passed ? 0 : isNew ? 15 : r.mode === 'legend' || r.mode === 'placement' ? 25 : 10
  const xp = (base + (passed && perfect ? 5 : 0)) * (p.boost > now ? 2 : 1)
  const streak = p.streak + Number(p.lastDay !== today && passed)
  const review = { ...c.review }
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
    days, badges, hearts, recharge: hearts === 5 ? 0 : p.recharge,
    courses: { ...p.courses, [r.course]: {
      ...c, review,
      done: passed ? add(c.done, isNew ? [r.id] : r.skip ?? []) : c.done,
      mastered: passed && r.mode === 'legend' ? add(c.mastered, [r.id]) : c.mastered,
      mistakes: add(c.mistakes.filter(id => !r.reviewed.includes(id)), r.missed),
    } },
  }
}
/** Keep a missed exercise or word for practice, without granting XP. */
export function rememberMiss(p: Progress, course: string, key: string): Progress {
  return inCourse(p, course, c => c.mistakes.includes(key) ? c : { ...c, mistakes: [...c.mistakes, key] })
}
export function toggleFavorite(p: Progress, course: string, phrase: string): Progress {
  return inCourse(p, course, c => ({
    ...c, favorites: c.favorites.includes(phrase) ? c.favorites.filter(f => f !== phrase) : [...c.favorites, phrase],
  }))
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
export function chest(p: Progress, course: string, unit: string): Progress {
  if (courseOf(p, course).chests.includes(unit)) return p
  return { ...inCourse(p, course, c => ({ ...c, chests: [...c.chests, unit] })), gems: p.gems + 25 }
}
export const quests = [
  { id: 'xp', target: 30, reward: 10, icon: 'bolt' },
  { id: 'lessons', target: 2, reward: 15, icon: 'target' },
  { id: 'perfect', target: 1, reward: 20, icon: 'medal' },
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
