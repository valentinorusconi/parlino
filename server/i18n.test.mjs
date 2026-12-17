import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { languages, messages, pickLanguage, translate } from './i18n.mjs'
import { credentials, fixture } from './testing.mjs'

test('Accept-Language picks de, en or it by weight and defaults to German', () => {
  const cases = {
    '': 'de',
    en: 'en',
    it: 'it',
    de: 'de',
    'en-US,en;q=0.9': 'en',
    'IT-ch': 'it',
    'de_AT': 'de',
    'fr-FR, it;q=0.8, en;q=0.9': 'en',
    'fr, es;q=0.9': 'de',
    'it;q=0.5, en;q=0.5': 'it',
    'en;q=0, it;q=0.1': 'it',
    'en;q=0': 'de',
    '*;q=0.9, en;q=0.8': 'de',
    'en;q=0.8, *': 'de',
    'en;q=1.5, it;q=0.2': 'it',
    'en;q=abc, it;q=0.2': 'it',
    'en; q=0.7 , it ; q = 0.8': 'it',
    'de-DE;q=0.1, en-GB;q=0.2': 'en',
    'en-GB;level=1;q=0.4, it-IT;q=0.3': 'en',
  }
  for (const [header, lang] of Object.entries(cases)) assert.equal(pickLanguage(header), lang, header)
  assert.equal(pickLanguage(undefined), 'de')
  assert.equal(pickLanguage(`${'fr,'.repeat(100)}en`), 'de', 'only the first 32 ranges are read')
})

test('every message exists in German, English and Italian', () => {
  for (const [key, entry] of Object.entries(messages)) {
    assert.deepEqual(Object.keys(entry).sort(), [...languages].sort(), key)
    for (const lang of languages) assert.ok(entry[lang].trim(), `${key}.${lang}`)
  }
  assert.equal(translate('missing', 'en'), messages.server.en)
  assert.equal(translate('__proto__', 'it'), messages.server.it)
  // Every literal key passed to an error in the server code has a translation.
  const dir = new URL('.', import.meta.url)
  const used = new Set()
  for (const file of readdirSync(dir).filter(name => name.endsWith('.mjs') && !name.endsWith('.test.mjs'))) {
    const source = readFileSync(new URL(file, dir), 'utf8')
    for (const [, key] of source.matchAll(/(?:ApiError\(\d{3}, |fail\(req, res, \d{3}, |verify\(id, \w+, |checked, )'(\w+)'/g)) {
      used.add(key)
    }
  }
  // Both directions: no missing translations and no unused messages (`server` is the fallback).
  assert.deepEqual([...used].sort(), Object.keys(messages).filter(key => key !== 'server').sort())
})

test('API errors keep their status and shape and follow Accept-Language', async t => {
  const { call, close, logs, advance } = await fixture(t)
  const expectations = [
    ['me', { headers: { Origin: 'null' }, status: 403 }, 'origin'],
    ['missing', { status: 404 }, 'route'],
    ['register', { status: 405 }, 'method'],
    ['community', { status: 401 }, 'login'],
    ['login', { body: credentials, headers: { 'Content-Type': 'text/plain' }, status: 415 }, 'json'],
    ['login', { body: 'x'.repeat(4097), status: 413 }, 'tooLarge'],
    ['login', { body: '{', status: 400 }, 'invalidJson'],
    ['register', { body: { ...credentials, username: 'x' }, status: 400 }, 'username'],
    ['login', { body: { ...credentials, password: 'kurz' }, status: 400 }, 'password'],
    ['login', { body: credentials, status: 401 }, 'credentials'],
  ]
  for (const [lang, header] of [['de', undefined], ['en', 'en-GB,en;q=0.9'], ['it', 'it']]) {
    for (const [path, options, key] of expectations) {
      const headers = { ...options.headers, ...(header && { 'Accept-Language': header }) }
      const { data, headers: response } = await call(path, { ...options, headers })
      assert.equal(data.error, messages[key][lang], `${path} ${lang}`)
      assert.equal(response.get('content-language'), lang)
    }
    advance(60_000) // Seven password-route requests per pass; the window allows 20.
  }
  // German remains the unchanged default.
  assert.equal((await call('missing', { status: 404 })).data.error, 'Unbekannte API-Adresse.')
  assert.equal((await call('community', { status: 401 })).data.error, 'Bitte melde dich an.')

  // Unexpected failures are logged and answered with the generic, localised message.
  close()
  const cookie = `parlino_session=${'a'.repeat(43)}`
  const { data } = await call('me', { cookie, status: 500, headers: { 'Accept-Language': 'it' } })
  assert.equal(data.error, 'Errore del server. Riprova più tardi.')
  assert.match(logs.at(-1), /^Parlino API error on \/api\/me: Error: database is not open/)
})
