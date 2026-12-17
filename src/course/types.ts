import type { Language, UiLanguage } from '../lang'

/** A phrase in the language being learned and its meaning in the learner's language. */
export interface Pair {
  phrase: string
  meaning: string
}

/** Pictograms available in Art.tsx for picture exercises and words of the day. */
export type Picture = 'coffee' | 'ice' | 'pizza' | 'bread' | 'apple' | 'water' | 'train' | 'home' | 'book' | 'heart'
  | 'flag' | 'cup' | 'shop' | 'fire' | 'medal'

export interface Exercise extends Pair {
  kind: 'choice' | 'bank' | 'type' | 'listen' | 'speak' | 'match' | 'gap' | 'story' | 'image' | 'dialogue'
  /** Prompt in the learner's language, or the phrase with ___ for a gap. */
  prompt?: string
  /** Expected response; defaults to phrase (bank, type, speak, listen) or meaning (choice). */
  answer?: string
  alternatives?: string[]
  /** Wrong options only; the UI mixes these with the answer. */
  distractors?: string[]
  /** An explanation in the learner's language, shown after grading. */
  tip: string
  /** Used for match and for the transcript in a story/dialogue. */
  pairs?: Pair[]
  /** A pictogram for image recognition. */
  image?: Picture
}

export interface Lesson {
  id: string
  title: string
  icon: 'star' | 'headphones' | 'book' | 'talk' | 'trophy' | 'practice'
  exercises: Exercise[]
}

export interface Unit {
  id: string
  title: string
  tips: { title: string; text: string }[]
  words: Pair[]
  lessons: Lesson[]
}

/** A reply that moves a conversation on. `variants` are other accepted typed forms. */
export interface Reply extends Pair {
  id: string
  next: string | Pair
  variants: string[]
}
/** A plausible but unsuitable reply, with an explanation in the learner's language. */
export interface Retry extends Pair {
  id: 'retry'
  reason: string
}
export interface Turn extends Pair {
  /** What the learner should do, in the learner's language. */
  task: string
  hint: string
  options: (Reply | Retry)[]
}
export type TalkIcon = 'cafe' | 'market' | 'station' | 'hotel' | 'directions' | 'plans'
  | 'restaurant' | 'shop' | 'doctor' | 'friends' | 'phone' | 'home'
export interface Scenario {
  id: string
  icon: TalkIcon
  title: string
  goal: string
  /** Number of learner turns on every route. */
  length: number
  /** The first turn is `start`. */
  turns: Record<string, Turn>
}

export interface Course {
  /** `<from>-<to>`, the same as the course directory, e.g. `de-it`. */
  id: string
  /** The learner's language, also used for the interface. */
  from: UiLanguage
  /** The language being learned. */
  to: Language
  /** Eight short phrases Pino says next to the learning path. */
  sayings: string[]
  /** Words of the day: phrase, meaning and a pictogram. `flag` shows the course flag. */
  daily: [phrase: string, meaning: string, picture: Picture][]
  units: Unit[]
  talks: Scenario[]
}
