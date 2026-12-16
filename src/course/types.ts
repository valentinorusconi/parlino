export interface Pair {
  it: string
  de: string
}

export interface Exercise extends Pair {
  kind: 'choice' | 'bank' | 'type' | 'listen' | 'speak' | 'match' | 'gap' | 'story' | 'image' | 'dialogue'
  /** German prompt or an Italian sentence with ___ for a gap. */
  prompt?: string
  /** Expected response, default it (bank, type, speak, listen), de (choice, image). */
  answer?: string
  alternatives?: string[]
  /** Wrong options only; the UI mixes these with the answer. */
  distractors?: string[]
  /** A German explanation, shown after grading. */
  tip: string
  /** Used for match and for the transcript in a story/dialogue. */
  pairs?: Pair[]
  /** A pictogram for image recognition. */
  image?: 'coffee' | 'ice' | 'pizza' | 'bread' | 'apple' | 'water' | 'train' | 'home' | 'book' | 'heart'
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

export interface Course {
  id: string
  from: string
  to: string
  name: string
  units: Unit[]
}
