# Parlino 0.1.0 · verification

Tested on macOS with Node 22.22.3 and desktop Chrome, including narrow viewports. The screenshots show a new guest on [desktop](desktop.png) and [phone width](phone.png).

## Reproducible checks

- `npm run build`: strict TypeScript, Vite production output, dependency notices and service worker.
- `npm test`: 66 Vitest checks and 14 Node integration tests passed. The speech index check verified 511 distinct phrases, 15 MP3 packs and 5,608,469 audio bytes.
- `CHROME_CHANNEL=chrome npm run test:e2e`: eight Playwright journeys passed against the production build with disposable SQLite storage. The browser tests exercise these behaviors:
  1. Start from an empty profile at 360 × 740. Complete 48 consecutive lessons, using all 288 questions and the typing option in place of microphone access. Reload and verify 48 replay buttons.
  2. Take the randomized placement test, unlock the café unit, claim a chest and a daily mission, and reload.
  3. Read the guide, answer *Ciao!* incorrectly, read the explanation and solve the retry. Verify 86% accuracy, four hearts and 155 gems. Spend 30 gems, go offline, reload and start lesson two.
  4. On a narrow screen, inspect a locked lesson, search vocabulary, favorite *Ciao!*, open a flashcard, quit a lesson and edit the profile.
  5. Transfer guest progress on registration, follow another account, cheer, open an invitation, sign in on another browser, edit offline and synchronize on reconnect.
  6. Order a coffee, correct a mistaken reply, type *Senza zucchero*, choose card payment and check that 10 XP reach the daily goal.
  7. Advance the browser clock past a timed practice round. Verify the timeout, zero XP and five remaining hearts.
  8. Disable system speech synthesis and the network. Play a real audio clip to completion at normal speed and 0.7×, reveal the transcript, and open the cached license notices.
- `npm audit`: zero reported vulnerabilities at verification time.

## Additional walkthroughs

In the app browser, completed a six-item listening drill using replay, transcripts and word tiles. The result showed 100% and 15 XP. Claiming the perfect-round mission raised the wallet to 170 gems. In a separate Chrome profile, earned gold on a shuffled replay, spent all five hearts on wrong answers, entered free practice, exported progress, reset the profile and restored the backup. The restored profile retained the gold level, 155 gems and zero hearts.

Checked layouts from 320 to 1440 CSS pixels. Fixed a narrow-screen speech bubble overflow, the next-step marker spacing, Enter handling and low-contrast controls. A browser without an Italian system voice prompted the addition of the bundled speech pack. The installed service worker was also checked for version rollover after closing and reopening the app.

## Next checks and roadmap

The automated full-course pass uses the authored answers. It verifies playability rather than language-teaching quality. Before a wider release, ask Italian teachers and German-speaking beginners to review translations, acceptable variants, pronunciation and difficulty. Test live microphone recognition, installation and update behavior on physical iOS and Android devices. Further work includes account recovery and controls for larger public instances, a broader Italian curriculum, and per-language storage and grading before a second language pair.
