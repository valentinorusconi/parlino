import type { Course } from '../course/types'
import type { UiLanguage } from '../lang'
import type { CourseProgress } from '../progress'
import { grade, lessonTasks, lexicon, type Task } from '../study'

export type Study = (title: string, exercises: Task[], mode?: 'practice' | 'timed') => void
export type Word = Task & { unit: string }
/** The learner's progress in one course. */
export type State = Pick<CourseProgress, 'done' | 'review' | 'mistakes'>

const quoted: Record<UiLanguage, (phrase: string, meaning: string) => string> = {
  de: (phrase, meaning) => `Zum Beispiel: „${phrase}“ (${meaning})`,
  en: (phrase, meaning) => `For example: “${phrase}” (${meaning})`,
  it: (phrase, meaning) => `Per esempio: «${phrase}» (${meaning})`,
}
const means: Record<UiLanguage, (phrase: string, meaning: string) => string> = {
  de: (phrase, meaning) => `„${phrase}“ heißt auf Deutsch „${meaning}“.`,
  en: (phrase, meaning) => `“${phrase}” means “${meaning}”.`,
  it: (phrase, meaning) => `«${phrase}» significa «${meaning}».`,
}
// Keep accents when identifying learned words (sì ≠ si) and match whole phrases.
const spaced = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `

function build(course: Course) {
  const lessons = course.units.flatMap(unit => unit.lessons.map(lesson => ({
    id: lesson.id, title: lesson.title, unit: unit.title, exercises: lessonTasks(lesson),
  })))
  const tasks = lessons.flatMap(lesson => lesson.exercises)
  // Reuse the authored options when possible. For vocabulary introduced in a
  // scene or matching exercise, draw the alternatives from the same topic.
  const vocabulary = new Map<string, Word>()
  for (const unit of course.units) {
    const examples = unit.lessons.flatMap(l => l.exercises)
    const lines = examples.flatMap(e => e.pairs ?? [e])
    unit.words.forEach(({ phrase, meaning }, i) => {
      if (vocabulary.has(phrase)) return
      const example = examples.find(e => e.phrase === phrase && e.kind !== 'match')
      const match = examples.find(e => e.kind === 'match' && e.pairs?.some(line => line.phrase === phrase))
      const quote = lines.find(line => line.phrase !== phrase && spaced(line.phrase).includes(spaced(phrase)))
      const nearby = match?.pairs ?? unit.words.map((word, n) => ({ ...word, distance: Math.abs(i - n) }))
        .sort((a, b) => a.distance - b.distance)
      const other = [...new Set(nearby.map(w => w.meaning).filter(text => text !== meaning))]
      vocabulary.set(phrase, {
        phrase, meaning, unit: unit.id, key: `word:${phrase}`, kind: 'choice',
        distractors: example?.kind === 'choice' ? example.distractors : other.slice(0, 2),
        tip: example?.tip ?? (quote ? quoted[course.from](quote.phrase, quote.meaning) : match?.tip)
          ?? means[course.from](phrase, meaning),
      })
    })
  }
  const words = [...vocabulary.values()]
  return {
    course, lessons, tasks, words,
    stories: lessons.filter(lesson => lesson.exercises.some(e => e.kind === 'story')),
    byKey: new Map([...tasks, ...words].map(e => [e.key, e])),
    groups: [...lessons.map(l => l.exercises), ...course.units.map(unit => words.filter(w => w.unit === unit.id))],
  }
}
export type Deck = ReturnType<typeof build>
const decks = new WeakMap<Course, Deck>()
/** Practice material of a course, built once. */
export function deck(course: Course): Deck {
  let result = decks.get(course)
  if (!result) decks.set(course, result = build(course))
  return result
}

function resolve(d: Deck, keys: string[]) {
  return keys.flatMap(key => d.byKey.get(key) ?? [])
}

function completed(d: Deck, s: State) {
  const done = new Set(s.done)
  return d.lessons.filter(lesson => done.has(lesson.id)).flatMap(lesson => lesson.exercises)
}

export function plan(d: Deck, s: State, now = Date.now()) {
  const scheduled = resolve(d, Object.keys(s.review))
    .sort((a, b) => s.review[a.key].due - s.review[b.key].due || s.review[a.key].level - s.review[b.key].level)
  const due = scheduled.filter(e => s.review[e.key].due <= now)
  const mistakes = resolve(d, [...new Set(s.mistakes)])
  const related = mistakes.slice(0, 5).flatMap(e => d.groups.find(group => group.includes(e)) ?? [])
  // Every occurrence of a key resolves to the same task. Fill short rounds
  // with familiar material before drawing from the start of the course.
  const unseen = completed(d, s).filter(e => !s.review[e.key])
  const pool = [...new Set([...due, ...mistakes, ...related, ...unseen, ...scheduled, ...d.tasks])]
  return {
    due, mistakes,
    mix: pool.slice(0, Math.min(8, Math.max(6, due.length))),
    retry: [...new Set([...mistakes, ...related, ...pool])].slice(0, Math.min(8, Math.max(5, mistakes.length))),
    listen: pool.filter(e => e.kind === 'listen').slice(0, 6),
    speak: pool.filter(e => e.kind === 'speak').slice(0, 6),
    match: pool.filter(e => e.kind === 'match').slice(0, 8),
  }
}

export function learnedWords(d: Deck, s: State) {
  const passed = resolve(d, Object.keys(s.review).filter(key => s.review[key].level > 0 && !key.startsWith('word:')))
  const lines = [...new Set([...completed(d, s), ...passed])]
    .flatMap(e => (e.pairs ?? [e]).map(line => spaced(line.phrase))).join('\n')
  return new Set(d.words.filter(w => s.review[w.key]?.level > 0 || lines.includes(spaced(w.phrase))).map(w => w.phrase))
}

const loose = (s: string) => s.toLowerCase().normalize('NFD')
  .replace(/[\p{M}'’‘]/gu, '').replace(/ß/g, 'ss').trim()

export function searchWords(source: Word[], query: string) {
  const term = loose(query)
  return term ? source.filter(w => loose(w.phrase).includes(term) || loose(w.meaning).includes(term)) : source
}

export function wordRound(d: Deck, selection: Word[]) {
  if (!selection.length || selection.length >= 5) return selection.slice(0, 8)
  const topics = new Set(selection.map(w => w.unit))
  const related = d.words.filter(w => topics.has(w.unit) && !selection.includes(w))
  return [...selection, ...related].slice(0, 5)
}

export function recall(d: Deck, card: Task, typed: string) {
  if (!typed.trim()) return null
  const example = d.tasks.find(e => e.phrase === card.phrase && e.meaning === card.meaning && e.alternatives?.length)
  return grade({ ...card, kind: 'type', alternatives: example?.alternatives }, typed, d.course.to, true, lexicon(d.course))
}
