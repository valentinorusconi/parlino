# Parlino · first public-source prototype

Help a German speaker start learning Italian in under a minute, practice mistakes and come back tomorrow. The prototype is a self-hostable, installable web app. The course, explanations, character and UI assets are original. The German interface assumes a single learner per browser by default.

## Capability map and acceptance

1. **course** — Independent, versionable language-pair data. A beginner can study greetings, café orders, people, travel, food and practical situations in at least six thematic units with guides, useful translations and dialogues.
2. **study** → course. A learner can start from the illustrated map, select, match, translate, listen, speak, ask for a hint, get a German explanation, correct a mistake and finish. A learner with prior knowledge can take a shortcut assessment. Audio and microphone limitations must have usable alternatives.
3. **progress** → course. Completed activities advance the path, grant XP and track review, hearts, daily streak, goals, quests and currency. A free practice route must always remain. Reopening the browser preserves progress. No fictional completed lessons or real-money purchases.
4. **community** → progress. Optional self-hosted accounts, device sync, invitations/friends and weekly rankings. A guest can fully use the curriculum without registering. Distinguish any local training opponents from real users.
5. **web** → all. Phone and desktop navigation, accessible controls, original illustrations of Pino, local fonts and an offline-capable production build. No mandatory external service or paid key.

## Implementation rules

Use React, TypeScript strict mode, Vite and Node 22.13+. Place course data in `src/course/`, state and reusable logic in `src/`, views next to their CSS and the optional API in `server/`. Use named exports and stable IDs rather than translated labels as keys, e.g. `const next = lessons.find(lesson => !done.includes(lesson.id))`. Store dates as local calendar days for personal goals. Validate external data and keep credentials out of stored learning state.

Run `npm install`, `npm run dev`, `npm test`, `npm run build`, `npm start`. Test pure rules and course integrity with deterministic tests; exercise account boundaries, saved state and the production interface in a real browser. Document setup, verification and limitations. Keep user data local unless the learner opts into an account. Public hosting, publishing and adding new language pairs are separate decisions.
