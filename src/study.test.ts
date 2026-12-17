import { expect, it } from 'vitest'
import type { Exercise } from './course/types'
import { advance, answer, grade, initialRound, tokens } from './study'

const e: Exercise = { kind: 'bank', phrase: 'Un caffè, per favore!', meaning: 'Einen Kaffee, bitte!', tip: '' }
it('respects apostrophes and distinctions, tolerates punctuation, and offers spelling feedback', () => {
  expect(grade(e, 'un CAFFÈ per favore.', 'it')).toBe('right')
  expect(grade(e, 'un caffe per favore', 'it', true)).toBe('accent')
  expect(grade(e, 'un caffe per favore', 'it')).toBe('wrong')
  expect(grade(e, 'una caffè per favore', 'it', true)).toBe('wrong')
  expect(grade({ ...e, phrase: 'Dov’è?' }, "Dov'è", 'it')).toBe('right')
  expect(grade({ ...e, phrase: 'È' }, 'e', 'it', true)).toBe('wrong')
  expect(grade({ ...e, alternatives: ['Un caffè, grazie!'] }, 'Un caffè grazie', 'it')).toBe('right')
  expect(answer({ ...e, kind: 'choice' })).toBe(e.meaning)
  expect(tokens("Ciao, ciao! Un po' d’acqua.")).toEqual(['Ciao', 'ciao', 'Un', "po'", 'd’acqua'])
  expect(tokens('¡Hola! ¿Qué tal?')).toEqual(['Hola', 'Qué', 'tal'])
})
it('forgives one slip in a longer typed word, but not a wrong ending or another word', () => {
  const day: Exercise = { kind: 'type', phrase: 'Buongiorno, Anna!', meaning: 'Guten Tag, Anna!', tip: '' }
  expect(grade(day, 'Bongiorno, Anna', 'it', true)).toBe('typo')
  expect(grade(day, 'Buongirono anna', 'it', true)).toBe('typo')
  expect(grade(day, 'Bongiorno, Anna', 'it')).toBe('wrong')
  expect(grade(day, 'Bongiorno, Ana', 'it', true)).toBe('wrong')
  expect(grade(day, 'Buongiorni, Anna', 'it', true)).toBe('wrong')
  const name: Exercise = { kind: 'type', phrase: 'Mi chiamo Anna.', meaning: 'Ich heiße Anna.', tip: '' }
  expect(grade(name, 'Mi chiami Anna', 'it', true)).toBe('wrong')
  expect(grade(name, 'Mi chaimo Anna', 'it', true)).toBe('typo')
  expect(grade(name, 'Mi chiamio Anna', 'it', true, new Set(['chiamio']))).toBe('wrong')
  // Swapped letters count only before the ending.
  expect(grade(day, 'Buongioron, Anna', 'it', true)).toBe('wrong')
  expect(grade({ ...day, phrase: 'Wir gehen.' }, 'Wir gehne', 'de', true)).toBe('wrong')
  expect(grade({ ...day, phrase: '¿Hablas inglés?' }, 'hablsa ingles', 'es', true)).toBe('wrong')
  const coffee: Exercise = { kind: 'type', phrase: 'Ich hätte gern einen Kaffee.', meaning: 'I’d like a coffee.', tip: '' }
  expect(grade(coffee, 'Ich haette gern einen Kaffee', 'de', true)).toBe('accent')
  expect(grade(coffee, 'Ich hätte gern einen Kafee', 'de', true)).toBe('typo')
  expect(grade(coffee, 'Ich hätte gern einen Kaffees', 'de', true)).toBe('wrong')
  const street: Exercise = { kind: 'type', phrase: 'die Straße', meaning: 'the street', tip: '' }
  expect(grade(street, 'die Strasse', 'de', true)).toBe('accent')
})
it('accepts ae, a and ss for German umlauts and ß, but only where the answer has them', () => {
  const name: Exercise = { kind: 'type', phrase: 'Das ist Frau Müller.', meaning: 'This is Mrs Müller.', tip: '' }
  expect(grade(name, 'Das ist Frau Mueller', 'de', true)).toBe('accent')
  expect(grade(name, 'Das ist Frau Muller', 'de', true)).toBe('accent')
  expect(grade({ ...name, phrase: 'Schöne Grüße aus München!' }, 'Schoene Grusse aus Muenchen', 'de', true)).toBe('accent')
  expect(grade({ ...name, phrase: 'Fünf Minuten.' }, 'fuenf Minuten', 'de', true)).toBe('accent')
  expect(grade({ ...name, phrase: 'Die blaue Jacke' }, 'Die blau Jacke', 'de', true)).toBe('wrong')
  expect(grade({ ...name, phrase: 'Eine neue Wohnung' }, 'eine neu Wohnung', 'de', true)).toBe('wrong')
  expect(grade({ ...name, phrase: 'Das Feuer' }, 'das Feur', 'de', true)).toBe('wrong')
  expect(grade({ ...name, phrase: 'Das ist schön.' }, 'Das ist schon', 'de', true)).toBe('accent')
  expect(grade({ ...name, phrase: 'Ich bin schon da.' }, 'Ich bin schön da', 'de', true)).toBe('wrong')
  expect(grade({ ...name, phrase: 'Wir backen Kuchen.' }, 'Wir backen Küchen', 'de', true, new Set(['küchen']))).toBe('wrong')
})
it('accepts English contractions and Spanish punctuation in either form', () => {
  const name: Exercise = { kind: 'type', phrase: "I'm Anna and I don't eat meat.", meaning: '', tip: '' }
  expect(grade(name, 'I am Anna and I do not eat meat', 'en')).toBe('right')
  expect(grade({ ...name, phrase: 'I am Anna.' }, "I'm Anna", 'en')).toBe('right')
  expect(grade({ ...name, phrase: "I'd like a coffee, please." }, 'I would like a coffee please', 'en')).toBe('right')
  const hello: Exercise = { kind: 'type', phrase: '¿Cómo estás?', meaning: 'How are you?', tip: '' }
  expect(grade(hello, 'cómo estás', 'es')).toBe('right')
  expect(grade(hello, 'como estas', 'es', true)).toBe('accent')
  expect(grade({ ...hello, phrase: 'mañana' }, 'manana', 'es', true)).toBe('accent')
})
it('requires correction, remembers first mistakes and ends once the queue is cleared', () => {
  const round = initialRound([{ ...e, key: 'a' }, { ...e, key: 'b' }])
  const missed = advance(round, false, true)
  expect(missed.queue.map(q => q.key)).toEqual(['b', 'a'])
  const done = advance(advance(missed, true, true), true, true)
  expect(done.queue).toHaveLength(0)
  expect(done.missed).toEqual(['a'])
  expect(done.attempts).toBe(3)
  expect(done.correct).toBe(2)
  expect(advance(round, false, false).queue).toHaveLength(1)
})
it('treats hyphens as optional and number words like digits', () => {
  const trip: Exercise = { kind: 'type', phrase: 'Hin- und Rückfahrt, bitte.', meaning: 'Round trip, please.', tip: '' }
  expect(grade(trip, 'Hin und Rückfahrt bitte', 'de')).toBe('right')
  expect(grade({ ...trip, phrase: 'Meine E-Mail' }, 'meine email', 'de')).toBe('right')
  expect(grade({ ...trip, phrase: 'Meine E-Mail' }, 'meine e mail', 'de')).toBe('right')
  expect(grade({ ...trip, phrase: 'A round-trip ticket' }, 'a round trip ticket', 'en')).toBe('right')
  expect(grade({ ...trip, phrase: 'Cinque minuti a piedi.' }, '5 minuti a piedi', 'it', true)).toBe('right')
  expect(grade({ ...trip, phrase: 'Two apples, please.' }, '2 apples please', 'en', true)).toBe('right')
  expect(grade({ ...trip, phrase: 'Fünf Minuten.' }, 'funf Minuten', 'de', true)).toBe('accent')
  expect(grade({ ...trip, phrase: 'Fünf Minuten.' }, '5 Minuten', 'de', true)).toBe('right')
  expect(grade({ ...trip, phrase: 'Dieciséis años.' }, 'dieciseis años', 'es', true)).toBe('accent')
  expect(grade({ ...trip, phrase: 'Sei italiano?' }, 'Sei italiano', 'it')).toBe('right')
  expect(grade({ ...trip, phrase: 'Tre mele.' }, 'Due mele', 'it', true)).toBe('wrong')
})
