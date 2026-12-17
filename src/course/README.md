# Writing a Parlino course

A course lives in `src/course/<from>-<to>/`, for example `de-it` (German speakers learning Italian). `from` is the learner's language and also the interface language: `de`, `en` or `it`. `to` is the language being learned: `de`, `en`, `es` or `it`. The app finds every directory with an `index.ts` that exports `course`. Copy the structure of [de-it](de-it/index.ts).

- `index.ts`: the `Course` object (see [types.ts](types.ts)) with `sayings`, `daily`, `units` and `talks`.
- One file per unit, built with the helpers in [author.ts](author.ts).
- `talks.ts`: guided conversations.
- Optional tests next to the files, e.g. [de-it/talks.test.ts](de-it/talks.test.ts).

Every `Pair` has a `phrase` in the language being learned and its `meaning` in the learner's language. Tips, titles, prompts, tasks, hints and retry reasons are written in the learner's language.

## Shape

Each course should have eight units of six lessons; the checks require at least six units. Lesson icons follow the pattern `star, star, headphones, book, talk, trophy`. The third lesson includes listening, the fourth a story and the fifth a dialogue. A lesson has five to seven exercises. The first lesson of the course starts with a `choice` exercise, has at most six exercises and no speaking or free typing.

Each unit has two or three tips and 18–25 vocabulary entries. Every entry must occur in an exercise phrase or transcript line of its unit. A phrase always has the same meaning throughout the course.

## Exercises

| Helper | Learner sees | Learner gives | Distractors |
| --- | --- | --- | --- |
| `choice` | phrase | meaning | meanings |
| `image` | pictogram | phrase | phrases |
| `gap` | phrase with `___` | the missing word | words of the language being learned |
| `bank` | meaning | phrase, with word tiles or typing | single words, not part of the answer |
| `listen` | audio of the phrase | phrase, with word tiles or typing | single words, not part of the answer |
| `write` | meaning | typed phrase | — |
| `speak` | phrase | spoken phrase, or typed without a microphone | — |
| `match` | four pairs | matching pairs | — |
| `scene('story')` | a short story | the answer to a question | other answers |
| `scene('dialogue')` | a conversation | the next line | other lines |

- `bank`, `write` and `speak` only use words and phrases the learner has already met earlier in the course (a name given in the prompt is fine). Give `alternatives` for other natural translations; `bank` alternatives must use the same words in a different order. `speak(line, tip, ...alternatives)` takes other natural ways to say the line, used when the learner types instead of speaking.
- Typed and spoken answers ignore case, punctuation (including ¿ ¡) and hyphens; a hyphenated word may also be written as one word (*E-Mail*, *Email*). Number words up to twenty and the tens equal digits, because speech recognition often writes *5* for *five*. A missing accent, umlaut or ß, or one slip in a longer word, is accepted with a hint. English contractions (*I'm*, *don't*, *I'd*) always equal their long forms. Don't list any of these as alternatives.
- Pictograms: `coffee`, `ice`, `pizza`, `bread`, `apple`, `water`, `train`, `home`, `book`, `heart`, `flag`, `cup`, `shop`, `fire`, `medal`.
- Never rename or reorder existing lessons or exercises after release: progress uses the lesson ID and the exercise position (`greetings-hello:0`) and the word itself (`word:Ciao!`). Add new exercises at the end of a lesson instead.

## Conversations

Offer five or six scenarios. A `Scenario` starts at the turn `start`. Every turn needs a `task` and a `hint`, at least two replies leading to different responses, and exactly one `retry`: a plausible reply that doesn't fit, with a friendly `reason`. Every route must take exactly `length` learner turns and end with a closing line (a `Pair` as `next`). Add `variants` for short or alternative typed replies. Greetings and polite words before or after a reply (*hello*, *please*, *thanks*) are optional automatically.

## Check and listen

Run `npx vitest run src/course -t <id>` while writing, then `npm test`. Generate the course audio as described in [audio/README.md](../../audio/README.md), then play through the course in the app.
