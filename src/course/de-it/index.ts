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
  id: 'de-it',
  from: 'de',
  to: 'it',
  sayings: ['Ciao!', 'Un caffè?', 'Salve!', 'Andiamo!', 'Bravo!', 'Ecco!', 'Dai!', 'Forza!'],
  daily: [
    ['la bandiera', 'die Flagge', 'flag'], ['la casa', 'das Haus', 'home'], ['il libro', 'das Buch', 'book'],
    ['il cuore', 'das Herz', 'heart'], ['la coppa', 'der Pokal', 'cup'], ['il negozio', 'das Geschäft', 'shop'],
    ['il fuoco', 'das Feuer', 'fire'], ['il gelato', 'das Eis', 'ice'], ['la medaglia', 'die Medaille', 'medal'],
  ],
  units: [greetings, cafe, people, market, directions, train, hotel, plans],
  talks,
}
