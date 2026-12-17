import type { Exercise, Lesson, Pair } from './types'

type Distractors = [string, string, ...string[]]

export function pair(it: string, de: string): Pair {
  return { it, de }
}

export function lesson(id: string, title: string, icon: Lesson['icon'], exercises: Exercise[]): Lesson {
  return { id, title, icon, exercises }
}

export function choice(line: Pair, distractors: Distractors, tip: string): Exercise {
  return { kind: 'choice', ...line, distractors, tip }
}

export function image(image: NonNullable<Exercise['image']>, line: Pair, distractors: Distractors, tip: string): Exercise {
  return { kind: 'image', image, ...line, answer: line.it, distractors, tip }
}

export function gap(line: Pair, answer: string, distractors: Distractors, tip: string): Exercise {
  return { kind: 'gap', ...line, prompt: line.it.replace(answer, '___'), answer, distractors, tip }
}

export function bank(line: Pair, distractors: Distractors, tip: string, ...alternatives: string[]): Exercise {
  return { kind: 'bank', ...line, distractors, tip, alternatives }
}

export function listen(line: Pair, distractors: Distractors, tip: string): Exercise {
  return { kind: 'listen', ...line, distractors, tip }
}

export function speak(line: Pair, tip: string): Exercise {
  return { kind: 'speak', ...line, tip }
}

export function write(line: Pair, tip: string, ...alternatives: string[]): Exercise {
  return { kind: 'type', ...line, tip, alternatives }
}

export function match(pairs: [Pair, Pair, Pair, Pair], tip: string): Exercise {
  return { kind: 'match', ...pairs[0], pairs, tip }
}

export function scene(
  kind: 'story' | 'dialogue',
  pairs: Pair[],
  prompt: string,
  answer: string,
  distractors: Distractors,
  tip: string,
): Exercise {
  const it = pairs.map(line => line.it).join(' ')
  const de = pairs.map(line => line.de).join(' ')
  return { kind, it, de, pairs, prompt, answer, distractors, tip }
}
