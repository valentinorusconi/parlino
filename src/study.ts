import type { Exercise, Lesson } from './course/types'
import type { Mode } from './progress'

export type Task = Exercise & { key: string }
export interface Session {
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
  return text.replace(/[!?…,.:;„“"«»]/gu, '').trim().split(/\s+/)
}
export function answer(e: Exercise) {
  return e.answer ?? (e.kind === 'choice' || e.kind === 'image' ? e.de : e.it)
}
function normalize(text: string) {
  return tokens(text.normalize('NFC').toLocaleLowerCase().replace(/[‘’`´]/g, "'")).join(' ')
    .replace(/\s*'\s*/g, "'")
}
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '')
export function grade(e: Exercise, value: string) {
  const input = normalize(value)
  const allowed = [answer(e), ...e.alternatives ?? []].map(normalize)
  if (allowed.includes(input)) return 'right'
  if (input.length > 3 && allowed.some(a => plain(input) === plain(a))) return 'accent'
  return 'wrong'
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
