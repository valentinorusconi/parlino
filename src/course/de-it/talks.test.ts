import { describe, expect, it } from 'vitest'
import { answer, begin, score } from '../../conversation/dialogue'
import { cafe, talks } from './talks'

const start = (scene = cafe) => begin(scene, 'it')

describe('Im Café', () => {
  it('asks about sugar for coffee, but lemon or milk for tea', () => {
    const coffee = answer(start(), '  Buongiorno! Un   CAFFE, per piacere! ')
    const tea = answer(start(), 'Vorrei un tè.')
    expect(coffee.step).toBe('sugar')
    expect(tea.step).toBe('tea')
    expect(answer(coffee, 'Al limone').mistake).toBeDefined()
    expect(answer(tea, 'Al limone').step).toBe('payLemon')
  })

  it('does not advance on a distractor, a partial match or a contradictory request', () => {
    expect(answer(start(), 'Il conto, per favore.').mistake?.reason).toContain('Rechnung')
    for (const text of ['Per favore!', 'Buongiorno, non vorrei un caffè', 'Un caffè e un tè', 'Ein Tee']) {
      const attempt = answer(start(), text)
      expect(attempt.step).toBe('start')
      expect(attempt.history).toHaveLength(0)
      expect(attempt.mistake).toBeDefined()
    }
  })

  it('counts first tries once per turn, even after repeated retries and at the ending', () => {
    const result = ['Il conto', 'Ciao', 'Un caffè', 'No, grazie!', 'In contanti.'].reduce(answer, start())
    expect(result.step).toMatchObject({ phrase: expect.stringContaining('resto') })
    expect(score(result)).toEqual({ correct: 2, total: 3 })
    expect(result.mistake).toBeUndefined()
    expect(answer(result, 'Con la carta')).toEqual(result)
  })
})

it('keeps the chosen train and party size through to a platform or café question', () => {
  const station = talks.find(scene => scene.id === 'station')!
  const train = ['A Firenze', 'Alle 10'].reduce(answer, start(station))
  expect(station.turns[String(train.step)].phrase).toContain('Firenze alle dieci')
  const booked = answer(train, '2')
  expect(station.turns[String(booked.step)].phrase).toContain('biglietti')
  expect(answer(booked, 'Da quale binario parte?').step).toMatchObject({ phrase: expect.stringContaining('binario') })
  expect(answer(booked, "Dov'è il bar?").step).toMatchObject({ phrase: expect.stringContaining('uscita') })
})

it('does not silently invent a hotel name or accept half a thank-you', () => {
  const hotel = talks.find(scene => scene.id === 'hotel')!
  expect(answer(start(hotel), 'Sì').step).toBe('start')
  const checkIn = ['Sì, a nome di Rossi', 'Per tre notti', 'A che ora?'].reduce(answer, start(hotel))
  expect(answer(checkIn, 'Mille').mistake).toBeDefined()
  expect(answer(checkIn, 'Mille grazie!').step).toMatchObject({ phrase: expect.stringContaining('soggiorno') })
})
