import type { Exercise, Lesson, Pair, Picture, Reply, Retry } from './types'

type Distractors = [string, string, ...string[]]

export function pair(phrase: string, meaning: string): Pair {
  return { phrase, meaning }
}

export function lesson(id: string, title: string, icon: Lesson['icon'], exercises: Exercise[]): Lesson {
  return { id, title, icon, exercises }
}

/** Show the phrase and pick its meaning. Distractors are in the learner's language. */
export function choice(line: Pair, distractors: Distractors, tip: string): Exercise {
  return { kind: 'choice', ...line, distractors, tip }
}

/** Show a pictogram and pick the phrase. Distractors are phrases. */
export function image(image: Picture, line: Pair, distractors: Distractors, tip: string): Exercise {
  return { kind: 'image', image, ...line, answer: line.phrase, distractors, tip }
}

/** Fill one word of the phrase. `answer` must occur in the phrase exactly once. */
export function gap(line: Pair, answer: string, distractors: Distractors, tip: string): Exercise {
  return { kind: 'gap', ...line, prompt: line.phrase.replace(answer, '___'), answer, distractors, tip }
}

/** Translate the meaning with word tiles. Distractors are single words. */
export function bank(line: Pair, distractors: Distractors, tip: string, ...alternatives: string[]): Exercise {
  return { kind: 'bank', ...line, distractors, tip, alternatives }
}

/** Hear the phrase and rebuild it with word tiles. */
export function listen(line: Pair, distractors: Distractors, tip: string): Exercise {
  return { kind: 'listen', ...line, distractors, tip }
}

/** Say the phrase. Without a microphone the learner types it, so list other natural forms as alternatives. */
export function speak(line: Pair, tip: string, ...alternatives: string[]): Exercise {
  return { kind: 'speak', ...line, tip, alternatives }
}

/** Type the phrase for its meaning. Only use phrases the learner has already seen. */
export function write(line: Pair, tip: string, ...alternatives: string[]): Exercise {
  return { kind: 'type', ...line, tip, alternatives }
}

export function match(pairs: [Pair, Pair, Pair, Pair], tip: string): Exercise {
  return { kind: 'match', ...pairs[0], pairs, tip }
}

/** A short story or dialogue followed by a comprehension (story) or reply (dialogue) question. */
export function scene(
  kind: 'story' | 'dialogue',
  pairs: Pair[],
  prompt: string,
  answer: string,
  distractors: Distractors,
  tip: string,
): Exercise {
  const phrase = pairs.map(line => line.phrase).join(' ')
  const meaning = pairs.map(line => line.meaning).join(' ')
  return { kind, phrase, meaning, pairs, prompt, answer, distractors, tip }
}

/** A conversation reply leading to the turn `next`, or to a closing line. */
export function say(id: string, phrase: string, meaning: string, next: string | Pair, ...variants: string[]): Reply {
  return { id, phrase, meaning, next, variants }
}

/** A conversation reply that doesn't fit; `reason` explains why. */
export function retry(phrase: string, meaning: string, reason: string): Retry {
  return { id: 'retry', phrase, meaning, reason }
}
