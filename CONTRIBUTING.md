# Contributing to Parlino

Thank you for helping! Parlino is a free, self-hostable language-learning app. You can help even if you don't write code:

- **Report a mistake in a course.** In a lesson, check an answer and select **Report a problem** (*Problem melden*, *Segnala un problema*). On a self-hosted server, reports are stored for the maintainers. You can also [open an issue](../../issues/new/choose) with the course, the lesson and what should change.
- **Review a course as a native speaker or teacher.** Every course was written with care but still needs review by native speakers. Corrections, natural alternative answers and better explanations are very welcome.
- **Translate the interface** into another language, or **write a new course** (see below).
- **Fix bugs and improve the app.**

Please be kind and constructive. We follow the [Contributor Covenant](https://www.contributor-covenant.org/version/2/1/code_of_conduct/); report unacceptable behaviour privately through the repository's security contact (see [SECURITY.md](SECURITY.md)).

## Set up

Use Node.js 22.13 or newer.

```sh
npm install
npm run dev        # http://localhost:5173 with the optional accounts API
npm test           # unit, course and server tests
npx playwright install chromium
npm run test:e2e   # builds the app and plays through every course in a browser
```

`npm run test:e2e` uses a disposable in-memory database. If you already have Google Chrome, `CHROME_CHANNEL=chrome npm run test:e2e` avoids the Chromium download.

## Project layout

| Path | What lives there |
| --- | --- |
| `src/course/<from>-<to>/` | Course content: units, lessons, exercises, vocabulary, conversations. See the [course guide](src/course/README.md). |
| `src/i18n/` | Interface text in German (`de.ts`), English (`en.ts`) and Italian (`it.ts`). |
| `src/progress.ts`, `src/study.ts`, `src/lang.ts` | Learning rules: rewards, review scheduling, answer checking per language. |
| `src/*.tsx`, `src/practice/`, `src/conversation/` | The React interface and its CSS. |
| `src/account/` | Guest storage, optional accounts and synchronisation. |
| `server/` | The optional Node server (accounts, leaderboards, reports, reminders). See [server/README.md](server/README.md). |
| `audio/`, `public/voice/` | Offline speech packs per course. See [audio/README.md](audio/README.md). |
| `e2e/` | Browser tests with Playwright. |
| `deploy/` | Docker Compose and Caddy configuration for a small server. |

## Courses

Each course lives in its own directory and is picked up automatically. Read the [course guide](src/course/README.md) first. In short:

1. Copy the structure of an existing course and write the content with the helpers in `src/course/author.ts`.
2. Run `npx vitest run src/course -t <course-id>` until every check passes.
3. Generate the speech pack as described in [audio/README.md](audio/README.md).
4. Play through the course with `npm run test:e2e`.

When you correct an existing course, never rename lessons or change the order of exercises: saved progress refers to them. Add new exercises at the end of a lesson instead.

## Interface languages

`src/i18n/de.ts` defines every interface text; `en.ts` and `it.ts` must provide the same keys, which TypeScript checks. To add an interface language, add a file with all keys, register it in `src/i18n/index.ts` and `src/lang.ts`, and add server messages in `server/i18n.mjs`.

## Pull requests

- Keep each pull request focused on one change and describe what you changed and why.
- Run `npm test` and `npm run build`. For interface changes, also run `npm run test:e2e` and include before/after screenshots in light and dark mode. `SCREENSHOTS=1 npx playwright test screenshots` refreshes the pictures in the README after `npm run build`.
- Use TypeScript in strict mode, keep components small and prefer plain CSS with the colour tokens from `src/base.css`.
- Don't add services that require an account or an API key. Parlino must keep working offline and without a server.

By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE).
