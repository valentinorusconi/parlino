import { describe, expect, it } from 'vitest'
import { answer, begin, score } from '../../conversation/dialogue'
import { cafe, talks } from './talks'

const start = (scene = cafe) => begin(scene, 'de')
const scene = (id: string) => talks.find(talk => talk.id === id)!

describe('Al caffè', () => {
  it('asks about milk for coffee, but about eating in or taking away for a pretzel', () => {
    const coffee = answer(start(), '  Hallo! Ich haette gern einen KAFFEE, bitte! ')
    const pretzel = answer(start(), 'Eine Brezel')
    expect(coffee.step).toBe('milk')
    expect(pretzel.step).toBe('here')
    expect(answer(coffee, 'Für hier').mistake).toBeDefined()
    expect(answer(pretzel, 'Fuer hier').step).toBe('payHere')
  })

  it('does not advance on a distractor, a negation or a double order', () => {
    expect(answer(start(), 'Ich möchte zahlen.').mistake?.reason).toContain('conto')
    for (const text of ['Bitte!', 'Ich hätte gern keinen Kaffee', 'Einen Kaffee und eine Brezel', 'Un caffè']) {
      const attempt = answer(start(), text)
      expect(attempt.step).toBe('start')
      expect(attempt.history).toHaveLength(0)
      expect(attempt.mistake).toBeDefined()
    }
  })

  it('counts first tries once per turn and ends with the change for cash', () => {
    const result = ['Ich möchte zahlen', 'Hallo', 'Einen Kaffee', 'Nein, danke.', 'Bar.'].reduce(answer, start())
    expect(result.step).toMatchObject({ phrase: expect.stringContaining('Wechselgeld') })
    expect(score(result)).toEqual({ correct: 2, total: 3 })
    expect(answer(result, 'Mit Karte')).toEqual(result)
  })
})

it('keeps the chosen train and number of tickets through to the platform question', () => {
  const station = scene('station')
  expect(answer(start(station), 'Ich komme aus München').mistake?.reason).toContain('nach')
  const train = ['Nach Hamburg', 'Um 9:30'].reduce(answer, start(station))
  expect(station.turns[String(train.step)].phrase).toContain('halb zehn')
  expect(answer(train, 'Um zwei Uhr').mistake).toBeDefined()
  const booked = answer(train, '2')
  expect(station.turns[String(booked.step)].phrase).toContain('Fahrkarten')
  expect(answer(booked, 'Von welchem Gleis fährt der Zug ab?').step).toMatchObject({ phrase: expect.stringContaining('Gleis sieben') })
  expect(answer(booked, 'Gibt es hier ein Café?').step).toMatchObject({ phrase: expect.stringContaining('Reisezentrum') })
})

it('does not invent a hotel booking or accept half a thank-you', () => {
  const hotel = scene('hotel')
  expect(answer(start(hotel), 'Ja').step).toBe('start')
  const checkIn = ['Guten Abend, ja, auf den Namen Rossi', 'Nein, für drei Nächte', 'Wann gibt es Frühstück?'].reduce(answer, start(hotel))
  expect(answer(checkIn, 'Vielen').mistake).toBeDefined()
  expect(answer(checkIn, 'Danke schön!').step).toMatchObject({ phrase: expect.stringContaining('Aufenthalt') })
})

it('tells a suggestion from a statement and a request from an offer', () => {
  const plans = scene('plans')
  expect(answer(start(plans), 'Ich bin im Kino.').mistake?.reason).toContain('proposta')
  const park = answer(start(plans), 'Lass uns in den Park gehen!')
  expect(park.step).toBe('park')
  expect(answer(park, 'Bring Brötchen mit!').step).toBe('park')
  expect(answer(park, 'Ich bringe Brötchen mit.').step).toBe('rolls')
})
