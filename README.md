<img src="public/logo.webp" width="96" alt="Pino, the Parlino fox">

# Parlino

A free, open-source language-learning app with Pino the fox. Short lessons, everyday conversations and personal practice, in a web app you can install on your phone, use offline and host yourself. No account, API key or subscription is needed to learn.

**Try it:** [app.parlino.valentinorusconi.com](https://app.parlino.valentinorusconi.com) · website: [parlino.valentinorusconi.com](https://parlino.valentinorusconi.com) (source in [`site/`](site/README.md))

| Course | Interface | Variety |
| --- | --- | --- |
| Italian for German speakers (`de-it`) | Deutsch | Italian |
| German for Italian speakers (`it-de`) | Italiano | German (Germany) |
| German for English speakers (`en-de`) | English | German (Germany) |
| English for German speakers (`de-en`) | Deutsch | American English |
| Spanish for English speakers (`en-es`) | English | Mexican Spanish |

Each course is an original A1 beginner course with 8 units, 48 lessons, about 300 exercises, 180 words and six guided conversations: greetings, cafés, people, markets, directions, travel, hotels and making plans. Every phrase has offline audio.

**The courses are a beta.** They were written with the help of AI and checked by a second, independent AI review, but **native speakers and teachers have not reviewed them yet**. Expect the odd unnatural sentence or missing alternative answer, and please [report it](CONTRIBUTING.md): every exercise has a **Report a problem** button.

![Parlino in light and dark mode](docs/screenshots.png)

## Learn

- **Welcome:** pick a course, a daily goal and a reminder. Beginners start with the first lesson; learners with some knowledge take a short placement test.
- **Path:** eight units with guides, six lessons each and a treasure chest. Lessons mix translation choices, pictures, word tiles, typing, gaps, matching pairs, listening, speaking, stories and dialogues. Number keys choose an option, Enter checks and continues, Escape leaves.
- **Feedback:** Pino reacts to every answer and explains the correct one. Missing accents and umlauts or a single slip in a longer word are accepted with a hint; wrong endings and other words are not. Every exercise has a **Report a problem** button.
- **Practice:** review due items with spaced repetition, fix earlier mistakes, browse and search the vocabulary, star favorites, flip flashcards, replay stories, practice listening and speaking, play timed pairs and talk with Pino in six branching conversations.
- **Progress:** XP, daily goals, streaks with a celebration and streak freezes, gems, hearts that refill over time, daily quests, monthly badges, gold levels and a shop that only takes earned gems. Practice is always free. Progress is kept for each course; XP, streaks and gems are shared.
- **Settings:** light, dark or system appearance, sound, automatic audio, microphone, a daily reminder (also as a notification when the app is closed, with the optional server), backup and restore.
- **Optional accounts:** sync between devices, weekly leaderboards, invitation links, following, cheering, shared weekly goals, password change and account deletion.

## Try it

Use **Node.js 22.13+**:

```sh
npm ci
npm run build
npm start
```

Open **[http://127.0.0.1:4317](http://127.0.0.1:4317)**. Node 22 may print an experimental SQLite warning. `npm run dev` starts a development server with hot reload.

To use Parlino on your phone, install it from an HTTPS address: [deploy/README.md](deploy/README.md) walks you through a small server with Docker and automatic HTTPS. You can also serve `dist/` from any static host; everything except accounts, leaderboards, reports and push reminders then works too.

## Install and use offline

Choose **Install app**, or **Share → Add to Home Screen** on iPhone. The app, its fonts and illustrations are stored on the first visit; the audio of the course you're learning (6–7 MB) is stored in the background. **More → About Parlino** shows when everything is ready offline. When a new version is deployed, the app offers to reload.

Each course comes with synthetic speech for every phrase at normal and slow speed, generated with open [Piper](https://github.com/OHF-Voice/piper1-gpl) voices; a local system voice is the fallback, and listening exercises offer a transcript. Speaking exercises use the browser's speech recognition, which may send audio to the browser vendor; they can be skipped or turned off. Parlino never stores recordings.

## Data and privacy

Guest progress stays in the browser; export a backup before clearing site data. Creating an account transfers it. The optional server stores, in SQLite:

- **accounts:** username, password hash, synced progress, follows and cheers. Names and weekly XP are visible to other signed-in learners.
- **problem reports:** the exercise, the expected and given answer and an optional comment.
- **reminder subscriptions:** the browser's push address, the reminder time and time zone. Reminders carry no content.

See [server/README.md](server/README.md) for details. Deleting an account removes it, its problem reports and its reminders from the server and keeps the progress on the device as a guest. XP is reported by the client, so leaderboards are meant for friendly groups.

## Develop

```sh
npm test                    # unit, course, speech-pack and server tests
npx playwright install chromium
npm run test:e2e            # builds the app and plays through every course in a browser
```

With Google Chrome installed, `CHROME_CHANNEL=chrome npm run test:e2e` skips the Chromium download. Read [CONTRIBUTING.md](CONTRIBUTING.md) for the project layout, the [course guide](src/course/README.md) to write or correct a course, and [audio/README.md](audio/README.md) to regenerate speech.

## License and credits

[MIT](LICENSE) for the source code and the original course materials. Pino and the illustrations were generated for this project with the AI image service Higgsfield; the pictograms are drawn in [Art.tsx](src/Art.tsx). The app uses React, Zod, Lucide icons and the Fredoka and Nunito fonts; the production build lists their licenses at `/licenses.txt`, together with the credits of the Piper voices (see [audio/README.md](audio/README.md#source-and-licensing)).

Parlino is an independent project and not affiliated with any other language-learning app. [tasks/plan.md](tasks/plan.md) lists the public references for familiar language-learning mechanics, and [tasks/verification.md](tasks/verification.md) records how each release was tested.
