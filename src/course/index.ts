import { cafe } from './cafe'
import { directions } from './directions'
import { greetings } from './greetings'
import { hotel } from './hotel'
import { market } from './market'
import { people } from './people'
import { plans } from './plans'
import { train } from './train'
import type { Course } from './types'

export const course: Course = {
  id: 'de-it',
  from: 'de-DE',
  to: 'it-IT',
  name: 'Italienisch',
  units: [greetings, cafe, people, market, directions, train, hotel, plans],
}
