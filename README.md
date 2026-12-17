<img src="public/pino.webp" width="122" alt="Pino, the Parlino fox">

# Parlino · Deutsch → Italienisch

An open-source, self-hosted web app for German speakers learning Italian with Pino. Start on the orange star, say hello, put a short sentence together and get feedback in German. No login, API key or subscription is needed for the course.

[Desktop preview](tasks/desktop.png) · [Phone preview](tasks/phone.png)

## Start

Use **Node.js 22.13+**. If you have a release ZIP with `dist/index.html` included, extract it, open the `parlino` directory in a terminal and run `node server/index.mjs`. The prebuilt app uses only Node's built-in modules.

To build from source with npm, run these commands in this directory:

```sh
npm ci
npm run build
npm start
```

Open **[http://127.0.0.1:4317](http://127.0.0.1:4317)**. Node 22 may print an experimental SQLite warning. For development, run `npm run dev` and use the URL Vite prints. Use the built version for offline testing. The development and production URLs have different browser storage.

The Node server serves `dist/` and the optional accounts API. To change the address, set `HOST` and `PORT`. For a guest-only installation, serve `dist/` at the root of a static origin. For accounts, use the same-origin Node API and keep `data/` outside the public web root. See [server setup and API](server/README.md).

## Learn

- **Lernen:** 48 six-question lessons in eight introductory A1 units. Learn greetings, café orders, introductions, market shopping, directions, trains, hotels and making plans. The book opens each unit's guide. The Italian flag opens the course list, daily goal and placement tests. Score at least 80% to skip ahead.
- **Exercises:** translation choices, pictures, word banks, typed answers, gaps, matching, listening, speaking, stories and dialogues. Use number keys for options, Enter to check or continue and Escape to leave. Tap a story line for its German translation. Select **Antwort erklären** for the rule behind a correction.
- **Üben:** review due items, fix earlier mistakes, search 181 vocabulary entries, star favorites, flip flashcards, replay stories, practice listening and speaking or match pairs against a 90-second clock. Six guided conversations accept authored choices and common typed variants.
- **Progress:** earn XP, streaks, gems, daily rewards and monthly badges. Open each chest after three lessons. Replay a completed lesson or aim for a flawless **Goldstufe**. Hearts regenerate every 30 minutes. Standard practice rounds restore a heart and can always be started for free. The shop uses earned gems only.
- **Profil, Ranglisten and Einstellungen:** choose a name and avatar, set an in-app reminder and export or restore a JSON backup. Optional accounts add synchronization, weekly rankings, invitations, follows, cheers and shared weekly goals. Rankings show real accounts registered on the same server.

## Install and use offline

On a supported browser, choose **Install app** or **Share → Add to Home Screen**. Use localhost/loopback for this computer or an HTTPS address reachable from the phone. A laptop's `127.0.0.1` URL only works on that laptop.

The production service worker downloads a versioned copy of the course, illustrations, fonts and audio (about 7 MB). Wait for **Mehr → Über Parlino → Offline bereit** before going offline. Close all open copies and reopen after deploying an update. API responses stay out of the cache.

The 511 synthetic Italian clips include normal and slow playback. A local Italian system voice is a fallback. Listening exercises offer a transcript. Speaking is optional: use **Ich kann gerade nicht sprechen** or disable the microphone in settings. Speech recognition is provided by the browser, which may send audio to its own service. Parlino does not store recordings.

## Data and limits

Guest progress is saved in this browser. Clearing site data removes it, so export a backup first. Registration transfers the guest progress to the new account. Signing in to an existing account loads that account's separate progress. Accounts use a session cookie and SQLite (`data/parlino.sqlite`). Pending edits are queued locally and retried on reconnect. Starting a new session while offline opens the guest profile until the server can confirm the account.

This first release covers **one language pair** and a beginner curriculum. The conversations follow written branches; answers outside the supported variants may be marked wrong. Speech exercises compare recognized words, without phonetic scoring. Reminders work while the app is open. Accounts are designed for small groups: XP is client-reported, registration is open, and password recovery is not included. Personal days use the device calendar; shared rankings use the server's Monday–Sunday week.

## Develop and test

```sh
npm test
npx playwright install chromium
npm run test:e2e
```

If desktop Chrome is already installed, run `CHROME_CHANNEL=chrome npm run test:e2e` instead of installing Chromium. Browser tests build the product and start a disposable in-memory server at `127.0.0.1:4398`. They run through the entire path using the course as an answer key, plus the user journeys in [the verification record](tasks/verification.md).

### Change the course

1. See [the data contract](src/course/types.ts), [authoring helpers](src/course/author.ts) and [greetings](src/course/greetings.ts). Add a unit to [the course](src/course/index.ts), with German tips, vocabulary and lessons. Keep existing unit and lesson IDs stable. Review keys use `lesson-id:zero-based-exercise-index` and `word:Italian text`, so migrate saved progress before reordering old exercises or changing keys.
2. Add guided interactions in [scenarios.ts](src/conversation/scenarios.ts). Include accepted variants, a helpful explanation for a wrong reply, and a reachable ending on each branch.
3. Regenerate changed audio following [the speech pack instructions](audio/README.md). Update the content expectations and run both suites. Normal builds use the committed MP3s and do not need Python or a model.
4. For the next language pair, separate the language-specific fields, interface strings, speech locale, grading and storage keys before adding another course. Keep `de-it` progress intact. The current version deliberately ships only German → Italian.

## License and credits

[MIT](LICENSE) for Parlino's source and original course materials. Pino and the travel illustrations were made for this project with Higgsfield; the pictograms are in [Art.tsx](src/Art.tsx). The app uses React, Zod, Lucide icons, and the locally bundled Fredoka and Nunito fonts. The production build includes their license notices at `/licenses.txt`. See [audio credits](audio/README.md#source-and-licensing) for the Piper voice and tooling.

Parlino is an independent project. The [implementation plan](tasks/plan.md) lists public references for familiar language-learning mechanics.
