import { expect, it } from 'vitest'
import type { Scenario } from '../course/types'
import { answer, begin } from './dialogue'

const thanks: Scenario = {
  id: 'thanks', icon: 'cafe', title: '', goal: '', length: 1, turns: {
    start: {
      phrase: '¡Aquí tiene!', meaning: 'Here you go!', task: 'Say thank you.', hint: '',
      options: [
        { id: 'thanks', phrase: '¡Muchas gracias!', meaning: 'Thank you very much!', next: { phrase: '¡De nada!', meaning: 'You’re welcome!' }, variants: ['Gracias'] },
        { id: 'retry', phrase: '¿Cuánto cuesta?', meaning: 'How much is it?', reason: 'You already paid.' },
      ],
    },
  },
}

it('compares a courtesy phrase as a whole, but still ignores polite words around a reply', () => {
  const start = begin(thanks, 'es')
  expect(answer(start, 'Muchas').mistake).toBeDefined()
  expect(answer(start, '¡Muchas gracias!').history).toHaveLength(1)
  expect(answer(start, 'gracias').history).toHaveLength(1)
  expect(answer(start, 'Hola, ¿cuánto cuesta, por favor?').mistake?.reason).toBe('You already paid.')
})

const order: Scenario = {
  id: 'order', icon: 'cafe', title: '', goal: '', length: 1, turns: {
    start: {
      phrase: 'Was möchten Sie?', meaning: 'What would you like?', task: 'Order a tea.', hint: '',
      options: [
        { id: 'tea', phrase: 'Ich möchte einen Tee.', meaning: 'I’d like a tea.', next: { phrase: 'Gern!', meaning: 'Sure!' }, variants: [] },
        { id: 'retry', phrase: 'Die blaue Jacke, bitte.', meaning: 'The blue jacket, please.', reason: 'This is a café.' },
      ],
    },
  },
}

it('accepts German replies typed without umlauts, but not a word that lost its e', () => {
  const start = begin(order, 'de')
  expect(answer(start, 'Ich moechte einen Tee, danke schoen').history).toHaveLength(1)
  expect(answer(start, 'Hallo, ich mochte einen Tee, danke schon!').history).toHaveLength(1)
  expect(answer(start, 'Die blaue Jacke').mistake?.reason).toBe('This is a café.')
  expect(answer(start, 'Die blau Jacke, bitte').mistake).toEqual({ id: undefined, reason: '', submitted: 'Die blau Jacke, bitte' })
})
