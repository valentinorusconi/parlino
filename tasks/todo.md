# Checklist

## 0.2 · more courses, first public release

- [x] 1. Course registry, `Pair` contract, per-course progress v2 with v1 migration (`src/course/index.ts`, `src/progress.ts`). Check migration and course switching.
- [x] 2. Interface text in `src/i18n/` (de, en, it), localised server errors, language follows the course.
- [x] 3. After 1: courses `it-de`, `en-de`, `de-en`, `en-es`, each with an independent review (`src/course/<id>/`). Check `npx vitest run src/course -t <id>`.
- [x] 4. After 3: speech packs per course (`audio/generate.py --course <id>`). Check `node audio/phrases.mjs --check`.
- [x] 5. Welcome, placement, Pino reactions, streak celebration, chest, update banner, push reminders.
- [x] 6. Report button with offline outbox, tolerant grading, course guide.
- [x] 7. Dark mode, password change, account deletion.
- [x] 8. Server: reports, push, `TRUST_PROXY`; Docker, Compose with Caddy, deployment guide.
- [x] 9. Open-source files: CONTRIBUTING, SECURITY, CI, issue templates, Dependabot.
- [x] Checkpoint: independent code and security reviews; fix findings.
- [x] 10. `npm test`, `npm run build`, every course played through in Chrome, screenshots in both themes and all interface languages. Update the [verification record](verification.md).
- [ ] 11. Publish the repository and confirm CI.

## 0.1 · German → Italian prototype

- [x] 1. Course contract and scaffold (`src/course`, package and build files). Check strict types.
- [x] 2. After 1: author A1 units, guide notes, dialogue and assessment content (`src/course`). Verify IDs and exercise coverage.
- [x] 3. After 1: guest progress, rewards and review (`src/progress*`). Verify deterministic day rollover, purchases and mistakes.
- [x] 4. After 1: optional profiles, sync and friends (`server/`). Test with independent sessions.
- [x] Checkpoint: core tests pass; guest path does not require network services.
- [x] 5. After 2–3: play a lesson from the map (`src/App.tsx`, map and lesson views). Check correction, retry, unlock, replay and reload.
- [x] 6. After 5: practice, timed exercises, conversations, tips and placement. Check a non-path session and a locked node.
- [x] 7. After 3–5: connect missions, shop, profile and league screens. Verify wallet changes and ranking updates.
- [x] Checkpoint: browser walkthrough on desktop and phone-sized viewports, fix navigation and layout defects.
- [x] 8. Production build, offline assets, licensing, run instructions, [verification record and remaining roadmap](verification.md). Check `npm test` and `npm run build`.
