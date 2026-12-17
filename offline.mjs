import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

// Include the notices for everything distributed in the browser bundle.
const { dependencies } = JSON.parse(await readFile('package.json', 'utf8'))
const notices = ['Parlino', await readFile('LICENSE', 'utf8')]
for (const name of [...Object.keys(dependencies), 'scheduler']) {
  notices.push(name, await readFile(`node_modules/${name}/LICENSE`, 'utf8'))
}
notices.push('Speech audio', `The course audio in /voice/ was synthesised with Piper (https://github.com/OHF-Voice/piper1-gpl)
using these voices from https://huggingface.co/rhasspy/piper-voices:
- it_IT-paola-medium: OHF-Voice dataset, CC0. Fine-tuned from the hifi_tts_92 base model, which was trained on the
  Hi-Fi Multi-Speaker English TTS Dataset by NVIDIA Corporation, CC BY 4.0 (https://www.openslr.org/109/).
- de_DE-thorsten-medium: Thorsten-Voice dataset by Thorsten Müller, CC0; fine-tuned from the rdh base model, CC0.
- en_US-ljspeech-medium: LJ Speech dataset by Keith Ito and Linda Johnson, public domain.
- es_MX-ald-medium: Ald Mexican Spanish speech dataset, Unlicense; fine-tuned from the rdh base model, CC0.`)
await writeFile('dist/licenses.txt', notices.join('\n\n'))

const all = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter(file => file.isFile() && file.name !== 'sw.js')
  .map(file => `${file.parentPath}/${file.name}`.replaceAll('\\', '/').slice(4)).sort()
const digest = async paths => {
  const hash = createHash('sha256')
  for (const path of paths) hash.update(path).update(await readFile(`dist${path}`))
  return hash.digest('hex').slice(0, 15)
}

// The app shell is cached on install. Each course's audio has its own cache,
// filled on first use, which survives app updates while the audio is unchanged.
const files = all.filter(path => !path.startsWith('/voice/'))
const core = `parlino-${await digest(files)}`
const voices = {}
for (const course of new Set(all.filter(path => path.startsWith('/voice/')).map(path => path.split('/')[2]))) {
  voices[course] = `parlino-voice-${course}-${await digest(all.filter(path => path.startsWith(`/voice/${course}/`)))}`
}

await writeFile('dist/sw.js', `
const core = ${JSON.stringify(core)}
const voices = ${JSON.stringify(voices)}
const files = ${JSON.stringify(files)}
const keep = new Set([core, 'parlino-prefs', ...Object.values(voices)])
self.addEventListener('install', event => event.waitUntil(caches.open(core).then(c => c.addAll(files))))
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const old of await caches.keys()) {
    if (old.startsWith('parlino-') && !keep.has(old)) await caches.delete(old)
  }
  await self.clients.claim()
})()))
// The app asks to switch to a waiting version when the learner accepts the update.
self.addEventListener('message', event => {
  if (event.data === 'skip-waiting') self.skipWaiting()
})
self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname === '/api' || url.pathname.startsWith('/api/')) return
  const voice = /^\\/voice\\/([a-z]{2}-[a-z]{2})\\//.exec(url.pathname)
  if (voice && voices[voice[1]]) {
    event.respondWith(caches.open(voices[voice[1]]).then(async cache => {
      const hit = await cache.match(url.pathname)
      if (hit) return hit
      const response = await fetch(url.pathname)
      if (response.ok) await cache.put(url.pathname, response.clone())
      return response
    }))
    return
  }
  const path = request.mode === 'navigate' && !url.pathname.includes('.') ? '/index.html' : url.pathname
  if (files.includes(path)) event.respondWith(caches.open(core).then(async c => (await c.match(path)) || fetch(request)))
})
// Daily reminders arrive without a payload; the app stores the text in its interface language.
self.addEventListener('push', event => event.waitUntil((async () => {
  const saved = await caches.open('parlino-prefs').then(c => c.match('/__prefs'))
  const { title, body } = saved ? await saved.json() : { title: 'Parlino', body: '' }
  await self.registration.showNotification(title, {
    body, icon: '/icon-192.png', badge: '/icon-192.png', tag: 'parlino-reminder', data: '/',
  })
})()))
self.addEventListener('notificationclick', event => {
  event.notification.close()
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const client = open.find(c => new URL(c.url).origin === location.origin)
    return client ? client.focus() : self.clients.openWindow('/')
  })())
})
`)
