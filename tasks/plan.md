# Implementation plan

## 0.2 · more courses, first public release

Turn the single-course prototype into an app that hosts any number of language pairs, then publish it as open source.

1. Generalise the course contract (`Pair { phrase, meaning }`), discover courses by directory and move progress to a per-course format with automatic migration. Move every interface text into `src/i18n/` and let the course choose the interface language.
2. Write four new A1 courses in parallel, each followed by an independent review for correctness, accepted answers, distractors and pedagogical order. Generate speech per course with open Piper voices.
3. Make the first minute and the return visit better: welcome screen with goal, placement and reminder; Pino's reactions; streak celebration and chest; update notices; push reminders.
4. Make mistakes in courses cheap to find and fix: a report button with an offline outbox, tolerant answer checking (accents, umlauts, one slip, hyphens, numbers, contractions) and a course guide for contributors.
5. Add dark mode, password change and account deletion, a Docker + Caddy deployment kit, CI and the open-source project files. Verify every course in a browser, then publish.

Native-speaker review, live microphones and push on physical phones, and a public instance remain open; see [verification.md](verification.md).

## 0.1 · German → Italian prototype

First ship a playable German → Italian course. The strongest test is whether a beginner can finish a lesson, learn from a wrong answer, spend a reward, and return to the next lesson. App distribution is via a progressive web app. Use a local-first client plus an optional same-origin Node/SQLite service for shared features. Keep the course independent of UI text and the interface usable without a login.

## Sequence

1. Define content and saved-state contracts. Split original lessons, local review and optional account work across independent contributors. Verify content integrity and API boundaries before integration.
2. Make the first lesson playable. Introduce the curved path, guide, German feedback, audio, correction loop and saved rewards. Use Pino's first “Ciao!” as a playable pronunciation example.
3. Connect placement, hard challenges, stories, practice center, vocabulary, league, quests, shop, settings, profile and social activity to the same progress. Make controls useful with a fresh account.
4. Bundle local assets, licence, install and offline support. Test desktop and phone workflows and document the difference between this prototype and a production language service.

## Design

The home screen answers “What should I try next?” A centered learning map, an open white plane and a narrow status column follow the personal home direction (editorial-greeting, seed 1926664033). The lesson itself is the greeting. Pino, an orange fox in a green neckerchief, introduces the Italian phrase next to the current step. Big tactile circular steps, full-color pictograms and finger-sized actions take priority over a workspace dashboard's density. The sidebar becomes bottom tabs on mobile. Progress and rewards reflect actual activity.

## Risks

Browser voice support varies, so audio has replay, slow speed and a text alternative. Storage and API errors must leave the guest course usable. Client-reported progress isn't suitable for high-stakes competition. Content breadth, AI conversations, mobile integrations and social scale should be tracked explicitly rather than asserted as parity.

## Product references

Public behavior only: [getting started](https://blog.duolingo.com/duolingo-101-how-to-learn-a-language-on-duolingo/), [practice hub](https://blog.duolingo.com/guide-to-duolingo-practice-hub/), [review](https://blog.duolingo.com/how-to-review-lessons-on-duolingo/), [spaced repetition](https://blog.duolingo.com/spaced-repetition-for-learning/), [friends](https://blog.duolingo.com/friends-social-features/), [energy](https://blog.duolingo.com/duolingo-energy/). Implement independent equivalents with original content. The first release uses hearts with free practice. See `todo.md` for checks.
