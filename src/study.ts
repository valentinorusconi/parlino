import type { Course, Exercise, Lesson } from './course/types'
import { clean, fold, sameWord, sameWords, type Folded, type Language } from './lang'
import type { Mode } from './progress'

export type Task = Exercise & { key: string }
export interface Session {
  course: string
  title: string
  id: string
  mode: Mode
  exercises: Task[]
  skip?: string[]
}
export function lessonTasks(lesson: Lesson): Task[] {
  return lesson.exercises.map((e, index) => ({ ...e, key: `${lesson.id}:${index}` }))
}
export function shuffle<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
export function tokens(text: string) {
  return text.replace(/[!?¿¡…,.:;„“”"«»]/gu, '').trim().split(/\s+/)
}
export function answer(e: Exercise) {
  return e.answer ?? (e.kind === 'choice' ? e.meaning : e.phrase)
}

export type Verdict = 'right' | 'accent' | 'typo' | 'wrong'
/**
 * Selected options and word tiles must match exactly. A typed or spoken reply
 * may also miss an accent, or contain one slip in a longer word. A slip never
 * counts when it produces another word of the course (chiamo/chiami) or
 * changes the last two letters, where grammatical endings sit.
 */
export function grade(e: Exercise, value: string, lang: Language, typed = false, known?: Set<string>): Verdict {
  const input = clean(value, lang)
  const allowed = [answer(e), ...e.alternatives ?? []]
  const joined = (text: string) => text.replace(/ /g, '')
  // A hyphenated answer may also be typed as one word: E-Mail = Email.
  if (allowed.some(a => clean(a, lang) === input || /[-‐–]/.test(a) && joined(clean(a, lang)) === joined(input))) return 'right'
  if (!typed) return 'wrong'
  const words = fold(value, lang)
  if (input.length > 3 && allowed.some(a => sameWords(fold(a, lang), words))) return 'accent'
  return allowed.some(a => slip(fold(a, lang), words, known)) ? 'typo' : 'wrong'
}
function slip(expected: Folded[], typed: Folded[], known?: Set<string>) {
  if (expected.length !== typed.length) return false
  const changed = expected.flatMap((word, i) => sameWord(word, typed[i]) ? [] : [i])
  if (changed.length !== 1) return false
  const [word, [slipped]] = [expected[changed[0]], typed[changed[0]]]
  return word.some(spelling => nearMiss(spelling, slipped)) && !known?.has(slipped)
}
function nearMiss(word: string, typed: string) {
  const n = word.length
  if (n < 5) return false
  let i = 0
  while (i < Math.min(n, typed.length) && word[i] === typed[i]) i++
  if (typed.length === n) {
    if (word.slice(i + 1) === typed.slice(i + 1)) return i < n - 2
    // Swapped neighbours, both before the last two letters.
    return i + 1 < n - 2 && word[i] === typed[i + 1] && word[i + 1] === typed[i] && word.slice(i + 2) === typed.slice(i + 2)
  }
  // A dropped or doubled letter in a run (caffè → cafè) belongs to the start of the run.
  const letter = typed.length === n - 1 ? word[i] : typed[i]
  let start = i
  while (start > 0 && word[start - 1] === letter) start--
  if (typed.length === n - 1) return word.slice(i + 1) === typed.slice(i) && start < n - 2
  if (typed.length === n + 1) return word.slice(i) === typed.slice(i + 1) && start < n - 2
  return false
}

/** Words of the language in a course, to tell a slip from a different word. */
const lexicons = new WeakMap<Course, Set<string>>()
export function lexicon(course: Course) {
  let words = lexicons.get(course)
  if (!words) {
    const texts: string[] = []
    for (const unit of course.units) {
      texts.push(...unit.words.map(word => word.phrase))
      for (const e of unit.lessons.flatMap(lesson => lesson.exercises)) {
        texts.push(e.phrase, ...(e.pairs ?? []).map(line => line.phrase), ...e.alternatives ?? [])
        if (e.kind !== 'choice' && e.kind !== 'story' && e.kind !== 'dialogue') texts.push(...e.distractors ?? [])
      }
    }
    words = new Set(texts.flatMap(text => fold(text, course.to).flat()))
    lexicons.set(course, words)
  }
  return words
}
export function initialRound(queue: Task[]) {
  return { queue, correct: 0, attempts: 0, combo: 0, missed: [] as string[], reviewed: [] as string[] }
}
export function advance(state: ReturnType<typeof initialRound>, correct: boolean, retry: boolean) {
  const [task, ...queue] = state.queue
  if (!correct && retry) queue.push(task)
  return {
    queue, attempts: state.attempts + 1, correct: state.correct + Number(correct),
    missed: correct || state.missed.includes(task.key) ? state.missed : [...state.missed, task.key],
    reviewed: [...new Set([...state.reviewed, task.key])],
    combo: correct ? state.combo + 1 : 0,
  }
}

let audio: AudioContext | undefined
export function chime(sound: 'right' | 'wrong' | 'win' | 'pair') {
  if (!window.AudioContext) return
  try {
    audio ??= new AudioContext()
  } catch {
    // A disabled audio device shouldn't prevent an answer from being graded.
    return
  }
  const ctx = audio
  if (ctx.state === 'suspended') void ctx.resume()
  const notes = { right: [660, 880], wrong: [294, 220], win: [523, 659, 784, 1047], pair: [740] }
  notes[sound].forEach((frequency, i) => {
    const t = ctx.currentTime + i * .11
    const gain = ctx.createGain()
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = frequency
    gain.gain.setValueAtTime(.001, t)
    gain.gain.exponentialRampToValueAtTime(.12, t + .01)
    gain.gain.exponentialRampToValueAtTime(.001, t + .38)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + .4)
  })
}
