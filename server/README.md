# Optional Parlino server

The guest course runs locally. An account adds a private, synced learning snapshot and a profile visible to other signed-in learners on this instance. No external service or server packages are required. Use Node **22.13+**; Node 22 may print an experimental warning for `node:sqlite`.

From the project root:

```sh
npm install
npm run build
node server/index.mjs
```

`npm start` runs the same entry point. Open `http://127.0.0.1:4317/`; override `HOST` and `PORT` to change the listener. The server serves `dist/` only, with SPA fallback for extensionless routes, MIME types for PWA assets and cache revalidation for HTML, manifests and service workers. Keep the build directory read-only to untrusted users. Exclude `/api/` from service-worker caching and navigation fallback.

Run `node --test server/*.test.mjs` independently of the frontend build. The tests use loopback HTTP, temporary SQLite databases and disposable static assets. They cover sessions, invalid input, conflicts across devices, week rollover, social actions, path handling and disconnected clients.

## Embedding in Vite

Import `{ createApi }` from `./server/api.mjs` in the root config. Mount **once at the root** inside a Vite plugin, before any body parser:

```ts
configureServer(server) {
  const api = createApi()
  server.middlewares.use(api)
  server.httpServer?.once('close', api.close)
}
```

`createApi({ dbPath?, secureCookies?, now? })` returns `(req, res, next)` with a `close()` method. It owns `/api` and `/api/...`; all other requests pass to `next()`. `dbPath` is a filename or `':memory:'`; `now` returns milliseconds. For a standalone HTTP server, `createParlinoServer({ distDir?, ...apiOptions })` from `index.mjs` returns a Node server; call `listen()` and `close()` on it.

**Keep the database private in development.** Add `**/data/**` and `**/*.sqlite*` to Vite's `server.fs.deny`, retaining Vite's default exclusions, or place the development database outside Vite's file-serving roots. Never put it under `public/` or `dist/`. Scope Vitest to the frontend; these `.test.mjs` files use Node's test runner.

## API

Use same-origin requests with `Content-Type: application/json` for bodies. Success is HTTP 200; responses use JSON and `Cache-Control: no-store`. Errors have exactly `{ error: string }` in German. Branch on status: 400 invalid input, 401 missing session or wrong credentials, 403 wrong origin, 404 unknown route/account, 405 wrong method, 409 conflict, 413 too large, 415 wrong content type, 429 throttled, 500 server error.

- `GET /api/me` → `{ user: null }` for a guest, otherwise `{ user: { username }, progress, revision }`. New accounts have `progress: null` and `revision: 0`.
- `POST /api/register` and `POST /api/login` take `{ username, password }`, set a new cookie and return the signed-in `/me` shape. Usernames are **3–24 ASCII letters, digits or underscores**, case-insensitive with original spelling preserved. Duplicate registration returns 409. Passwords are **8–128 Unicode code points**, not all whitespace, and are used exactly as entered.
- `POST /api/logout` accepts an empty body or `{}`. It revokes the current session, expires its cookie and returns `{ ok: true }`, including for a guest.

The remaining routes require a session:

- `PUT /api/progress` takes `{ progress, revision }`. Send the complete snapshot and the **last received** revision. An atomic update returns `{ revision }` incremented by one. On 409 or an interrupted save, fetch `/api/me` and reconcile before sending another update. Login and registration never automatically upload guest data.
- `GET /api/community?q=...` → `{ members, followers, cheers, cheered }`. Each member has `{ username, name, avatar, weekXp, xp, streak, following }`. The optional query is a literal, case-insensitive substring of username or name (up to 64 characters). Results include up to 50 matches **plus** self and followed accounts if missing, ordered by weekly XP, total XP, then username. Before the first save, the profile uses the username, `fox` and zero scores. `followers` counts accounts following the caller. `cheers` lists usernames who cheered the caller this week; `cheered` lists those the caller cheered.
- `POST /api/follow` takes `{ username, following: boolean }`. `POST /api/cheer` takes `{ username }`. Both return `{ ok: true }`, reject self-targeting and are safe to repeat; only one cheer per direction counts in a week.

Progress is an opaque JSON object except for `name` (nonblank, up to 30 UTF-16 units), `avatar` (string, up to 32 units), `xp`, `streak`, and `days`. Each `days` key is a real `YYYY-MM-DD` date with an object containing `xp` and `lessons`. Counters and revisions must be nonnegative safe integers. Additional fields round-trip; keep credentials out of the snapshot. The server rejects control characters in public labels, nonfinite numbers, nesting beyond 32 levels, prototype keys and common password/token keys. Bodies are limited to 1 MiB for progress and 4 KiB otherwise.

## Operating constraints

- SQLite lives in `data/parlino.sqlite` relative to the project root. Protect the directory, including WAL sidecars; learning data is not encrypted. Stop the server before copying the database for backup, or use a SQLite-aware backup. Passwords use salted scrypt. Only SHA-256 digests of random session tokens are stored.
- Host-only cookies use `Path=/api`, `HttpOnly`, `SameSite=Strict` and a fixed 30-day lifetime. Login rotates the current browser session; other devices stay signed in. Use HTTPS beyond loopback. Behind a TLS-terminating proxy, set `SECURE_COOKIES=1`, preserve the external `Host` including any non-default port and keep the HTTP listener private. The API checks browser origins and does not trust forwarded headers.
- This is a small, single-process service. A fixed one-minute window permits 300 API requests and 20 login/registration attempts per socket peer address, with at most four concurrent password derivations. Users behind one proxy share its quota. Community queries scan the instance's profiles. Registration is open; there is no email recovery.
- Weekly XP sums the client's local day labels from Monday through Sunday using the **server's local week**. Set `TZ` on the Node process to align the instance with learners. Cheers roll over on the same boundary. Scores are client-reported and suitable for friendly practice only.
