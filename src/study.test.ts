import { expect, it } from 'vitest'
import { grade, tokens, answer, advance, initialRound } from './study'
import type { Exercise } from './course/types'

const e: Exercise = { kind: 'bank', it: 'Un caffè, per favore!', de: 'Einen Kaffee, bitte!', tip: '' }
it('respects apostrophes and distinctions, tolerates punctuation, and offers spelling feedback', () => {
  expect(grade(e, 'un CAFFÈ per favore.')).toBe('right')
  expect(grade(e, 'un caffe per favore')).toBe('accent')
  expect(grade(e, 'una caffè per favore')).toBe('wrong')
  expect(grade({ ...e, it: 'Dov’è?' }, "Dov'è")).toBe('right')
  expect(grade({ ...e, it: 'È' }, 'e')).toBe('wrong')
  expect(grade({ ...e, alternatives: ['Un caffè, grazie!'] }, 'Un caffè grazie')).toBe('right')
  expect(answer({ ...e, kind: 'choice' })).toBe(e.de)
  expect(tokens("Ciao, ciao! Un po' d’acqua.")).toEqual(['Ciao', 'ciao', 'Un', "po'", 'd’acqua'])
})
it('requires correction, remembers first mistakes and ends once the queue is cleared', () => {
  const round = initialRound([{ ...e, key: 'a' }, { ...e, key: 'b' }])
  const missed = advance(round, false, true)
  expect(missed.queue.map(q => q.key)).toEqual(['b', 'a'])
  const done = advance(advance(missed, true, true), true, true)
  expect(done.queue).toHaveLength(0)
  expect(done.missed).toEqual(['a'])
  expect(done.attempts).toBe(3)
  expect(done.correct).toBe(2)
  expect(advance(round, false, false).queue).toHaveLength(1)
})
