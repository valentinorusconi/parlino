# Optional Parlino server

The guest course runs locally. An account adds a private, synced learning snapshot and a profile visible to other signed-in learners on this instance. The server also collects content reports and sends optional daily reminders. No external service or server packages are required. Use Node **22.13+** (the Docker image uses Node 24); Node may print an experimental warning for `node:sqlite`.

From the project root:

```sh
npm install
npm run build
node server/index.mjs
```

`npm start` runs the same entry point. Open `http://127.0.0.1:4317/`. The server serves `dist/` only, with SPA fallback for extensionless routes, MIME types for PWA assets and cache revalidation for HTML, manifests and service workers. Every app response carries a strict Content Security Policy and a Permissions-Policy (see operating notes). Keep the build directory read-only to untrusted users. Exclude `/api/` from service-worker caching and navigation fallback. The server creates its files with `umask 077`. On `SIGTERM` or `SIGINT` it finishes open requests, closes the database and exits. For a public HTTPS deployment with Docker and Caddy, follow [deploy/README.md](../deploy/README.md).

### Environment variables

| Variable | Default | Effect |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Listen address. The Docker image uses `0.0.0.0`. |
| `PORT` | `4317` | Listen port. |
| `DB_PATH` | `data/parlino.sqlite` in the project | SQLite file of the server and of the command-line tools. Relative paths start at the working directory. |
| `SECURE_COOKIES` | off | `1`: expect `https://` origins and use a `__Host-` session cookie. **Required behind an HTTPS reverse proxy.** |
| `TRUST_PROXY` | off | Number of reverse proxies that append the client address to `X-Forwarded-For`: `1` for Caddy alone, `2` for a CDN plus Caddy. Rate limits then use the address that many entries from the right. |
| `REGISTRATION` | `open` | `closed` stops new registrations; existing accounts keep working. |
| `MAX_USERS` | `1000` | Accounts the instance accepts. Registration answers 503 at the limit. |
| `VAPID_SUBJECT` | `https://` + `Host` of the subscribe request | Contact sent to push services, `mailto:you@example.com` or an `https:` URL. Set it in production. |
| `TZ` | system | Server-local week for rankings and cheers; local dates of the command-line tools. |
| `UV_THREADPOOL_SIZE` | `4` (`8` in Docker) | libuv threads. Password hashing uses at most half of them (and at most 4), so file serving never waits for it. |

Invalid values of `TRUST_PROXY`, `REGISTRATION`, `MAX_USERS` or `VAPID_SUBJECT` stop the server at start.

## Tests

Run `node --test server/*.test.mjs` independently of the frontend build; CI runs it on Node 22 and 24. The tests use loopback HTTP, temporary SQLite databases, disposable static assets, an injected clock, a gated password hash for race conditions and a local fake push service that verifies every VAPID token with the served public key. They cover sessions and cookies, invalid input, conflicts across devices, week rollover, the ranking, social actions, path handling, disconnected clients, bodies refused before reading, localised errors, password rules and changes, races with login, account deletion cascades, every rate limit, progress bounds, public names, reports and the command-line tools, backups and restores, `TRUST_PROXY`, push validation, the reminder schedule, retries, permanent push errors and shutdown. `server/testing.mjs` holds the shared fixture.

## Embedding in Vite

Import `{ createApi }` from `./server/api.mjs` in the root config. Mount **once at the root** inside a Vite plugin, before any body parser:

```ts
configureServer(server) {
  const api = createApi()
  server.middlewares.use(api)
  server.httpServer?.once('close', api.close)
}
```

`createApi(options?)` returns `(req, res, next)` with `close()` and `remind()`. It owns `/api` and `/api/...`; all other requests pass to `next()`. `close()` stops the reminder timer and closes the database; calling it twice is harmless. `remind()` runs one reminder pass immediately. Options, all optional (types in `api.d.mts`):

- `dbPath`: a filename or `':memory:'`; `now`: clock in milliseconds, also for the scheduler.
- `secureCookies`, `trustProxy`, `registration`, `maxUsers`, `vapidSubject`: override the environment variables above.
- `fetch`, `pushHosts`, `reminderInterval` (milliseconds, `0` disables the timer), `sleep`, `hashPassword`: test hooks for a fake push service, failure delays and races.
- `maxReports` (50 000), `maxSubscriptions` (10 000), `log` (`console.log`).

For a standalone HTTP server, `createParlinoServer({ distDir?, ...apiOptions })` from `index.mjs` returns a Node server; call `listen()` and `close()` on it. Types are in `index.d.mts`.

**Keep the database private in development.** Add `**/data/**` and `**/*.sqlite*` to Vite's `server.fs.deny`, retaining Vite's default exclusions, or place the development database outside Vite's file-serving roots. Never put it under `public/` or `dist/`. Scope Vitest to the frontend; these `.test.mjs` files use Node's test runner. The Vite dev and preview servers also run the reminder scheduler.

## API

Use same-origin requests with `Content-Type: application/json` for bodies. Success is HTTP 200; responses use JSON and `Cache-Control: no-store`. Errors have exactly `{ error: string }`. Branch on status: 400 invalid input or two session cookies, 401 missing session or wrong credentials, 403 wrong origin or closed registration, 404 unknown route/account, 405 wrong method, 409 conflict, 413 too large, 415 wrong content type, 429 throttled (with `Retry-After` in seconds, except while all password slots are busy), 500 server error, 503 account or reminder capacity full. Unknown body fields are ignored.

**Languages.** Error messages are German, English or Italian. The server takes the first of `de`, `en` and `it` in the `Accept-Language` header by weight (`en-GB` counts as `en`, `q=0` excludes) and falls back to German, so a plain `Accept-Language: it` works. Error responses carry `Content-Language`. Plain-text errors for static files follow the same rule.

**Sessions.** The session cookie is `HttpOnly`, `SameSite=Strict`, host-only and valid for 30 days. Over HTTPS (`SECURE_COOKIES=1`) it is `__Host-parlino_session` with `Path=/` and `Secure`, so no subdomain can set or shadow it; over plain HTTP it is `parlino_session` with `Path=/api`. A request that carries the session cookie twice gets 400. Each account keeps its 20 newest sessions; signing in on a 21st device signs out the oldest one.

### Accounts

- `GET /api/me` → `{ user: null }` for a guest, otherwise `{ user: { username }, progress, revision }`. New accounts have `progress: null` and `revision: 0`.
- `POST /api/register` and `POST /api/login` take `{ username, password }`, set a new cookie and return the signed-in `/me` shape. Usernames are **3–24 ASCII letters, digits or underscores**, case-insensitive with original spelling preserved. Duplicate registration returns 409. Passwords are **8–128 Unicode code points**, not all whitespace, and are used exactly as entered. A new password may not be a common password (a built-in list, compared in lower case), a single repeated character or the username in any case; such passwords get 400. Sign-in only checks the length rules, so older accounts keep working. Registration answers 403 when `REGISTRATION=closed`, 503 at `MAX_USERS` and 429 after 30 new accounts per address and hour.
- `POST /api/logout` accepts an empty body or `{}`. It revokes the current session, expires its cookie and returns `{ ok: true }`, including for a guest.
- `POST /api/password` takes `{ current, password }` with a session. Both must be valid passwords and the new one must follow the rules for new passwords (400). A wrong `current` returns 401 with *"Das aktuelle Passwort ist falsch."* while the session stays valid; check `/api/me` if you must tell this apart from an expired session. On success the new password gets a fresh salt, **all other sessions of the account are revoked**, this browser keeps its cookie and the response is `{ ok: true }`. A sign-in with the old password that was still running when the change committed fails with 401.
- `POST /api/delete` takes `{ password }` with a session. A wrong password returns 401. On success the account, its sessions, follows and cheers in both directions, the reminder subscriptions linked to it and **its content reports** are deleted, the cookie is expired and the response is `{ ok: true }`. The username becomes available again.

`register`, `login`, `password` and `delete` share the password throttle described under operating notes. From the third wrong password for a username within 15 minutes, each further check for that name waits 0.5, 1, 2, 4, 8 and then 10 seconds before it runs, also when the right password follows; nobody is locked out.

### Progress and community

The remaining routes of this section require a session. A request without a valid session gets 401 before its body is read.

- `PUT /api/progress` takes `{ progress, revision }`. Send the complete snapshot and the **last received** revision. An atomic update returns `{ revision }` incremented by one. On 409 or an interrupted save, fetch `/api/me` and reconcile before sending another update. Login and registration never automatically upload guest data. Each account may save 60 times a minute; further saves get 429 with `Retry-After`.
- `GET /api/community?q=...` → `{ members, followers, cheers, cheered }`. Each member has `{ username, name, avatar, weekXp, xp, streak, following }`. The optional query is a literal, case-insensitive substring of username or name (up to 64 characters). Results include up to 50 matches **plus** self and followed accounts if missing, ordered by weekly XP, total XP, then username. Before the first save, the profile uses the username, `fox` and zero scores. `followers` counts accounts following the caller. `cheers` lists usernames who cheered the caller this week; `cheered` lists those the caller cheered.
- `POST /api/follow` takes `{ username, following: boolean }`. `POST /api/cheer` takes `{ username }`. Both return `{ ok: true }`, reject self-targeting and are safe to repeat; only one cheer per direction counts in a week.

Progress is an opaque JSON object except for `name` (nonblank, up to 30 UTF-16 units), `avatar` (string, up to 32 units), `xp` (at most 1 000 000 000), `streak` (at most 100 000) and `days`. `days` has at most 500 entries; each key is a real `YYYY-MM-DD` date from 1970-01-01 to 2199-12-31 with an object containing `xp` (at most 100 000) and `lessons` (at most 10 000). Counters and revisions must be nonnegative safe integers. Additional fields round-trip; keep credentials out of the snapshot. The server rejects nonfinite numbers, nesting beyond 32 levels, prototype keys and common password/token keys. Bodies are limited to 512 KiB for signed-in progress saves, 16 KiB for reports and 4 KiB otherwise; a snapshot of all five courses studied completely over 400 days is about 270 KiB.

Other learners see `name` and `avatar` without control, format, bidirectional and other invisible characters (emoji joiners and variation selectors stay). A name that is empty after this shows the username, an avatar `fox`. The private snapshot keeps the text as sent, so no device ever fails to synchronise because of a pasted character; the client should still remove such characters when a name is entered. Only the weekly XP of the server's current and next week is stored for the ranking.

### Content reports

`POST /api/report` works without a session; a valid session cookie links the report to the account, and deleting the account deletes its reports. It returns `{ ok: true }`.

| Field | Rule |
| --- | --- |
| `course` | two lowercase letter pairs, e.g. `de-it` |
| `exercise` | 1–128 characters, e.g. `lesson-id:2` |
| `reason` | `accept`, `audio`, `translation` or `other` |
| `prompt`, `expected` | 1–500 characters each |
| `answer` | 0–500 characters |
| `comment` | 0–1000 characters; may contain line feeds (`\n`) |

Lengths count Unicode code points; `exercise`, `prompt` and `expected` need a non-space character. No field may contain control characters (Unicode Cc: tab, carriage return, C1 codes and so on), line/paragraph separators or bidirectional formatting characters, apart from `\n` in the comment. **Replace tabs and `\r\n` in the comment before sending.** Each address may store 20 reports per hour; further reports get 429 with `Retry-After`. The table keeps the newest 50 000 reports.

### Daily reminders (Web Push)

Reminders are payload-less Web Push messages. The service worker shows the localised text itself. No session is needed; a valid session links the subscription to the account so that deleting the account removes it.

- `GET /api/push` → `{ key }`: the instance's VAPID public key, an uncompressed P-256 point in base64url. Pass it as `applicationServerKey` to `pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })`, decoded to a `Uint8Array` for the widest browser support. The key is created on first start and stored in the database. If it differs from the key of an existing subscription, for example after restoring another database, unsubscribe in the browser and subscribe again.
- `POST /api/push/subscribe` takes `{ subscription, time, zone, lang }` and returns `{ ok: true }`. `subscription` is `PushSubscription.toJSON()`. Its endpoint must be `https:` on the default port, without credentials, at `fcm.googleapis.com`, `android.googleapis.com`, `push.services.mozilla.com`, `notify.windows.com` or `push.apple.com`, or a subdomain of one of them; anything else gets 400. The scheduler checks this again before every push, so a restored or edited database cannot make the server post elsewhere. `keys.p256dh` must be a P-256 point and `keys.auth` 16 bytes, both base64url; they are checked but not stored. `time` is the local reminder time `HH:MM` from `00:00` to `22:59`, `zone` an IANA time zone such as `Intl.DateTimeFormat().resolvedOptions().timeZone`, and `lang` is `de`, `en` or `it`. The endpoint is the key: subscribing again updates time, zone, language and account link and keeps today's delivery state. New endpoints are limited to 30 per address and 10 per account and day (429 with `Retry-After`); updates are not. At 10 000 subscriptions, new endpoints get 503.
- `POST /api/push/unsubscribe` takes `{ endpoint }` and returns `{ ok: true }`, also for unknown endpoints.
- `POST /api/push/practiced` takes `{ endpoint, day }` with the learner's local `YYYY-MM-DD` after a lesson and returns `{ ok: true }`. The day must lie within two days of the server's UTC date. The latest reported day is kept; unknown endpoints are ignored.

Once a minute the scheduler sends one reminder per subscription and local day, from `time` until 23:00 in `zone`, unless the learner reported practice for that day or later. Each push is a `POST` with an empty body and `TTL: 14400`, `Urgency: normal`, `Topic: reminder`, `Content-Length: 0` and `Authorization: vapid t=<JWT>, k=<key>`. The ES256 token has `aud` set to the endpoint origin, `exp` 12 hours ahead and `sub` set to `VAPID_SUBJECT` or `https://` plus the `Host` of the subscribe request. At most four requests per push service run at once, each with a 10-second timeout. Responses 404 and 410 delete the subscription. 429, 5xx, timeouts and network errors are retried after 30 minutes on the same day. Other statuses, such as 400 or 403, end that day's attempts; a subscription that still gets them three days after the first one is deleted. Reminders that were claimed but not confirmed when the server stops are sent again after the restart. Such a retry can rarely deliver twice, so show the notification with a fixed `tag` such as `parlino-reminder`.

## Command-line tools

The tools use only Node, read `DB_PATH` (default `data/parlino.sqlite`), print dates in the local time zone (`TZ`) and create files readable only by their owner. Run them from the project root, or with `docker compose exec app ...` in the Docker deployment. Invalid arguments exit with status 2 and a usage message; `--help` prints it.

### Reading reports

```sh
node server/reports.mjs                        # readable list, oldest first
node server/reports.mjs --since 2026-12-01     # from this local date on
node server/reports.mjs --course de-it         # one course
node server/reports.mjs --json > reports.json  # one array: id, created (ISO 8601 UTC), course, exercise,
                                               # reason, prompt, expected, answer, comment, user
node server/reports.mjs --csv > reports.csv    # RFC 4180, UTF-8, CRLF rows
node server/reports.mjs --delete-before 2026-06-01   # delete older reports (optionally with --course)
DB_PATH=backup.sqlite node server/reports.mjs  # another database file
```

Filters combine. `user` is the username or `null` for guests. In CSV, cells containing a comma, semicolon, tab, quote or line break are quoted, and cells starting with `=`, `+`, `-`, `@`, tab or carriage return get a leading apostrophe so that spreadsheets do not run them as formulas; use `--json` for the exact text. Excel needs **Data → From Text/CSV** with UTF-8 for accented characters.

### Accounts

```sh
node server/accounts.mjs                       # table: created, last seen, sessions, progress size, XP, reports, name
node server/accounts.mjs --json
node server/accounts.mjs --delete Spammer_1 --delete Spammer_2
```

Deleting works while the server runs and removes the same data as `POST /api/delete`. It exits with status 1 if a username was not found.

### Backups and restores

```sh
node server/backup.mjs backups/parlino-2026-12-17.sqlite   # new file; never overwrites
node server/backup.mjs - > parlino-2026-12-17.sqlite       # to standard output
node server/restore.mjs parlino-2026-12-17.sqlite          # stop the server first
node server/restore.mjs - < parlino-2026-12-17.sqlite
```

A backup is a consistent snapshot made with `VACUUM INTO`, including recent changes still in the WAL file, and can be taken while the server runs. `restore.mjs` refuses while another process has the database open. It first runs SQLite's integrity check on the backup and checks that it is a Parlino database, then keeps the current database as `parlino.sqlite.before-restore` (replacing an older one), removes the old WAL files and moves the backup into place.

## Operating notes

- **Data and retention.** SQLite holds accounts, learning snapshots, reports, reminder subscriptions and the VAPID private key (`meta` table). Protect the directory, including WAL sidecars; learning data is not encrypted. Passwords use salted scrypt. Only SHA-256 digests of random session tokens are stored. Push endpoints are capability URLs and never appear in logs. Deleted rows are overwritten in the database file (`secure_delete`), but stay in backups until those are deleted. Accounts stay until they are deleted; sessions expire after 30 days; reports stay until `--delete-before` or until 50 000 newer ones push them out; subscriptions go when unsubscribed, rejected by the push service or deleted with their account.
- **Cookies and HTTPS.** Use HTTPS beyond loopback. After switching an existing HTTPS installation to this version, learners sign in once more, because the session cookie got its `__Host-` name.
- **Reverse proxy.** Behind a TLS-terminating proxy, set `SECURE_COOKIES=1`; otherwise the origin check rejects every `https://` browser request. The proxy must **preserve the original `Host` header**, including any non-default port, because the origin check compares it with the browser's `Origin`. Set `TRUST_PROXY` to the number of proxies that append the client address to `X-Forwarded-For`; the server then reads the entry that many places from the right and ignores anything a client wrote further left. Keep the HTTP listener private so that clients cannot reach it directly and forge the header. Caddy's `reverse_proxy` does both by default (`TRUST_PROXY=1`); behind a CDN, list its address ranges as `trusted_proxies` in Caddy and use `TRUST_PROXY=2`. For nginx use `proxy_set_header Host $http_host;` (`$host` drops the port) and `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`. Without `TRUST_PROXY`, forwarded headers are ignored and all users behind the proxy share one quota.
- **Limits.** This is a small, single-process service. Rate limits count per client address: IPv4 addresses (also written as `::ffff:a.b.c.d`) one by one, IPv6 addresses by their /64 prefix. Per fixed one-minute window: 300 API requests and 20 requests to `register`, `login`, `password` and `delete`. Per hour: 30 registrations and 20 reports. Per day: 30 new reminder subscriptions. Per account: 10 new reminder subscriptions a day and 60 progress saves a minute. Each limit table holds 10 000 entries and makes room by forgetting the oldest one, so a flood of new addresses weakens the limits instead of locking everybody out. At most four password derivations run at once (fewer on small machines). Users behind one NAT share these quotas. Registration is open by default; there is no email recovery.
- **Security headers.** App responses carry `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` and `Permissions-Policy: camera=(), geolocation=(), microphone=(self), payment=(), usb=(), clipboard-write=(self)`. The built app needs no inline scripts or styles. Zod must run with `z.config({ jitless: true })` before the first schema is created, or its `new Function` probe is reported as a CSP violation.
- **Reminders.** The server needs outgoing HTTPS to the push services. After each pass that sent something it logs a line such as `Parlino reminders: 12 sent, 1 removed, 0 failed`; failures are grouped by push host and status. Unexpected API errors are logged with their stack. Safari's push service requires a valid contact, so set `VAPID_SUBJECT` in production. Replacing the database replaces the VAPID key; browsers must then subscribe again.
- **Weeks.** Weekly XP sums the client's local day labels from Monday through Sunday using the **server's local week**. Set `TZ` on the Node process to align the instance with learners. Cheers roll over on the same boundary. Scores are client-reported and suitable for friendly practice only. Reminders use each subscription's own time zone.
