# Parlino · product specification

Help a beginner start learning a language in under a minute, practice mistakes and come back tomorrow. Parlino is a self-hostable, installable web app. The courses, explanations, character and UI assets are original. A browser holds one learner by default.

Version 0.2 offers five A1 courses: Italian for German speakers (`de-it`), German for Italian speakers (`it-de`), German for English speakers (`en-de`), English for German speakers (`de-en`) and Spanish for English speakers (`en-es`). The interface speaks the learner's language: German, English or Italian.

## Capability map and acceptance

1. **course** — Independent, versionable data per language pair in `src/course/<from>-<to>/`. A beginner can study greetings, café orders, people, markets, directions, travel, hotels and plans in eight thematic units with guides, useful translations and conversations. A new course needs no code changes.
2. **study** → course. A learner can start from the illustrated map, select, match, translate, listen, speak, ask for a hint, get an explanation in their language, correct a mistake and finish. Answer checking follows the rules of the language being learned and tolerates small slips. A learner with prior knowledge can take a placement test. Audio and microphone limitations must have usable alternatives. Every exercise can be reported as wrong.
3. **progress** → course. Completed activities advance the path, grant XP and track review, hearts, daily streak, goals, quests and currency. Progress is kept per course; XP, streak, gems and hearts are shared. A free practice route must always remain. Reopening the browser preserves progress, and older saved progress is migrated. No fictional completed lessons or real-money purchases.
4. **community** → progress. Optional self-hosted accounts, device sync, invitations, friends, weekly rankings, password change and account deletion. A guest can fully use every course without registering. Distinguish local training opponents from real users.
5. **web** → all. Phone and desktop navigation in light and dark mode, accessible controls, original illustrations of Pino, local fonts, an offline-capable production build with per-course speech, update notices and optional reminder notifications. No mandatory external service or paid key.

## Implementation rules

Use React, TypeScript strict mode, Vite and Node 22.13+. Place course data in `src/course/`, interface text in `src/i18n/`, state and reusable logic in `src/`, views next to their CSS and the optional API in `server/`. Use named exports and stable IDs rather than translated labels as keys, e.g. `const next = lessons.find(lesson => !done.includes(lesson.id))`. Store dates as local calendar days for personal goals. Validate external data and keep credentials out of stored learning state.

Run `npm install`, `npm run dev`, `npm test`, `npm run build`, `npm start`. Test pure rules and course integrity with deterministic tests; exercise account boundaries, saved state and the production interface in a real browser. Document setup, verification and limitations. Keep user data local unless the learner opts into an account or a reminder. Hosting a public instance is the operator's decision; [deploy/README.md](deploy/README.md) describes one way.
