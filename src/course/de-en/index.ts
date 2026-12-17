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
  id: 'de-en',
  from: 'de',
  to: 'en',
  sayings: ['Hi there!', 'Coffee?', 'Let’s go!', 'Yum!', 'This way!', 'All aboard!', 'Welcome!', 'Awesome!'],
  daily: [
    ['flag', 'die Flagge', 'flag'], ['house', 'das Haus', 'home'], ['book', 'das Buch', 'book'],
    ['heart', 'das Herz', 'heart'], ['trophy', 'der Pokal', 'cup'], ['store', 'der Laden', 'shop'],
    ['fire', 'das Feuer', 'fire'], ['ice cream', 'das Eis', 'ice'], ['medal', 'die Medaille', 'medal'],
  ],
  units: [greetings, cafe, people, market, directions, train, hotel, plans],
  talks,
}
