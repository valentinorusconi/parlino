import { describe, expect, test } from 'vitest'
import { answer as reply, begin, score, type Session } from '../conversation/dialogue'
import { uiLanguages } from '../lang'
import { courseIds, languages, loadCourse } from './index'
import type { Course, Pair } from './types'

// Every course directory gets the same checks. Run one course with
// `npx vitest run src/course -t de-it`.
const courses = await Promise.all(courseIds.map(loadCourse))
const key = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const pictures = ['coffee', 'ice', 'pizza', 'bread', 'apple', 'water', 'train', 'home', 'book', 'heart',
  'flag', 'cup', 'shop', 'fire', 'medal']

function distinct(values: string[], context: string) {
  const keys = values.map(key)
  expect(keys, context).not.toContain('')
  expect(new Set(keys).size, context).toBe(values.length)
}
/** Where `word` occurs in `text`: exactly once, and not as part of a longer word. */
function wholeWord(text: string, word: string, context: string) {
  const at = text.indexOf(word)
  expect(at, context).toBeGreaterThanOrEqual(0)
  expect(text.indexOf(word, at + 1), context).toBe(-1)
  expect(text.slice(0, at), context).not.toMatch(/[\p{L}\p{N}]$/u)
  expect(text.slice(at + word.length), context).not.toMatch(/^[\p{L}\p{N}]/u)
  return at
}
function checkPair(pair: Pair, context: string) {
  expect(pair.phrase.trim(), context).not.toBe('')
  expect(pair.meaning.trim(), context).not.toBe('')
}

test('every course directory is a known language pair', () => {
  expect(courseIds).toContain('de-it')
  for (const course of courses) {
    const { from, to } = languages(course.id)
    expect(course).toMatchObject({ from, to })
    expect(uiLanguages).toContain(from)
    expect(from).not.toBe(to)
  }
})

describe.each(courses.map(course => [course.id, course] as [string, Course]))('%s', (_, course) => {
  const lessons = course.units.flatMap(unit => unit.lessons)

  test('the learning path has stable, unique unit and lesson keys and covers all exercise modes', () => {
    expect(course.units.length).toBeGreaterThanOrEqual(6)
    const ids = [...course.units, ...lessons].map(item => item.id)
    distinct(ids, 'path IDs')
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/)
    const kinds = lessons.flatMap(lesson => lesson.exercises.map(ex => ex.kind))
    expect(new Set(kinds)).toEqual(new Set([
      'choice', 'bank', 'type', 'listen', 'speak', 'match', 'gap', 'story', 'image', 'dialogue',
    ]))
  })

  test('Pino greets the learner on the map and offers words of the day', () => {
    expect(course.sayings).toHaveLength(8)
    for (const saying of course.sayings) expect(saying.trim()).not.toBe('')
    expect(course.daily.length).toBeGreaterThanOrEqual(7)
    for (const [phrase, meaning, picture] of course.daily) {
      checkPair({ phrase, meaning }, phrase)
      expect(pictures).toContain(picture)
    }
    distinct(course.daily.map(([phrase]) => phrase), 'daily')
  })

  test('a new learner can complete the first lesson without a microphone or free typing', () => {
    const exercises = course.units[0].lessons[0].exercises
    expect(exercises[0].kind).toBe('choice')
    expect(exercises.length).toBeLessThanOrEqual(6)
    expect(exercises.some(ex => ex.kind === 'speak' || ex.kind === 'type')).toBe(false)
  })

  test('vocabulary has one translation per entry and every entry comes up in its unit', () => {
    const meanings = new Map<string, string>()
    for (const unit of course.units) {
      expect(unit.words.length).toBeGreaterThanOrEqual(18)
      expect(unit.words.length).toBeLessThanOrEqual(25)
      distinct(unit.words.map(word => word.phrase), unit.id)
      for (const { phrase, meaning } of unit.words) {
        expect(meanings.get(key(phrase)) ?? meaning, phrase).toBe(meaning)
        meanings.set(key(phrase), meaning)
      }
    }
    for (const unit of course.units) {
      const exercises = unit.lessons.flatMap(lesson => lesson.exercises)
      const lines = exercises.flatMap(ex => ex.pairs ?? [ex])
      // The practice center tracks learned words in exercise text and transcript lines.
      const text = lines.map(line => ` ${key(line.phrase)} `)
      for (const word of unit.words) {
        checkPair(word, unit.id)
        expect(text.some(line => line.includes(` ${key(word.phrase)} `)), `${unit.id}: ${word.phrase}`).toBe(true)
      }
      for (const { phrase, meaning } of lines) {
        expect(meanings.get(key(phrase)) ?? meaning, phrase).toBe(meaning)
      }
    }
  })

  test('production builds on familiar words and previously modeled phrases', () => {
    const phrases = new Set<string>()
    const words = new Set<string>()
    for (const lesson of lessons) {
      for (const ex of lesson.exercises) {
        if (ex.kind === 'type') expect(phrases, lesson.id).toContain(key(ex.phrase))
        if (ex.kind === 'bank') {
          // A name like Pino may already be given in the prompt.
          const given = key(ex.meaning).split(' ')
          for (const word of key(ex.phrase).split(' ')) {
            expect(words.has(word) || given.includes(word), `${lesson.id}: ${word}`).toBe(true)
          }
        }
        for (const line of ex.pairs ?? [ex]) {
          phrases.add(key(line.phrase))
          for (const word of key(line.phrase).split(' ')) words.add(word)
        }
      }
    }
  })

  for (const unit of course.units) {
    test(`${unit.id}: guides and six short lessons with a story and conversation`, () => {
      expect(unit.tips.length).toBeGreaterThanOrEqual(2)
      for (const tip of unit.tips) {
        expect(tip.title.trim()).not.toBe('')
        expect(tip.text.trim()).not.toBe('')
      }
      expect(unit.lessons.map(lesson => lesson.icon)).toEqual([
        'star', 'star', 'headphones', 'book', 'talk', 'trophy',
      ])
      expect(unit.lessons[2].exercises.some(ex => ex.kind === 'listen')).toBe(true)
      expect(unit.lessons[3].exercises.some(ex => ex.kind === 'story')).toBe(true)
      expect(unit.lessons[4].exercises.some(ex => ex.kind === 'dialogue')).toBe(true)
      for (const lesson of unit.lessons) {
        expect(lesson.title.trim()).not.toBe('')
        expect(lesson.exercises.length, lesson.id).toBeGreaterThanOrEqual(5)
        expect(lesson.exercises.length, lesson.id).toBeLessThanOrEqual(7)
      }
    })

    test(`${unit.id}: every exercise can be rendered and solved without colliding answers`, () => {
      for (const lesson of unit.lessons) {
        for (const ex of lesson.exercises) {
          const context = `${lesson.id}: ${ex.phrase}`
          const pairs = ex.pairs ?? []
          checkPair(ex, context)
          expect(ex.tip.trim(), context).not.toBe('')
          if (ex.kind === 'match') {
            expect(pairs, context).toHaveLength(4)
            distinct(pairs.map(pair => pair.phrase), context)
            distinct(pairs.map(pair => pair.meaning), context)
            continue
          }
          const answer = ex.answer ?? (ex.kind === 'choice' ? ex.meaning : ex.phrase)
          const wrong = ex.distractors ?? []
          distinct([answer, ...(ex.alternatives ?? []), ...wrong], context)
          if (ex.kind === 'speak' || ex.kind === 'type') {
            expect(answer, context).toBe(ex.phrase)
            continue
          }
          expect(wrong.length, context).toBeGreaterThanOrEqual(2)
          if (ex.kind === 'listen' || ex.kind === 'bank') {
            expect(answer, context).toBe(ex.phrase)
            const chips = key(answer).split(' ')
            for (const chip of wrong) {
              expect(chip, context).not.toMatch(/\s/)
              expect(chips, context).not.toContain(key(chip))
            }
            for (const variant of ex.alternatives ?? []) {
              expect(key(variant).split(' ').sort(), context).toEqual(chips.slice().sort())
            }
          } else if (ex.kind === 'gap') {
            expect(ex.answer?.trim(), context).toBeTruthy()
            const at = wholeWord(ex.phrase, answer, context)
            expect(ex.prompt, context).toBe(`${ex.phrase.slice(0, at)}___${ex.phrase.slice(at + answer.length)}`)
          } else if (ex.kind === 'image') {
            expect(pictures, context).toContain(ex.image)
            expect(ex.answer, context).toBe(ex.phrase)
          } else if (ex.kind === 'choice') {
            expect(answer, context).toBe(ex.meaning)
          } else {
            expect(ex.prompt?.trim(), context).toBeTruthy()
            expect(ex.answer?.trim(), context).toBeTruthy()
            expect(pairs.length, context).toBeGreaterThanOrEqual(2)
            for (const line of pairs) checkPair(line, context)
          }
        }
      }
    })
  }

  test('offers at least five distinct conversations', () => {
    const ids = new Set(course.talks.map(scene => scene.id))
    expect(ids.size).toBe(course.talks.length)
    expect(ids.size).toBeGreaterThanOrEqual(5)
  })

  for (const scene of course.talks) {
    test(`${scene.id}: every route branches, accepts its variants and reaches a bilingual ending`, () => {
      const visited = new Set<string>()
      function explore(session: Session) {
        const { step, history } = session
        if (typeof step !== 'string') {
          checkPair(step, scene.id)
          expect(score(session)).toEqual({ correct: scene.length, total: scene.length })
          return
        }
        expect(history.map(item => item.step)).not.toContain(step)
        visited.add(step)
        const turn = scene.turns[step]
        expect(turn, `Missing turn: ${step}`).toBeDefined()
        for (const text of [turn.phrase, turn.meaning, turn.task, turn.hint]) expect(text.trim()).toBeTruthy()
        expect(new Set(turn.options.map(option => option.id)).size).toBe(turn.options.length)
        const replies = turn.options.filter(option => 'next' in option)
        expect(replies.length).toBeGreaterThanOrEqual(2)
        const responses = replies.map(({ next }) => typeof next === 'string' ? scene.turns[next]?.phrase : next.phrase)
        expect(new Set(responses).size).toBeGreaterThanOrEqual(2)
        expect(turn.options.length).toBeGreaterThan(replies.length)

        for (const option of turn.options) {
          expect(option.meaning.trim()).toBeTruthy()
          const next = reply(session, option.phrase)
          if ('reason' in option) {
            expect(option.reason.trim()).toBeTruthy()
            expect(next.step).toBe(step)
            expect(next.mistake?.reason).toBe(option.reason)
            continue
          }
          expect(next.history.at(-1)?.reply.id).toBe(option.id)
          for (const text of option.variants) {
            expect(reply(session, text).history.at(-1)?.reply.id, text).toBe(option.id)
          }
          explore(next)
        }
      }
      explore(begin(scene, course.to))
      expect(visited).toEqual(new Set(Object.keys(scene.turns)))
    })
  }
})
