# Prototype checklist

- [ ] 1. Course contract and scaffold (`src/course`, package and build files). Check strict types.
- [ ] 2. After 1: author A1 units, guide notes, dialogue and assessment content (`src/course`). Verify IDs and exercise coverage.
- [ ] 3. After 1: guest progress, rewards and review (`src/progress*`). Verify deterministic day rollover, purchases and mistakes.
- [ ] 4. After 1: optional profiles, sync and friends (`server/`). Test with independent sessions.
- [ ] Checkpoint: core tests pass; guest path does not require network services.
- [ ] 5. After 2–3: play a lesson from the map (`src/App.tsx`, map and lesson views). Check correction, retry, unlock, replay and reload.
- [ ] 6. After 5: practice, timed exercises, conversations, tips and placement. Check a non-path session and a locked node.
- [ ] 7. After 3–5: connect missions, shop, profile and league screens. Verify wallet changes and ranking updates.
- [ ] Checkpoint: browser walkthrough on desktop and phone, fix navigation and layout defects.
- [ ] 8. Production build, offline assets, licensing, run instructions, verification record and remaining roadmap. Check `npm test` and `npm run build`.
