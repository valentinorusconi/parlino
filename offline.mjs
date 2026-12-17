import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

// Include the notices for everything distributed in the browser bundle.
const { dependencies } = JSON.parse(await readFile('package.json', 'utf8'))
const notices = ['Parlino', await readFile('LICENSE', 'utf8')]
for (const name of [...Object.keys(dependencies), 'scheduler']) {
  notices.push(name, await readFile(`node_modules/${name}/LICENSE`, 'utf8'))
}
await writeFile('dist/licenses.txt', notices.join('\n\n'))

// A versioned, complete snapshot so a lesson also works on the first offline visit.
const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter(file => file.isFile() && file.name !== 'sw.js')
  .map(file => `${file.parentPath}/${file.name}`.replaceAll('\\', '/').slice(4)).sort()
const hash = createHash('sha256')
for (const path of files) hash.update(path).update(await readFile(`dist${path}`))
const cache = 'parlino-' + hash.digest('hex').slice(0, 15)
await writeFile('dist/sw.js', `
const cache = ${JSON.stringify(cache)}
const files = ${JSON.stringify(files)}
self.addEventListener('install', event => event.waitUntil(caches.open(cache).then(c => c.addAll(files))))
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const old of await caches.keys()) {
    if (old.startsWith('parlino-') && old !== cache) await caches.delete(old)
  }
  await self.clients.claim()
})()))
self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname === '/api' || url.pathname.startsWith('/api/')) return
  const path = request.mode === 'navigate' && !url.pathname.includes('.') ? '/index.html' : url.pathname
  if (files.includes(path)) event.respondWith(caches.open(cache).then(async c => (await c.match(path)) || fetch(request)))
})
`)
