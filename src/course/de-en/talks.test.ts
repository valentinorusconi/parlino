import { describe, expect, it } from 'vitest'
import { answer, begin, score } from '../../conversation/dialogue'
import { cafe, talks } from './talks'

const start = (scene = cafe) => begin(scene, 'en')
const find = (id: string) => talks.find(scene => scene.id === id)!

describe('Im Coffee Shop', () => {
  it('asks about the size of a coffee, but about milk or lemon for tea', () => {
    const coffee = answer(start(), '  Hi! I would like a COFFEE, please! ')
    const tea = answer(start(), 'A tea, please.')
    expect(coffee.step).toBe('size')
    expect(tea.step).toBe('tea')
    expect(answer(coffee, 'With lemon').mistake).toBeDefined()
    expect(answer(tea, 'With lemon').step).toBe('payLemon')
  })

  it('accepts typed contractions and long forms alike', () => {
    for (const text of ['I’d like a coffee.', "I'd like a coffee", 'I would like a coffee', 'I’ll have a coffee', 'I will have a coffee']) {
      expect(answer(start(), text).step, text).toBe('size')
    }
  })

  it('does not advance on a distractor, a partial match or a contradictory request', () => {
    expect(answer(start(), 'The check, please.').mistake?.reason).toContain('Rechnung')
    for (const text of ['Please!', 'I don’t want a coffee', 'A coffee and a tea', 'Einen Kaffee']) {
      const attempt = answer(start(), text)
      expect(attempt.step).toBe('start')
      expect(attempt.history).toHaveLength(0)
      expect(attempt.mistake).toBeDefined()
    }
  })

  it('names the price before asking how you pay, so “How much is it?” is a fair retry', () => {
    const payments = Object.entries(cafe.turns).filter(([id]) => id.startsWith('pay'))
    expect(payments).toHaveLength(4)
    for (const [id, turn] of payments) expect(turn.phrase, id).toMatch(/\bdollars\b/)
  })

  it('counts first tries once per turn, even after repeated retries and at the ending', () => {
    const result = ['The check', 'Hello', 'A coffee', 'Large', 'Cash'].reduce(answer, start())
    expect(result.step).toMatchObject({ phrase: expect.stringContaining('change') })
    expect(score(result)).toEqual({ correct: 2, total: 3 })
    expect(result.mistake).toBeUndefined()
    expect(answer(result, 'Card')).toEqual(result)
  })
})

it('keeps the chosen trip and party size through to a track or coffee question', () => {
  const station = find('station')
  const trip = ['To Washington', 'In the afternoon'].reduce(answer, start(station))
  expect(station.turns[String(trip.step)].phrase).toContain('Washington in the afternoon')
  const booked = answer(trip, '2')
  expect(station.turns[String(booked.step)].phrase).toContain('tickets')
  expect(answer(booked, 'Which track does the train leave from?').step).toMatchObject({ phrase: expect.stringContaining('Track') })
  expect(answer(booked, 'Is there a coffee shop?').step).toMatchObject({ phrase: expect.stringContaining('exit') })
})

it('does not invent a hotel name or accept half a thank-you', () => {
  const hotel = find('hotel')
  expect(answer(start(hotel), 'Yes').step).toBe('start')
  const checkIn = ['Yes, it’s under Becker', 'For three nights', 'What time?'].reduce(answer, start(hotel))
  expect(checkIn.step).toBe('time')
  expect(answer(checkIn, 'A lot').mistake).toBeDefined()
  expect(answer(checkIn, 'Thank you so much!').step).toMatchObject({ phrase: expect.stringContaining('stay') })
})

it('accepts everyday spellings and casual replies', () => {
  expect(answer(start(find('station')), 'Washington, D.C.').step).toBe('washington')
  const offer = ['Where is the museum?', 'Two blocks, then right', 'Is there a bus?'].reduce(answer, start(find('directions')))
  expect(answer(offer, 'OK').step).toMatchObject({ phrase: expect.stringContaining('together') })
  expect(answer(offer, 'No, I’m good.').step).toMatchObject({ phrase: expect.stringContaining('nice day') })
})

it('explains a wrong turn and sells eggs by the dozen', () => {
  const park = answer(start(find('directions')), 'Where is the park?')
  expect(park.step).toBe('park')
  expect(answer(park, 'Turn right at the traffic light?').mistake?.reason).toContain('links')
  expect(answer(park, 'Left').step).toBe('left')
  const eggs = answer(start(find('market')), 'Good morning, I would like some eggs.')
  expect(eggs.step).toBe('dozen')
  expect(answer(eggs, 'A pound, please.').mistake?.reason).toContain('Stück')
  expect(answer(eggs, '12').step).toBe('twelve')
})
