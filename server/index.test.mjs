import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { get } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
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
