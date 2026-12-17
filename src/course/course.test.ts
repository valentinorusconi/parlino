import { expect, test } from 'vitest'
import { course } from './index'
import type { Pair } from './types'

const lessons = course.units.flatMap(unit => unit.lessons)
const key = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

function distinct(values: string[], context: string) {
  const keys = values.map(key)
  expect(keys, context).not.toContain('')
  expect(new Set(keys).size, context).toBe(values.length)
}

test('the learning path has stable, unique unit and lesson keys and covers all exercise modes', () => {
  expect(course).toMatchObject({ id: 'de-it', from: 'de-DE', to: 'it-IT', name: 'Italienisch' })
  expect(course.units).toHaveLength(8)
  const ids = [...course.units, ...lessons].map(item => item.id)
  distinct(ids, 'path IDs')
  for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/)
  const kinds = lessons.flatMap(lesson => lesson.exercises.map(ex => ex.kind))
  expect(new Set(kinds)).toEqual(new Set([
    'choice', 'bank', 'type', 'listen', 'speak', 'match', 'gap', 'story', 'image', 'dialogue',
  ]))
})

test('a new learner can complete the first lesson without a microphone or free typing', () => {
  const first = course.units[0]
  expect(first.title).toBe('Begrüße andere')
  const exercises = first.lessons[0].exercises
  expect(exercises[0]).toMatchObject({ kind: 'choice', it: 'Ciao!', de: 'Hallo!' })
  expect(exercises.length).toBeLessThanOrEqual(6)
  expect(exercises.some(ex => ex.kind === 'speak' || ex.kind === 'type')).toBe(false)
})

test('vocabulary has one translation per entry and every entry comes up in its unit', () => {
  const meanings = new Map<string, string>()
  for (const unit of course.units) {
    expect(unit.words.length).toBeGreaterThanOrEqual(18)
    expect(unit.words.length).toBeLessThanOrEqual(25)
    distinct(unit.words.map(word => word.it), unit.id)
    for (const { it, de } of unit.words) {
      expect(meanings.get(key(it)) ?? de, it).toBe(de)
      meanings.set(key(it), de)
    }
  }
  for (const unit of course.units) {
    const exercises = unit.lessons.flatMap(lesson => lesson.exercises)
    const lines = exercises.flatMap(ex => ex.pairs ?? [ex])
    // The practice center tracks learned words in exercise text and transcript lines.
    const text = lines.map(line => ` ${key(line.it)} `)
    for (const word of unit.words) {
      checkPair(word, unit.id)
      expect(text.some(line => line.includes(` ${key(word.it)} `)), `${unit.id}: ${word.it}`).toBe(true)
    }
    for (const { it, de } of lines) {
      expect(meanings.get(key(it)) ?? de, it).toBe(de)
    }
  }
})

test('production builds on familiar words and previously modeled phrases', () => {
  const phrases = new Set<string>()
  const words = new Set<string>()
  for (const lesson of lessons) {
    for (const ex of lesson.exercises) {
      if (ex.kind === 'type') expect(phrases, lesson.id).toContain(key(ex.it))
      if (ex.kind === 'bank') {
        // A name like Pino may already be given in the German prompt.
        const given = key(ex.de).split(' ')
        for (const word of key(ex.it).split(' ')) {
          expect(words.has(word) || given.includes(word), `${lesson.id}: ${word}`).toBe(true)
        }
      }
      for (const line of ex.pairs ?? [ex]) {
        phrases.add(key(line.it))
        for (const word of key(line.it).split(' ')) words.add(word)
      }
    }
  }
})

function checkPair(pair: Pair, context: string) {
  expect(pair.it.trim(), context).not.toBe('')
  expect(pair.de.trim(), context).not.toBe('')
}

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
        const context = `${lesson.id}: ${ex.it}`
        const pairs = ex.pairs ?? []
        checkPair(ex, context)
        expect(ex.tip.trim(), context).not.toBe('')
        if (ex.kind === 'match') {
          expect(pairs, context).toHaveLength(4)
          distinct(pairs.map(pair => pair.it), context)
          distinct(pairs.map(pair => pair.de), context)
          continue
        }
        const answer = ex.answer ?? (ex.kind === 'choice' ? ex.de : ex.it)
        const wrong = ex.distractors ?? []
        distinct([answer, ...(ex.alternatives ?? []), ...wrong], context)
        if (ex.kind === 'speak' || ex.kind === 'type') {
          expect(answer, context).toBe(ex.it)
          continue
        }
        expect(wrong.length, context).toBeGreaterThanOrEqual(2)
        if (ex.kind === 'listen' || ex.kind === 'bank') {
          expect(answer, context).toBe(ex.it)
          const chips = key(answer).split(' ')
          for (const chip of wrong) {
            expect(chip, context).not.toMatch(/\s/)
            expect(chips, context).not.toContain(key(chip))
          }
          for (const variant of ex.alternatives ?? []) {
            expect(key(variant).split(' ').sort(), context).toEqual(chips.slice().sort())
          }
        } else if (ex.kind === 'gap') {
          expect(ex.prompt?.split('___'), context).toHaveLength(2)
          expect(ex.answer?.trim(), context).toBeTruthy()
          expect(ex.prompt?.replace('___', answer), context).toBe(ex.it)
        } else if (ex.kind === 'image') {
          expect(ex.image, context).toBeTruthy()
          expect(ex.answer, context).toBe(ex.it)
        } else if (ex.kind === 'choice') {
          expect(answer, context).toBe(ex.de)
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
