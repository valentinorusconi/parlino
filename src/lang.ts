/** Languages Parlino teaches. */
export type Language = 'de' | 'en' | 'es' | 'it'
/** Languages of the interface, explanations and translations. */
export type UiLanguage = 'de' | 'en' | 'it'
export const uiLanguages: UiLanguage[] = ['de', 'en', 'it']

/** Pronunciation and speech recognition use these regional variants. */
export const locales: Record<Language, string> = { de: 'de-DE', en: 'en-US', es: 'es-MX', it: 'it-IT' }

/** Extra keys shown under a text field when typing the language. */
export const letters: Record<Language, string[]> = {
  de: ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'],
  en: [],
  es: ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡'],
  it: ['à', 'è', 'é', 'ì', 'ò', 'ù', '’'],
}

/** Pick an interface language from the browser preferences. */
export function preferredUi(languages: readonly string[] = globalThis.navigator?.languages ?? []): UiLanguage {
  for (const tag of languages) {
    const code = tag.slice(0, 2).toLowerCase()
    if ((uiLanguages as string[]).includes(code)) return code as UiLanguage
  }
  return 'en'
}

/**
 * Lowercase words separated by single spaces; keeps accents. Hyphens count as
 * spaces (round-trip = round trip) and number words as digits, because speech
 * recognition often writes "5 minutes" for "five minutes".
 */
export function clean(text: string, lang: Language) {
  let result = text.normalize('NFC').toLocaleLowerCase(locales[lang]).replace(/[‘’`´]/g, "'")
    .replace(/[!?¿¡…,.:;„“”"«»]/gu, ' ').replace(/[-‐–]/g, ' ').replace(/\s*'\s*/g, "'")
    .replace(/\s+/g, ' ').trim()
  if (lang === 'en') {
    for (const [pattern, full] of contractions) result = result.replace(pattern, full)
  }
  return digits(result, lang)
}

const counting: Record<Language, string> = {
  de: 'null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn zwanzig',
  en: 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty',
  es: 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte',
  it: 'zero uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici diciassette diciotto diciannove venti',
}
const tens: Record<Language, string> = {
  de: 'dreißig vierzig fünfzig sechzig siebzig achtzig neunzig hundert',
  en: 'thirty forty fifty sixty seventy eighty ninety hundred',
  es: 'treinta cuarenta cincuenta sesenta setenta ochenta noventa cien',
  it: 'trenta quaranta cinquanta sessanta settanta ottanta novanta cento',
}
/** Ways to type ä (also ö and ü): as it is, as ae, or as a. */
const spellings = ['ä', 'ae', 'a'] as const
type Spelling = typeof spellings[number]

/** Number words and their values, written exactly (clean) or in any folded spelling. */
function numberWords(loose: boolean) {
  return Object.fromEntries((Object.keys(counting) as Language[]).map(lang => {
    const words = new Map<string, string>()
    const add = (word: string, value: number) => {
      for (const form of loose ? spellings.map(spelling => plain(word, lang, spelling)) : [word]) words.set(form, String(value))
    }
    counting[lang].split(' ').forEach((word, n) => add(word, n))
    tens[lang].split(' ').forEach((word, n) => add(word, n === 7 ? 100 : (n + 3) * 10))
    return [lang, words]
  })) as Record<Language, Map<string, string>>
}
const exact = numberWords(false)
const loose = numberWords(true)
function digits(text: string, lang: Language, words = exact) {
  return text.split(' ').map(word => words[lang].get(word) ?? word).join(' ')
}
function plain(text: string, lang: Language, spelling: Spelling) {
  let result = text.normalize('NFD')
  if (lang === 'de') {
    result = result.replace(/ß/g, 'ss').replace(/([aou])\u0308/g, (umlaut, vowel) =>
      spelling === 'ae' ? `${vowel}e` : spelling === 'a' ? vowel : umlaut.normalize('NFC'))
  }
  return result.replace(/\p{M}/gu, '').replace(/'/g, '')
}

// Accept the short and the long form of common English contractions alike.
const contractions: [RegExp, string][] = [
  [/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/\blet's\b/g, 'let us'],
  [/n't\b/g, ' not'], [/'re\b/g, ' are'], [/'m\b/g, ' am'], [/'ll\b/g, ' will'], [/'ve\b/g, ' have'],
  // At this level "I'd" almost always means "I would" (I'd like …).
  [/\b(i|you|we|they|he|she)'d\b/g, '$1 would'],
  [/\b(it|that|what|where|there|who|how|he|she|here)'s\b/g, '$1 is'],
]

/** A folded word: with its umlauts, then with them written as ae and as a. */
export type Folded = [word: string, ae: string, a: string]

/**
 * Spelling-tolerant words: no accents other than German umlauts, no apostrophes,
 * and in German ß = ss. Compare them with `sameWords`.
 */
export function fold(text: string, lang: Language) {
  const cleaned = clean(text, lang)
  // Number words typed without their accents (funf, dieciseis) still count.
  const [kept, ae, a] = spellings.map(spelling => digits(plain(cleaned, lang, spelling), lang, loose).split(' '))
  return kept.map((word, i): Folded => [word, ae[i], a[i]])
}
/**
 * A reply may write the umlauts of an answer word as ae or as a, so keyboards
 * without them still work (Müller = Mueller = Muller), but it never gets an umlaut
 * the answer lacks, and "ue" never stands for "u" (blaue ≠ blau).
 */
export function sameWord(answer: Folded, reply: Folded) {
  return answer.includes(reply[0])
}
export function sameWords(answer: Folded[], reply: Folded[]) {
  return answer.length === reply.length && answer.every((word, i) => sameWord(word, reply[i]))
}

/** Greetings and courtesy words a learner may add around a conversation reply. */
export const fillers: Record<Language, { before: string[]; after: string[] }> = {
  de: { before: ['hallo', 'hi', 'guten tag', 'guten morgen', 'guten abend'], after: ['bitte', 'danke', 'danke schön', 'vielen dank'] },
  en: { before: ['hi', 'hello', 'good morning', 'good afternoon', 'good evening'], after: ['please', 'thanks', 'thank you'] },
  es: { before: ['hola', 'buenos dias', 'buenas tardes', 'buenas noches'], after: ['por favor', 'gracias', 'muchas gracias', 'mil gracias'] },
  it: { before: ['buongiorno', 'buonasera', 'salve', 'ciao'], after: ['per favore', 'per piacere', 'grazie', 'grazie mille'] },
}
