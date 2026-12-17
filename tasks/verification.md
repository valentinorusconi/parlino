# Parlino 0.2.0 · verification

Tested on macOS 26.3 with Node 22.22.3, Google Chrome 159 and Playwright 1.66. The screenshots show a learner after three lessons of the Spanish course on [desktop](desktop.png) and a lesson of the English course in dark mode at [phone width](phone.png); [docs/screenshots.png](../docs/screenshots.png) combines them with a conversation in the German course for Italian speakers.

| Course | Units | Lessons | Exercises | Words | Conversations | Speech pack |
| --- | --- | --- | --- | --- | --- | --- |
| `de-it` | 8 | 48 | 288 | 181 | 6 | 512 phrases, 5.7 MB |
| `it-de` | 8 | 48 | 310 | 182 | 6 | 525 phrases, 7.1 MB |
| `en-de` | 8 | 48 | 306 | 185 | 6 | 523 phrases, 7.2 MB |
| `de-en` | 8 | 48 | 291 | 181 | 6 | 516 phrases, 6.6 MB |
| `en-es` | 8 | 48 | 296 | 183 | 6 | 512 phrases, 7.0 MB |

## Reproducible checks

- `npm run build`: strict TypeScript, Vite production output, dependency and voice notices, service worker.
- `npm test`: 237 Vitest tests in 16 files, among them the course checks for all five courses (structure, introduced vocabulary, one meaning per phrase, gaps, conversation routes), grading per language, progress migration, sync, the report outbox and push. The speech check found every phrase of every course in its pack. 66 Node tests cover the server, also on Node 24.
- `CHROME_CHANNEL=chrome npm run test:e2e`: 18 Playwright journeys passed against the production build and its content security policy, with a disposable database:
  1. For each of the five courses, start from an empty profile at 360 × 740 and finish all 48 lessons with the course's own answers, typing instead of speaking. Reload, check 48 replay buttons and that the browser logged no error (blocked content, missing files).
  2. Choose a course on the welcome screen in the browser's language, set a goal, skip the reminder and land in the first lesson; quit it and find the goal on the quests page.
  3. Start with a placement test from the welcome screen, then switch to a course for English speakers: the interface, title and language change, and a toast confirms the switch.
  4. Pass the placement test, unlock the café unit, open the chest and claim a mission.
  5. Open saved progress that names a course this version doesn't have: a similar course opens, and the saved choice is kept.
  6. Answer wrong, read the explanation, solve the retry, spend gems, go offline, reload and continue.
  7. Type an answer with one slip, keep all hearts and report the exercise.
  8. On a phone in dark mode, inspect a locked lesson, search and favorite a word, open flashcards, leave a lesson, switch to the light theme and keep it after a reload.
  9. Register with guest progress, follow and cheer another account, accept an invitation, sync offline edits from a second browser.
  10. Change the password, fail and then succeed at deleting the account, keep the progress as a guest, and fail to sign in again.
  11. Hold a conversation, fix a mistaken reply, type an answer and earn practice XP; let a timed round run out without losing a heart.
  12. Play a real speech clip offline at both speeds without a system voice.
  13. Install a new version in a second window, offer the reload, and show a push reminder in the course's language.
- `npm audit`: zero reported vulnerabilities.

## Reviews

- **Courses:** each new course was written, then checked by an independent reviewer with the brief of a teacher of that language pair: grammar and naturalness, explanations, accepted alternatives, distractors that were accidentally right, and the order in which phrases are introduced. de-it had the same review. Typical fixes: phrases first required in a speaking exercise, British answers marked wrong in the American course, the German *Und dir?*, the Mexican *limón*.
- **Speech:** every clip was decoded with ffmpeg and in Chrome. Pronunciation of names, abbreviations and numbers was checked through the phonemes and partly with speech recognition; audio-only fixes correct *Smith*, *Erdbeere*, *WLAN*, *Haltestelle*, *Jake's*, *Firuláis*, *luego* and others, and lengthen very short Spanish words such as *¡Hola!* and *No.*
- **Client code:** an independent review found 19 issues. The fixes include versioned storage keys that an older version can't overwrite, a fallback for unknown courses, account deletion that always keeps the progress, signed-in devices that open their account offline, updates across several tabs, a report outbox that can't block itself, stricter umlaut grading, and focus handling on the welcome screen.
- **Server and deployment:** an independent security review found no critical issue. The fixes limit progress size, saves, registrations, sessions and push subscriptions, group IPv6 addresses, close a login race with password changes, check the session before reading a body, and add a content security policy, HSTS, container hardening, SSH guidance and update steps that pull new base images.

## Visual checks

The four new courses were captured in their interface languages (German, English, Italian) in light and dark mode at 390 and 1280 CSS pixels: welcome, path, course and guide dialogs, every exercise type, wrong-answer feedback with the report dialog, results, streak, practice, vocabulary, conversations, leagues, quests, shop, profile and settings. A script flagged text wider than its box and sideways scrolling. This found Pino's speech bubbles reaching past the right edge on phones, the Italian "Modifica" breaking mid-word and the English "Leaderboards" overflowing the sidebar at 1280 pixels; all three are fixed. The dark theme had been checked on 65 screens per theme before.

## Not verified

- Language quality beyond the AI reviews: native speakers and teachers still need to review every course.
- Physical phones: live speech recognition, installation, push notifications and updates on iOS and Android.
- The final Docker image: the deployment kit was built and run with Caddy before the security changes; afterwards only `docker compose config`, the Caddyfile and the CI workflow were validated, because the disk was nearly full. CI builds and smoke-tests the image.
- Real Let's Encrypt certificates and push delivery through Google, Mozilla and Apple.

# Parlino 0.1.0 · verification

Tested on macOS with Node 22.22.3 and desktop Chrome, including narrow viewports.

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
