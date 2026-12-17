import type { Course } from '../types'
import { cafe } from './cafe'
import { directions } from './directions'
import { greetings } from './greetings'
import { hotel } from './hotel'
import { market } from './market'
import { people } from './people'
import { plans } from './plans'
import { talks } from './talks'
import { travel } from './travel'

export const course: Course = {
  id: 'en-es',
  from: 'en',
  to: 'es',
  // One per unit, in order: greetings, café, people, market, directions, travel, hotel, plans.
  sayings: ['¡Hola!', '¿Un cafecito?', '¡Mucho gusto!', '¡Ándale!', '¡Vamos!', '¡Buen viaje!', '¡Tú puedes!', '¡Muy bien!'],
  daily: [
    ['la bandera', 'the flag', 'flag'], ['la casa', 'the house', 'home'], ['el libro', 'the book', 'book'],
    ['el corazón', 'the heart', 'heart'], ['el trofeo', 'the trophy', 'cup'], ['la tienda', 'the store', 'shop'],
    ['el fuego', 'the fire', 'fire'], ['el helado', 'the ice cream', 'ice'], ['la medalla', 'the medal', 'medal'],
  ],
  units: [greetings, cafe, people, market, directions, travel, hotel, plans],
  talks,
}
