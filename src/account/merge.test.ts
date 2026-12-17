import { expect, it } from 'vitest'
import { chest, claimQuest, complete, courseOf, daily, fresh, inCourse, loseHeart, parseProgress } from '../progress'
import { mergeProgress } from './merge'

const noon = new Date(2026, 2, 28, 12).getTime()
const lesson = (id: string, course = 'de-it') => ({
  course, id, mode: 'path' as const, correct: 5, attempts: 5,
  missed: [], reviewed: [id], seconds: 40,
})

it('rebases independent lessons, removals and settings on a shared starting point', () => {
  const start = complete(fresh(noon), lesson('a'), noon)
  const base = inCourse(start, 'de-it', c => ({ ...c, favorites: ['a'], mistakes: ['c'] }))
  const mine = complete(inCourse({
    ...base, settings: { ...base.settings, sound: false },
  }, 'de-it', c => ({ ...c, favorites: [] })), lesson('c'), noon)
  const theirs = complete(inCourse({
    ...base, settings: { ...base.settings, goal: 40 },
  }, 'de-it', c => ({ ...c, favorites: ['a', 'b'] })), { ...lesson('b'), missed: ['b'], attempts: 6 }, noon)

  const p = mergeProgress(base, mine, theirs)
  const c = courseOf(p)
  expect(parseProgress(p)).toEqual(p)
  expect(c.done.sort()).toEqual(['a', 'b', 'c'])
  expect(p.xp).toBe(55)
  expect(daily(p, noon)).toMatchObject({ xp: 55, lessons: 3, perfect: 2, correct: 15, seconds: 120 })
  expect(p.streak).toBe(1)
  expect(c.favorites).toEqual(['b'])
  expect(c.mistakes).toEqual(['b'])
  expect(Object.keys(c.review).sort()).toEqual(['a', 'b', 'c'])
  expect(p.settings).toMatchObject({ sound: false, goal: 40 })
})

it('merges progress in different courses and keeps the course this device switched to', () => {
  const base = fresh(noon)
  const mine = complete({ ...base, course: 'en-es' }, lesson('hola', 'en-es'), noon)
  const theirs = complete(base, lesson('a'), noon)
  const p = mergeProgress(base, mine, theirs)
  expect(p.course).toBe('en-es')
  expect(courseOf(p, 'en-es').done).toEqual(['hola'])
  expect(courseOf(p, 'de-it').done).toEqual(['a'])
  expect(p.gems).toBe(base.gems + 10)
})

it('keeps concurrent heart losses but pays each chest and quest just once', () => {
  const base = complete(fresh(noon), lesson('a'), noon)
  const both = claimQuest(chest(base, 'de-it', 'a'), 'perfect', noon)
  const p = mergeProgress(base, loseHeart(both, noon), loseHeart(both, noon + 1000))
  expect(p.gems).toBe(both.gems)
  expect(p.hearts).toBe(3)
  expect(p.recharge).toBe(noon + 30 * 60_000)
  expect(courseOf(p).chests).toEqual(['a'])
  expect(daily(p, noon).claimed).toEqual(['perfect'])
})

it('joins consecutive active days from different devices across a clock change', () => {
  const base = fresh(noon)
  const tomorrow = new Date(2026, 2, 29, 12).getTime()
  const mine = complete(base, lesson('a'), noon)
  const theirs = complete(base, lesson('b'), tomorrow)
  const p = mergeProgress(base, mine, theirs)
  expect(p).toMatchObject({ streak: 2, best: 2, lastDay: '2026-03-29' })
})

it('never charges gems for overlapping lessons unlocked by a placement assessment', () => {
  const base = fresh(noon)
  const mine = complete(base, { ...lesson('test'), mode: 'placement', skip: ['a', 'b'] }, noon)
  const theirs = complete(base, lesson('a'), noon)
  expect(mergeProgress(base, mine, theirs).gems).toBe(theirs.gems)
})
