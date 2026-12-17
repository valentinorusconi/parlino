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
  id: 'it-de',
  from: 'it',
  to: 'de',
  sayings: ['Hallo!', 'Los geht’s!', 'Guten Tag!', 'Super!', 'Weiter so!', 'Prima!', 'Komm mit!', 'Toll gemacht!'],
  daily: [
    ['die Flagge', 'la bandiera', 'flag'], ['das Haus', 'la casa', 'home'], ['das Buch', 'il libro', 'book'],
    ['das Herz', 'il cuore', 'heart'], ['der Pokal', 'la coppa', 'cup'], ['das Geschäft', 'il negozio', 'shop'],
    ['das Feuer', 'il fuoco', 'fire'], ['das Eis', 'il gelato', 'ice'], ['die Medaille', 'la medaglia', 'medal'],
  ],
  units: [greetings, cafe, people, market, directions, train, hotel, plans],
  talks,
}
