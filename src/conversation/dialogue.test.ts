import { describe, expect, it } from 'vitest'
import { answer, begin, score, type Session } from './dialogue'
import { cafe, scenarios } from './scenarios'

describe('Im Café', () => {
  it('asks about sugar for coffee, but lemon or milk for tea', () => {
    const start = begin(cafe)
    const coffee = answer(start, '  Buongiorno! Un   CAFFE, per piacere! ')
    const tea = answer(start, 'Vorrei un tè.')
    expect(coffee.step).toBe('sugar')
    expect(tea.step).toBe('tea')
    expect(answer(coffee, 'Al limone').mistake).toBeDefined()
    expect(answer(tea, 'Al limone').step).toBe('payLemon')
  })

  it('does not advance on a distractor, a partial match or a contradictory request', () => {
    const start = begin(cafe)
    expect(answer(start, 'Il conto, per favore.').mistake?.reason).toContain('Rechnung')
    for (const text of ['Per favore!', 'Buongiorno, non vorrei un caffè', 'Un caffè e un tè', 'Ein Tee']) {
      const attempt = answer(start, text)
      expect(attempt.step).toBe('start')
      expect(attempt.history).toHaveLength(0)
      expect(attempt.mistake).toBeDefined()
    }
  })

  it('counts first tries once per turn, even after repeated retries and at the ending', () => {
    const result = ['Il conto', 'Ciao', 'Un caffè', 'No, grazie!', 'In contanti.'].reduce(answer, begin(cafe))
    expect(result.step).toMatchObject({ it: expect.stringContaining('resto') })
    expect(score(result)).toEqual({ correct: 2, total: 3 })
    expect(result.mistake).toBeUndefined()
    expect(answer(result, 'Con la carta')).toEqual(result)
  })
})

it('keeps the chosen train and party size through to a platform or café question', () => {
  const station = scenarios.find(scene => scene.id === 'station')!
  const train = ['A Firenze', 'Alle 10'].reduce(answer, begin(station))
  expect(station.turns[String(train.step)].it).toContain('Firenze alle dieci')
  const booked = answer(train, '2')
  expect(station.turns[String(booked.step)].it).toContain('biglietti')
  expect(answer(booked, 'Da quale binario parte?').step).toMatchObject({ it: expect.stringContaining('binario') })
  expect(answer(booked, "Dov'è il bar?").step).toMatchObject({ it: expect.stringContaining('uscita') })
})

it('does not silently invent a hotel name or accept half a thank-you', () => {
  const hotel = scenarios.find(scene => scene.id === 'hotel')!
  expect(answer(begin(hotel), 'Sì').step).toBe('start')
  const checkIn = ['Sì, a nome di Rossi', 'Per tre notti', 'A che ora?'].reduce(answer, begin(hotel))
  expect(answer(checkIn, 'Mille').mistake).toBeDefined()
  expect(answer(checkIn, 'Mille grazie!').step).toMatchObject({ it: expect.stringContaining('soggiorno') })
})

it('offers at least five distinct situations', () => {
  const ids = new Set(scenarios.map(scene => scene.id))
  expect(ids.size).toBe(scenarios.length)
  expect(ids.size).toBeGreaterThanOrEqual(5)
})

for (const scene of scenarios) {
  it(`${scene.title}: every route branches, accepts its variants and reaches a bilingual ending`, () => {
    const visited = new Set<string>()
    function explore(session: Session) {
      const { step, history } = session
      if (typeof step !== 'string') {
        expect(step.it.trim()).toBeTruthy()
        expect(step.de.trim()).toBeTruthy()
        expect(score(session)).toEqual({ correct: scene.length, total: scene.length })
        return
      }

      expect(history.map(item => item.step)).not.toContain(step)
      visited.add(step)
      const turn = scene.turns[step]
      expect(turn, `Missing turn: ${step}`).toBeDefined()
      for (const text of [turn.it, turn.de, turn.task, turn.hint]) expect(text.trim()).toBeTruthy()
      expect(new Set(turn.options.map(option => option.id)).size).toBe(turn.options.length)
      const replies = turn.options.filter(option => 'next' in option)
      expect(replies.length).toBeGreaterThanOrEqual(2)
      const responses = replies.map(({ next }) => typeof next === 'string' ? scene.turns[next]?.it : next.it)
      expect(new Set(responses).size).toBeGreaterThanOrEqual(2)
      expect(turn.options.length).toBeGreaterThan(replies.length)

      for (const option of turn.options) {
        expect(option.de.trim()).toBeTruthy()
        const next = answer(session, option.it)
        if ('reason' in option) {
          expect(next.step).toBe(step)
          expect(next.mistake?.reason).toBe(option.reason)
          continue
        }
        expect(next.history.at(-1)?.reply.id).toBe(option.id)
        for (const text of option.variants) {
          expect(answer(session, text).history.at(-1)?.reply.id, text).toBe(option.id)
        }
        explore(next)
      }
    }
    explore(begin(scene))
    expect(visited).toEqual(new Set(Object.keys(scene.turns)))
  })
}
