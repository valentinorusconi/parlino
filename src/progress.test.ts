import { describe, expect, it } from 'vitest'
import { buy, claimQuest, complete, daily, fresh, loseHeart, refresh, parseProgress, chest } from './progress'

const noon = new Date(2026, 2, 28, 12).getTime()
const first = {
  id: 'lesson-a', mode: 'path' as const, correct: 5, attempts: 5,
  missed: [], reviewed: ['lesson-a:0'], seconds: 40,
}

describe('the learning loop', () => {
  it('tracks mastery separately from repeats and guards one-time rewards', () => {
    const p = complete(fresh(noon), first, noon)
    expect(p.done).toEqual(['lesson-a'])
    const twice = complete(p, first, noon)
    expect(twice.done).toEqual(p.done)
    expect(twice.xp).toBeGreaterThan(p.xp)
    expect(twice.streak).toBe(1)
    expect(daily(twice, noon).lessons).toBe(2)
    const claimed = claimQuest(twice, 'lessons', noon)
    expect(claimed.gems).toBeGreaterThan(twice.gems)
    expect(claimQuest(claimed, 'lessons', noon)).toEqual(claimed)
    const opened = chest(claimed, 'unit-1')
    expect(chest(opened, 'unit-1')).toEqual(opened)
  })
  it('keeps mistakes for practice and increases the review interval after successful recall', () => {
    const p = complete(fresh(noon), { ...first, missed: first.reviewed, attempts: 6 }, noon)
    expect(p.mistakes).toEqual(first.reviewed)
    const q = complete(p, { ...first, mode: 'practice' }, noon)
    expect(q.mistakes).toEqual([])
    expect(q.review['lesson-a:0'].due).toBeGreaterThan(p.review['lesson-a:0'].due)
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
    const p = complete(fresh(noon), first, noon)
    expect(parseProgress(JSON.parse(JSON.stringify(p)))).toEqual(p)
  })
})
