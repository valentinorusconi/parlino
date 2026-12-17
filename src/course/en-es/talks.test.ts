import { describe, expect, it } from 'vitest'
import { answer, begin, score } from '../../conversation/dialogue'
import { cafe, talks } from './talks'

const start = (scene = cafe) => begin(scene, 'es')
const scene = (id: string) => talks.find(talk => talk.id === id)!

describe('en-es conversations', () => {
  describe('At the café', () => {
    it('asks about milk for coffee, but lime or honey for tea', () => {
      const coffee = answer(start(), '  Buenos días, ¿me da un CAFE, por favor? ')
      const tea = answer(start(), 'Un té, por favor.')
      expect(coffee.step).toBe('milk')
      expect(tea.step).toBe('tea')
      expect(answer(coffee, 'Con limón').mistake).toBeDefined()
      expect(answer(tea, 'Con limón').step).toBe('payLemon')
    })

    it('expects a choice, not a bare yes or no, when asked “con leche o sin leche”', () => {
      const coffee = answer(start(), 'Un café')
      for (const text of ['Sí', 'No']) expect(answer(coffee, text).mistake, text).toBeDefined()
      expect(answer(coffee, 'Sí, con leche').step).toBe('payMilk')
      expect(answer(coffee, 'No, sin leche').step).toBe('payBlack')
    })

    it('does not advance on a distractor, a partial match or a contradictory order', () => {
      expect(answer(start(), 'La cuenta, por favor.').mistake?.reason).toContain('check')
      for (const text of ['¡Por favor!', 'Buenos días, no quiero un café', 'Un café y un té', 'A coffee']) {
        const attempt = answer(start(), text)
        expect(attempt.step).toBe('start')
        expect(attempt.history).toHaveLength(0)
        expect(attempt.mistake).toBeDefined()
      }
    })

    it('counts first tries once per turn, even after repeated retries and at the ending', () => {
      const result = ['La cuenta', 'Hola', 'Un café', 'Sin leche', 'En efectivo.'].reduce(answer, start())
      expect(result.step).toMatchObject({ phrase: expect.stringContaining('cambio') })
      expect(score(result)).toEqual({ correct: 2, total: 3 })
      expect(result.mistake).toBeUndefined()
      expect(answer(result, 'Con tarjeta')).toEqual(result)
    })
  })

  it('asks about ripeness for avocados and keeps quantities apart from prices', () => {
    const market = scene('market')
    const avocados = answer(start(market), '¿Me da unos aguacates?')
    expect(avocados.step).toBe('ripe')
    expect(answer(avocados, 'Para mañana').step).toBe('tomorrow')
    const mangoes = answer(start(market), 'Unos mangos')
    expect(answer(mangoes, 'Tres pesos').mistake?.reason).toContain('price')
    expect(answer(mangoes, '3 pesos').mistake?.reason).toContain('price')
    for (const text of ['3', 'tres', '¡Tres!']) expect(answer(mangoes, text).step).toBe('three')
    for (const text of ['4', 'cuatro', '4 mangos']) expect(answer(mangoes, text).step).toBe('four')
  })

  it('keeps the chosen bus and number of tickets through to the last question', () => {
    const station = scene('station')
    const bus = ['A Puebla', 'A las 10'].reduce(answer, start(station))
    expect(station.turns[String(bus.step)].phrase).toContain('Puebla a las diez')
    const booked = answer(bus, '2')
    expect(station.turns[String(booked.step)].phrase).toContain('boletos')
    expect(answer(booked, '¿De qué andén sale?').step).toMatchObject({ phrase: expect.stringContaining('andén') })
    expect(answer(booked, '¿Dónde está el baño?').step).toMatchObject({ phrase: expect.stringContaining('fondo') })
    const night = ['Voy para Guanajuato', 'El de noche'].reduce(answer, start(station))
    expect(station.turns[String(night.step)].phrase).toContain('el de noche a Guanajuato')
  })

  it('does not invent a hotel name from a bare yes or accept half a thank-you', () => {
    const hotel = scene('hotel')
    expect(answer(start(hotel), 'Sí').step).toBe('start')
    const checkIn = ['Sí, a nombre de Smith', 'Por 3 noches', '¿A qué hora?'].reduce(answer, start(hotel))
    expect(checkIn.step).toBe('time')
    expect(answer(checkIn, 'Muchas').mistake).toBeDefined()
    for (const text of ['¡Muchas gracias!', 'Gracias', 'Mil gracias', 'Gracias, muy amable']) {
      expect(answer(checkIn, text).step, text).toMatchObject({ phrase: expect.stringContaining('estancia') })
    }
  })

  it('only confirms the direction Pino actually gave', () => {
    const directions = scene('directions')
    const museum = answer(start(directions), '¿Cómo llego al museo?')
    expect(answer(museum, 'A la izquierda, ¿verdad?').mistake?.reason).toContain('right')
    expect(answer(museum, 'A la derecha').step).toBe('right')
  })
})
