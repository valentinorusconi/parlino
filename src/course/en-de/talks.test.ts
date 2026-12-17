import { describe, expect, it } from 'vitest'
import { answer, begin, score } from '../../conversation/dialogue'
import { cafe, talks } from './talks'

const scene = (id: string) => talks.find(talk => talk.id === id)!
const start = (scenario = cafe) => begin(scenario, 'de')

describe('en-de: At the café', () => {
  it('asks about milk for coffee, but about the kind of tea for tea', () => {
    const coffee = answer(start(), '  Hallo! Ich haette gern einen KAFFEE, bitte! ')
    const tea = answer(start(), 'Einen Tee, bitte.')
    expect(coffee.step).toBe('coffee')
    expect(tea.step).toBe('tea')
    expect(answer(coffee, 'Pfefferminztee').mistake).toBeDefined()
    expect(answer(tea, 'Pfefferminztee').step).toBe('mint')
  })

  it('does not advance on the check, a bare courtesy, a negation, two drinks or English', () => {
    expect(answer(start(), 'Zahlen, bitte!').mistake?.reason).toContain('Zahlen')
    for (const text of ['Bitte!', 'Ich hätte gern keinen Kaffee', 'Einen Kaffee und einen Tee', 'A coffee, please']) {
      const attempt = answer(start(), text)
      expect(attempt.step).toBe('start')
      expect(attempt.history).toHaveLength(0)
      expect(attempt.mistake).toBeDefined()
    }
  })

  it('counts first tries once per turn and ignores replies after the ending', () => {
    const result = ['Zahlen, bitte!', 'Hallo', 'Einen Kaffee', 'Schwarz, bitte', 'Zum Mitnehmen'].reduce(answer, start())
    expect(result.step).toMatchObject({ phrase: expect.stringContaining('drei Euro') })
    expect(score(result)).toEqual({ correct: 2, total: 3 })
    expect(result.mistake).toBeUndefined()
    expect(answer(result, 'Für hier')).toEqual(result)
  })
})

describe('en-de: other conversations', () => {
  it('keeps the chosen train and ticket through to the platform question', () => {
    const station = scene('station')
    const train = ['Nach Muenchen', 'Um 10'].reduce(answer, start(station))
    expect(station.turns[String(train.step)].phrase).toContain('um zehn')
    const ticket = answer(train, 'Hin und zurueck')
    expect(station.turns[String(ticket.step)].phrase).toContain('hin und zurück')
    expect(answer(ticket, 'Von welchem Gleis fährt der Zug?').step).toMatchObject({ phrase: expect.stringContaining('Gleis vier') })
    expect(answer(ticket, 'Ist der Zug puenktlich?').step).toMatchObject({ phrase: expect.stringContaining('Verspätung') })
  })

  it('does not invent a hotel booking and accepts a plain thank-you', () => {
    const hotel = start(scene('hotel'))
    expect(answer(hotel, 'Ja').step).toBe('start')
    const checkIn = ['Ja, auf den Namen Smith', 'Nein, drei Nächte', 'Wann gibt es Frühstück?'].reduce(answer, hotel)
    expect(answer(checkIn, 'Danke schön!').step).toMatchObject({ phrase: expect.stringContaining('Aufenthalt') })
  })

  it('explains that “Gern geschehen” answers thanks, not an offer of help', () => {
    const offer = ['Wo ist der Bahnhof?', 'Langsamer, bitte', 'Ist es weit?'].reduce(answer, start(scene('directions')))
    expect(answer(offer, 'Gern geschehen!').mistake?.reason).toContain('thanks')
    expect(answer(offer, 'Ja, gerne!').step).toMatchObject({ phrase: 'Dann kommen Sie mit!' })
  })

  it('accepts other natural replies: “Ja, …” to an offer of help, Fahrstuhl, zum Hiertrinken', () => {
    const town = start(scene('directions'))
    expect(answer(town, 'Ja, wie komme ich zum Museum?').step).toBe('museum')
    expect(answer(town, 'Ja bitte, wo ist der Bahnhof?').step).toBe('station')
    const checkIn = ['Auf den Namen Smith', 'Stimmt', 'Wo gibt es das Frühstück?'].reduce(answer, start(scene('hotel')))
    expect(answer(checkIn, 'Wo ist der Fahrstuhl?').step).toMatchObject({ phrase: expect.stringContaining('links') })
    const here = ['Einen Kaffee hätte ich gern', 'Schwarz', 'Zum Hiertrinken'].reduce(answer, start())
    expect(here.step).toMatchObject({ phrase: expect.stringContaining('Setzen Sie sich') })
  })

  it('accepts ss for ß in typed replies', () => {
    const park = answer(start(scene('plans')), 'Gehen wir in den Park?')
    expect(answer(park, 'Fussball spielen').step).toBe('soccer')
  })
})
