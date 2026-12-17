import { describe, expect, it } from 'vitest'
import {
  buy, chest, claimQuest, complete, courseOf, daily, fresh, loseHeart, parseProgress, refresh, rememberMiss, toggleFavorite,
} from './progress'

const noon = new Date(2026, 2, 28, 12).getTime()
const first = {
  course: 'de-it', id: 'lesson-a', mode: 'path' as const, correct: 5, attempts: 5,
  missed: [], reviewed: ['lesson-a:0'], seconds: 40,
}

describe('the learning loop', () => {
  it('tracks mastery separately from repeats and guards one-time rewards', () => {
    const p = complete(fresh(noon), first, noon)
    expect(courseOf(p).done).toEqual(['lesson-a'])
    const twice = complete(p, first, noon)
    expect(courseOf(twice).done).toEqual(courseOf(p).done)
    expect(twice.xp).toBeGreaterThan(p.xp)
    expect(twice.streak).toBe(1)
    expect(daily(twice, noon).lessons).toBe(2)
    const claimed = claimQuest(twice, 'lessons', noon)
    expect(claimed.gems).toBeGreaterThan(twice.gems)
    expect(claimQuest(claimed, 'lessons', noon)).toEqual(claimed)
    const opened = chest(claimed, 'de-it', 'unit-1')
    expect(opened.gems).toBe(claimed.gems + 25)
    expect(chest(opened, 'de-it', 'unit-1')).toEqual(opened)
  })
  it('keeps mistakes for practice and increases the review interval after successful recall', () => {
    const p = complete(fresh(noon), { ...first, missed: first.reviewed, attempts: 6 }, noon)
    expect(courseOf(p).mistakes).toEqual(first.reviewed)
    const q = complete(p, { ...first, mode: 'practice' }, noon)
    expect(courseOf(q).mistakes).toEqual([])
    expect(courseOf(q).review['lesson-a:0'].due).toBeGreaterThan(courseOf(p).review['lesson-a:0'].due)
  })
  it('keeps each course separate while XP, streak and gems are shared', () => {
    const italian = complete(fresh(noon), first, noon)
    const both = complete({ ...italian, course: 'en-es' }, { ...first, course: 'en-es' }, noon)
    expect(courseOf(both, 'de-it').done).toEqual(['lesson-a'])
    expect(courseOf(both, 'en-es').done).toEqual(['lesson-a'])
    expect(both.streak).toBe(1)
    expect(both.xp).toBe(italian.xp * 2)
    const missed = rememberMiss(toggleFavorite(both, 'en-es', 'hola'), 'en-es', 'word:hola')
    expect(courseOf(missed, 'en-es')).toMatchObject({ favorites: ['hola'], mistakes: ['word:hola'] })
    expect(courseOf(missed, 'de-it').favorites).toEqual([])
    expect(toggleFavorite(missed, 'en-es', 'hola').courses['en-es'].favorites).toEqual([])
  })
  it('protects a missed calendar day with one freeze, even across daylight saving', () => {
    const p = buy(complete(fresh(noon), first, noon), 'freeze', noon)
    const monday = new Date(2026, 2, 30, 1).getTime()
    const saved = refresh(p, monday)
    expect(saved.freezes).toBe(0)
    expect(refresh(saved, monday)).toEqual(saved)
    expect(complete(saved, first, monday).streak).toBe(2)
    expect(refresh(p, new Date(2026, 2, 31, 12).getTime()).streak).toBe(0)
    expect(daily(saved, monday).xp).toBe(0)
  })
  it('regenerates hearts from the first loss, caps at five and refuses unaffordable items', () => {
    const p = loseHeart(loseHeart(fresh(noon), noon), noon + 900_000)
    expect(refresh(p, noon + 1800_000).hearts).toBe(4)
    expect(refresh(p, noon + 4 * 3600_000).hearts).toBe(5)
    expect(buy({ ...p, gems: 0 }, 'refill', noon).hearts).toBe(3)
  })
  it('rejects malformed imported progress and keeps a valid round-trip', () => {
    expect(parseProgress({ ...fresh(noon), days: { hello: 12 } })).toBeNull()
    expect(parseProgress({ ...fresh(noon), course: 'Italian' })).toBeNull()
    const p = complete(fresh(noon), first, noon)
    expect(parseProgress(JSON.parse(JSON.stringify(p)))).toEqual(p)
  })
  it('forgets calendar days older than the kept period', () => {
    const now = new Date('2026-12-17T12:00:00').getTime()
    const day = { lessons: 1, xp: 15, correct: 5, perfect: 1, seconds: 60, claimed: [] }
    const old = { ...fresh(now), days: { '2025-01-01': day, '2026-12-16': day }, frozen: ['2025-01-02', '2026-12-15'] }
    const p = refresh(old, now)
    expect(Object.keys(p.days)).toEqual(['2026-12-16'])
    expect(p.frozen).toEqual(['2026-12-15'])
    expect(refresh(p, now)).toBe(p)
  })

  it('upgrades a saved German → Italian profile from the first release', () => {
    const { courses, welcomed: _, settings, ...rest } = complete(fresh(noon), first, noon)
    const { theme: __, ...toggles } = settings
    const v1 = { ...rest, version: 1, settings: toggles, ...courses['de-it'] }
    const upgraded = parseProgress(JSON.parse(JSON.stringify(v1)))!
    expect(upgraded).toMatchObject({ version: 2, course: 'de-it', welcomed: true, xp: rest.xp })
    expect(upgraded.settings.theme).toBe('system')
    expect(courseOf(upgraded).done).toEqual(['lesson-a'])
    expect(courseOf(upgraded).review).toEqual(courses['de-it'].review)
  })
})
