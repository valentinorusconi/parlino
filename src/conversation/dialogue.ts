import type { Pair, Reply, Scenario } from '../course/types'
import { fillers, fold, sameWords, type Language } from '../lang'

export interface Session {
  scenario: Scenario
  lang: Language
  // A turn ID expects an answer. A final line from Pino closes the conversation.
  step: string | Pair
  history: { step: string; said: string; reply: Reply; firstTry: boolean }[]
  mistake?: { id?: string; reason: string; submitted: string }
}

export function begin(scenario: Scenario, lang: Language): Session {
  return { scenario, lang, step: 'start', history: [] }
}

// Accept a missing accent, keyboard punctuation and optional greetings or polite endings.
// Match the whole sentence: "non vorrei un caffè" is not a coffee order.
function normalize(text: string, lang: Language) {
  let words = fold(text, lang)
  if (lang === 'it' && sameWords(fold('mille grazie', lang), words)) return fold('grazie mille', lang)
  const { before, after } = fillers[lang]
  // A reply that is itself a courtesy phrase ("¡Muchas gracias!") is compared whole,
  // so half of it ("Muchas") doesn't count as a thank-you.
  if ([...before, ...after].some(phrase => sameWords(fold(phrase, lang), words))) return words
  for (const phrase of before.map(p => fold(p, lang))) {
    if (words.length > phrase.length && sameWords(phrase, words.slice(0, phrase.length))) words = words.slice(phrase.length)
  }
  // Longest first: "muchas gracias" before "gracias".
  for (const phrase of after.map(p => fold(p, lang)).sort((a, b) => b.length - a.length)) {
    if (words.length > phrase.length && sameWords(phrase, words.slice(-phrase.length))) {
      words = words.slice(0, -phrase.length)
      break
    }
  }
  return words
}

export function answer(session: Session, text: string): Session {
  const { scenario, step, history, lang } = session
  if (typeof step !== 'string') return session
  const turn = scenario.turns[step]
  const input = normalize(text, lang)
  const reply = turn.options.find(option =>
    sameWords(normalize(option.phrase, lang), input) ||
    ('variants' in option && option.variants.some(variant => sameWords(normalize(variant, lang), input)))
  )
  if (!reply || 'reason' in reply) {
    return { ...session, mistake: { id: reply?.id, reason: reply?.reason ?? '', submitted: text } }
  }
  return {
    scenario, lang,
    step: reply.next,
    history: [...history, { step, said: text.trim(), reply, firstTry: !session.mistake }],
  }
}

export function score({ history }: Session) {
  return { correct: history.filter(item => item.firstTry).length, total: history.length }
}
