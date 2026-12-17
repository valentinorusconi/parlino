# Prototype checklist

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
