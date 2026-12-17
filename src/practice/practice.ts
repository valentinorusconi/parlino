import { course } from '../course'
import type { Progress } from '../progress'
import { grade, lessonTasks, type Task } from '../study'

export type Study = (title: string, exercises: Task[], mode?: 'practice' | 'timed') => void
export type Word = Task & { unit: string }

const lessons = course.units.flatMap(unit => unit.lessons.map(lesson => ({
  id: lesson.id, title: lesson.title, unit: unit.title, exercises: lessonTasks(lesson),
})))
export const stories = lessons.filter(lesson => lesson.exercises.some(e => e.kind === 'story'))
const tasks = lessons.flatMap(lesson => lesson.exercises)
// Keep accents when identifying learned words (sì ≠ si) and match whole phrases.
const phrase = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `

// Reuse the authored options when possible. For vocabulary introduced in a
// scene or matching exercise, draw the alternatives from the same topic.
const vocabulary = new Map<string, Word>()
for (const unit of course.units) {
  const examples = unit.lessons.flatMap(l => l.exercises)
  const lines = examples.flatMap(e => e.pairs ?? [e])
  unit.words.forEach(({ it, de }, i) => {
    if (vocabulary.has(it)) return
    const example = examples.find(e => e.it === it && e.kind !== 'match')
    const match = examples.find(e => e.kind === 'match' && e.pairs?.some(line => line.it === it))
    const quote = lines.find(line => line.it !== it && phrase(line.it).includes(phrase(it)))
    const nearby = match?.pairs ?? unit.words.map((word, n) => ({ ...word, distance: Math.abs(i - n) }))
      .sort((a, b) => a.distance - b.distance)
    const other = [...new Set(nearby.map(w => w.de).filter(text => text !== de))]
    vocabulary.set(it, {
      it, de, unit: unit.id, key: `word:${it}`, kind: 'choice',
      distractors: example?.kind === 'choice' ? example.distractors : other.slice(0, 2),
      tip: example?.tip ?? (quote ? `Zum Beispiel: „${quote.it}“ (${quote.de})` : match?.tip)
        ?? `„${it}“ heißt auf Deutsch „${de}“.`,
    })
  })
}
export const words = [...vocabulary.values()]
const byKey = new Map([...tasks, ...words].map(e => [e.key, e]))
const groups = [...lessons.map(l => l.exercises), ...course.units.map(unit => words.filter(w => w.unit === unit.id))]

function resolve(keys: string[]) {
  return keys.flatMap(key => byKey.get(key) ?? [])
}

function completed(p: Progress) {
  const done = new Set(p.done)
  return lessons.filter(lesson => done.has(lesson.id)).flatMap(lesson => lesson.exercises)
}

export function plan(p: Progress, now = Date.now()) {
  const scheduled = resolve(Object.keys(p.review))
    .sort((a, b) => p.review[a.key].due - p.review[b.key].due || p.review[a.key].level - p.review[b.key].level)
  const due = scheduled.filter(e => p.review[e.key].due <= now)
  const mistakes = resolve([...new Set(p.mistakes)])
  const related = mistakes.slice(0, 5).flatMap(e => groups.find(group => group.includes(e)) ?? [])
  // Every occurrence of a key resolves to the same task. Fill short rounds
  // with familiar material before drawing from the start of the course.
  const unseen = completed(p).filter(e => !p.review[e.key])
  const pool = [...new Set([...due, ...mistakes, ...related, ...unseen, ...scheduled, ...tasks])]
  return {
    due, mistakes,
    mix: pool.slice(0, Math.min(8, Math.max(6, due.length))),
    retry: [...new Set([...mistakes, ...related, ...pool])].slice(0, Math.min(8, Math.max(5, mistakes.length))),
    listen: pool.filter(e => e.kind === 'listen').slice(0, 6),
    speak: pool.filter(e => e.kind === 'speak').slice(0, 6),
    match: pool.filter(e => e.kind === 'match').slice(0, 8),
  }
}

export function rememberMiss(p: Progress, key: string): Progress {
  return p.mistakes.includes(key) ? p : { ...p, mistakes: [...p.mistakes, key] }
}

export function learnedWords(p: Progress) {
  const passed = resolve(Object.keys(p.review).filter(key => p.review[key].level > 0 && !key.startsWith('word:')))
  const lines = [...new Set([...completed(p), ...passed])]
    .flatMap(e => (e.pairs ?? [e]).map(line => phrase(line.it))).join('\n')
  return new Set(words.filter(w => p.review[w.key]?.level > 0 || lines.includes(phrase(w.it))).map(w => w.it))
}

const fold = (s: string) => s.toLowerCase().normalize('NFD')
  .replace(/[\p{M}'’‘]/gu, '').replace(/ß/g, 'ss').trim()

export function searchWords(source: Word[], query: string) {
  const term = fold(query)
  return term ? source.filter(w => fold(w.it).includes(term) || fold(w.de).includes(term)) : source
}

export function wordRound(selection: Word[]) {
  if (!selection.length || selection.length >= 5) return selection.slice(0, 8)
  const topics = new Set(selection.map(w => w.unit))
  const related = words.filter(w => topics.has(w.unit) && !selection.includes(w))
  return [...selection, ...related].slice(0, 5)
}

export function recall(card: Task, typed: string) {
  if (!typed.trim()) return null
  const example = tasks.find(e => e.it === card.it && e.de === card.de && e.alternatives?.length)
  return grade({ ...card, kind: 'type', alternatives: example?.alternatives }, typed)
}
