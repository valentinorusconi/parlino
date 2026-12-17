import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, mkdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { get } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createParlinoServer } from './index.mjs'

const html = '<!doctype html><title>Parlino</title>'

async function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'parlino-static-'))
  const distDir = join(dir, 'dist')
  mkdirSync(join(distDir, 'assets'), { recursive: true })
  writeFileSync(join(distDir, 'index.html'), html)
  writeFileSync(join(distDir, '.private'), 'private')
  writeFileSync(join(dir, 'secret.txt'), 'private')
  symlinkSync(join(dir, 'secret.txt'), join(distDir, 'alias.txt'))
  symlinkSync(dir, join(distDir, 'assets', 'link'))
  const server = createParlinoServer({ distDir, dbPath: join(dir, 'data', 'test.sqlite') })
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    rmSync(dir, { recursive: true, force: true })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return { origin: `http://127.0.0.1:${server.address().port}`, distDir }
}

test('serves the SPA, assets and API on one port without turning errors into HTML', async t => {
  const { origin, distDir } = await fixture(t)
  for (const path of ['/', '/index.html', '/unit/ciao?from=home']) {
    const res = await fetch(origin + path)
    assert.equal(res.status, 200)
    assert.match(res.headers.get('content-type'), /^text\/html/)
    assert.equal(res.headers.get('cache-control'), 'no-cache')
    assert.equal(await res.text(), html)
  }
  const assets = {
    'manifest.webmanifest': 'application/manifest+json',
    'sw.js': 'text/javascript',
    'assets/app-12345678.js': 'text/javascript',
    'assets/style-12345678.css': 'text/css',
    'assets/type.woff2': 'font/woff2',
    'icon-192.png': 'image/png',
    'pino.webp': 'image/webp',
    'ciao.svg': 'image/svg+xml',
  }
  for (const [file, type] of Object.entries(assets)) {
    writeFileSync(join(distDir, file), 'content')
    const res = await fetch(`${origin}/${file}?v=1`)
    assert.equal(res.headers.get('content-type').split(';')[0], type)
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
    if (file === 'sw.js') assert.equal(res.headers.get('cache-control'), 'no-cache')
    assert.equal(await res.text(), 'content')
  }
  const head = await fetch(`${origin}/sw.js`, { method: 'HEAD' })
  assert.equal(head.headers.get('content-length'), '7')
  assert.equal(await head.text(), '')
  for (const path of ['/', '/sw.js', '/missing.js']) {
    const res = await fetch(origin + path)
    assert.equal(res.headers.get('content-security-policy'), "default-src 'self'; script-src 'self'; style-src 'self'; " +
      "img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; worker-src 'self'; " +
      "manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'", path)
    assert.match(res.headers.get('permissions-policy'), /microphone=\(self\).*clipboard-write=\(self\)/)
    await res.arrayBuffer()
  }
  assert.equal((await fetch(origin, { method: 'POST' })).status, 405)
  assert.deepEqual(await (await fetch(`${origin}/api/me`)).json(), { user: null })
  const missing = await fetch(`${origin}/api/typo`)
  assert.equal(missing.status, 404)
  assert.equal(typeof (await missing.json()).error, 'string')
  for (const path of ['/missing.js', '/assets/unknown', '/data/test.sqlite', '/server/api.mjs']) {
    assert.equal((await fetch(origin + path)).status, 404)
  }
})

test('raw, encoded and symlink paths cannot serve files outside dist', async t => {
  const { origin } = await fixture(t)
  for (const path of [
    '/../secret.txt', '/%2e%2e/secret.txt', '/..%2Fsecret.txt', '/%2e.%5Csecret.txt',
    '//secret.txt', '/.private', '/%00', '/%FF', '/alias.txt', '/assets/link/secret.txt',
  ]) {
    // Keep dot segments intact rather than normalizing them in a URL constructor.
    const [response] = await once(get(origin, { path }), 'response')
    response.resume()
    assert.ok([400, 404].includes(response.statusCode), `${path}: ${response.statusCode}`)
  }
})

test('disconnecting in the middle of a download does not interrupt other requests', async t => {
  const { origin, distDir } = await fixture(t)
  writeFileSync(join(distDir, 'big.js'), Buffer.alloc(2 * 1024 * 1024))
  const [response] = await once(get(`${origin}/big.js`), 'response')
  await once(response, 'data')
  response.destroy()
  assert.equal(await (await fetch(origin)).text(), html)
})

test('plain-text errors follow Accept-Language with German as default', async t => {
  const { origin } = await fixture(t)
  const text = async (path, lang, init = {}) => {
    const res = await fetch(origin + path, { ...init, headers: lang ? { 'Accept-Language': lang } : {} })
    return [res.status, res.headers.get('content-language'), await res.text()]
  }
  assert.deepEqual(await text('/missing.js'), [404, 'de', 'Datei nicht gefunden.'])
  assert.deepEqual(await text('/missing.js', 'en-US,en;q=0.9'), [404, 'en', 'File not found.'])
  assert.deepEqual(await text('/', 'it', { method: 'POST' }), [405, 'it', 'Questo metodo non è consentito qui.'])

  const dir = mkdtempSync(join(tmpdir(), 'parlino-nodist-'))
  const server = createParlinoServer({ distDir: join(dir, 'dist'), dbPath: ':memory:' })
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    rmSync(dir, { recursive: true, force: true })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const res = await fetch(`http://127.0.0.1:${server.address().port}/`, { headers: { 'Accept-Language': 'en' } })
  assert.deepEqual([res.status, await res.text()], [503, 'Please run npm run build first.'])
})

test('the server exits promptly and closes the database on SIGTERM', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'parlino-process-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const dbPath = join(dir, 'parlino.sqlite')
  const env = { ...process.env, HOST: '127.0.0.1', PORT: '0', DB_PATH: dbPath }
  for (const name of ['SECURE_COOKIES', 'TRUST_PROXY', 'VAPID_SUBJECT']) delete env[name]
  const child = spawn(process.execPath, [fileURLToPath(new URL('index.mjs', import.meta.url))], {
    env, stdio: ['ignore', 'pipe', 'ignore'],
  })
  t.after(() => child.kill('SIGKILL'))
  const url = await new Promise((resolve, reject) => {
    let output = ''
    child.stdout.setEncoding('utf8').on('data', chunk => {
      output += chunk
      const match = /Parlino: (http:\/\/\S+)/.exec(output)
      if (match) resolve(match[1])
    })
    child.once('exit', code => reject(new Error(`server exited early with ${code}`)))
  })
  // The keep-alive connection of this request stays open and must not delay the exit.
  assert.deepEqual(await (await fetch(`${url}/api/me`)).json(), { user: null })
  assert.ok(existsSync(`${dbPath}-wal`))
  for (const file of [dbPath, `${dbPath}-wal`]) assert.equal(statSync(file).mode & 0o777, 0o600, file)
  const started = Date.now()
  child.kill('SIGTERM')
  const [code, signal] = await once(child, 'exit')
  assert.deepEqual([code, signal], [0, null])
  assert.ok(Date.now() - started < 3000, `exit took ${Date.now() - started} ms`)
  assert.equal(existsSync(`${dbPath}-wal`), false, 'SQLite removes the WAL file when the database is closed cleanly')
})
