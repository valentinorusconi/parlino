import { describe, expect, it } from 'vitest'
import { course } from '../course/de-it'
import { complete, courseOf, fresh, inCourse, rememberMiss, type Progress } from '../progress'
import { advance, initialRound } from '../study'
import { deck, learnedWords, plan, recall, searchWords, wordRound } from './practice'

const now = new Date(2026, 5, 17, 13).getTime()
const first = course.units[0].lessons[0]
const d = deck(course)
const { words, stories } = d
const state = (p: Progress) => courseOf(p, 'de-it')

describe('practice sessions', () => {
  it('gives a beginner a free round and keeps each skill drill on task', () => {
    const p = { ...fresh(now), hearts: 0 }
    const { mix, listen, speak, match, mistakes } = plan(d, state(p), now)
    expect(mistakes).toEqual([])
    expect(mix[0]).toMatchObject({ ...first.exercises[0], key: `${first.id}:0` })
    expect(listen.every(e => e.kind === 'listen')).toBe(true)
    expect(speak.every(e => e.kind === 'speak')).toBe(true)
    expect(match.every(e => e.kind === 'match' && e.pairs?.length === 4)).toBe(true)
    for (const tasks of [mix, listen, speak, match]) {
      expect(tasks.length).toBeGreaterThanOrEqual(5)
      expect(tasks.length).toBeLessThanOrEqual(8)
      expect(new Set(tasks.map(e => e.key)).size).toBe(tasks.length)
    }
  })

  it('reviews overdue items oldest first, including today, ignoring obsolete keys', () => {
    const keys = first.exercises.map((_, i) => `${first.id}:${i}`)
    const s = {
      done: [], mistakes: ['removed', keys[4], keys[4]],
      review: {
        [keys[0]]: { level: 3, due: now + 1000 }, [keys[3]]: { level: 2, due: now },
        [keys[4]]: { level: 0, due: now - 1000 }, removed: { level: 0, due: 0 },
      },
    }
    const { due, mix, mistakes, retry } = plan(d, s, now)
    expect(due.map(e => e.key)).toEqual([keys[4], keys[3]])
    expect(mix.slice(0, 2)).toEqual(due)
    expect(mistakes.map(e => e.key)).toEqual([keys[4]])
    expect(retry[0]).toEqual(mistakes[0])
    expect(new Set(retry.map(e => e.key)).size).toBeGreaterThanOrEqual(5)
  })

  it('replays a single intact story in authored order, with its original review keys', () => {
    const lesson = course.units[1].lessons.find(l => l.icon === 'book')!
    const story = stories.find(s => s.id === lesson.id)!
    expect(story.exercises).toEqual(lesson.exercises.map((e, i) => ({ ...e, key: `${lesson.id}:${i}` })))
  })

  it('keeps short error reviews on topic even when a lesson was interrupted', () => {
    const lesson = course.units[2].lessons[0]
    const { retry } = plan(d, { done: [], review: {}, mistakes: [`${lesson.id}:2`] }, now)
    expect(retry[0].key).toBe(`${lesson.id}:2`)
    expect(retry.every(e => e.key.startsWith(`${lesson.id}:`))).toBe(true)
  })
})

describe('vocabulary', () => {
  it('only counts encountered entries, including pairs, even without completing a whole unit', () => {
    expect(learnedWords(d, { done: [], review: {}, mistakes: [] }).size).toBe(0)
    const learned = learnedWords(d, { done: [first.id], review: {}, mistakes: [] })
    expect(learned.has('Ciao!')).toBe(true)
    expect(learned.has('Buonasera!')).toBe(false)
    expect(learned.has('il caffè')).toBe(false)
    const cafe = course.units[1].lessons.find(lesson => lesson.icon === 'book')!
    const review = { [`${cafe.id}:${cafe.exercises.findIndex(e => e.kind === 'match')}`]: { level: 1, due: now } }
    expect(learnedWords(d, { done: [first.id], review, mistakes: [] }).has('lo zucchero')).toBe(true)
  })

  it('finds German or Italian text with keyboard accents and apostrophes omitted', () => {
    expect(searchWords(words, '  CAFFE ')).toContainEqual(expect.objectContaining({ phrase: 'il caffè' }))
    expect(searchWords(words, 'wasser')).toContainEqual(expect.objectContaining({ phrase: "l'acqua" }))
    expect(searchWords(words, 'L’acqua')).toEqual(searchWords(words, 'lacqua'))
    expect(searchWords(words, 'xyzxyz')).toHaveLength(0)
  })

  it('turns a small selection into a solvable round, and resolves missed words in later sessions', () => {
    const selected = words.find(word => word.phrase === 'il caffè')!
    const tasks = wordRound(d, [selected])
    expect(tasks).toHaveLength(5)
    expect(tasks[0].key).toBe('word:il caffè')
    expect(new Set(tasks.map(e => e.key)).size).toBe(tasks.length)
    const p = complete(fresh(now), {
      course: 'de-it', id: 'vocabulary', mode: 'practice', correct: 5, attempts: 6, seconds: 40,
      missed: [tasks[0].key], reviewed: tasks.map(e => e.key),
    }, now)
    const next = plan(d, state(p), now)
    expect(next.retry[0]).toEqual(tasks[0])
    expect(next.due).toEqual([tasks[0]])
    expect(learnedWords(d, state(p)).has(tasks[1].phrase)).toBe(true)
    expect(learnedWords(d, state(p)).has(selected.phrase)).toBe(false)
  })

  it('gives every entry a persistent, unique key and distinct German answer options', () => {
    expect(new Set(words.map(word => word.key)).size).toBe(words.length)
    for (const word of words) {
      expect(word.key.length).toBeLessThanOrEqual(128)
      expect(word.kind).toBe('choice')
      const options = [word.meaning, ...word.distractors!]
      expect(new Set(options).size).toBe(options.length)
      expect(options.length).toBeGreaterThanOrEqual(3)
    }
  })

  it('checks Italian recall instead of German recognition and revisits a missed card', () => {
    const coffee = words.find(w => w.phrase === 'il caffè')!
    const other = words[0]
    const round = initialRound([coffee, other])
    expect(recall(d, coffee, '  ')).toBeNull()
    expect(recall(d, coffee, 'il caffe')).toBe('accent')
    const result = recall(d, coffee, 'der Kaffee')
    expect(result).toBe('wrong')
    const retry = advance(round, result !== 'wrong', true)
    expect(retry.queue).toEqual([other, coffee])
    const last = advance(retry, true, true)
    expect(recall(d, last.queue[0], 'IL CAFFÈ!')).toBe('right')
    const done = advance(last, true, true)
    expect(done.queue).toHaveLength(0)
    expect(done.missed).toEqual([coffee.key])
  })

  it('also carries a difficult flashcard into the next graded practice without granting XP', () => {
    const card = words.find(w => w.phrase === 'il caffè')!
    const p = rememberMiss(rememberMiss(fresh(now), 'de-it', card.key), 'de-it', card.key)
    expect(state(p).mistakes).toEqual([card.key])
    expect(p.xp).toBe(0)
    const { retry } = plan(d, state(p), now)
    expect(retry[0]).toEqual(card)
    expect(retry.every(e => words.some(w => w.key === e.key && w.unit === card.unit))).toBe(true)
    const resolved = complete(p, {
      course: 'de-it', id: 'practice', mode: 'practice', correct: 5, attempts: 5, missed: [],
      reviewed: retry.map(e => e.key), seconds: 30,
    }, now)
    expect(state(resolved).mistakes).toEqual([])
    expect(inCourse(resolved, 'en-es', c => c)).toBe(resolved)
  })
})
