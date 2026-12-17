import { expect, it } from 'vitest'
import { messages } from '.'

it('counts one gem, streak day and exercise in the singular', () => {
  const one = Object.values(messages).map(t =>
    [t.common.gems(1), t.common.gemsEarned(1), t.community.pair('lina', 1), t.practice.tasks(1)])
  expect(one).toEqual([
    ['1 Edelstein', '+1 Edelstein', 'Du und @lina · 1 Tag Streak', '1 Aufgabe'],
    ['1 gem', '+1 gem', 'You and @lina · 1 day streak', '1 exercise'],
    ['1 gemma', '+1 gemma', 'Tu e @lina · serie di 1 giorno', '1 esercizio'],
  ])
  expect(messages.de.common.gemsEarned(25)).toBe('+25 Edelsteine')
})
