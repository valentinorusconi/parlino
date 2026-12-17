import type { Course } from '../types'
import { cafe } from './cafe'
import { directions } from './directions'
import { greetings } from './greetings'
import { hotel } from './hotel'
import { market } from './market'
import { people } from './people'
import { plans } from './plans'
import { talks } from './talks'
import { train } from './train'

export const course: Course = {
  id: 'en-de',
  from: 'en',
  to: 'de',
  sayings: ['Hallo!', 'Einen Kaffee?', 'Freut mich!', 'Lecker!', 'Hier entlang!', "Los geht's!", 'Willkommen!', 'Weiter so!'],
  daily: [
    ['die Flagge', 'the flag', 'flag'], ['das Haus', 'the house', 'home'], ['das Buch', 'the book', 'book'],
    ['das Herz', 'the heart', 'heart'], ['der Pokal', 'the trophy', 'cup'], ['der Laden', 'the store', 'shop'],
    ['das Feuer', 'the fire', 'fire'], ['das Eis', 'the ice cream', 'ice'], ['die Medaille', 'the medal', 'medal'],
  ],
  units: [greetings, cafe, people, market, directions, train, hotel, plans],
  talks,
}
