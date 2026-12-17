import { createReadStream } from 'node:fs'
import { realpath, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createApi } from './api.mjs'

const defaultDist = fileURLToPath(new URL('../dist', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.map': 'application/json',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
}

function assetName(url) {
  let path
  try {
    path = decodeURIComponent(url.split('?', 1)[0])
  } catch {
    return null
  }
  // Validate the decoded path before joining, including platform-specific separators.
  if (!path.startsWith('/') || path.includes('//') || /[\\:?#\u0000-\u001f\u007f]/u.test(path) ||
      path.split('/').some(part => part.startsWith('.')) || /^\/api(?:\/|$)/.test(path)) return null
  return path.slice(1) || 'index.html'
}

async function findAsset(root, name) {
  const path = join(root, name)
  try {
    // The canonical root is trusted; links inside the build are not served.
    if (await realpath(path) !== path) return null
    const info = await stat(path)
    return info.isFile() ? { path, size: info.size } : null
  } catch (error) {
    if (['ENOENT', 'ENOTDIR', 'ENAMETOOLONG', 'ELOOP', 'EACCES'].includes(error.code)) return null
    throw error
  }
}

function fail(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(text)
}

async function serveDist(req, res, distDir) {
  res.on('error', () => res.destroy())
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'same-origin')
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  res.setHeader('Content-Security-Policy', "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'")
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD')
    return fail(res, 405, 'Diese Methode ist hier nicht erlaubt.')
  }
  const name = assetName(req.url)
  if (!name) return fail(res, 400, 'Ungültige Adresse.')
  const root = await realpath(distDir)
  let asset = await findAsset(root, name)
  if (!asset && !extname(name) && name !== 'assets' && !name.startsWith('assets/')) {
    asset = await findAsset(root, 'index.html')
  }
  if (!asset) return fail(res, 404, 'Datei nicht gefunden.')
  if (res.destroyed) return
  const hashed = /^assets\/.+-[\w-]{8,}\.[\w]+$/.test(name)
  res.setHeader('Cache-Control', hashed ? 'public, max-age=31536000, immutable' : 'no-cache')
  res.setHeader('Content-Type', types[extname(asset.path).toLowerCase()] ?? 'application/octet-stream')
  res.setHeader('Content-Length', asset.size)
  if (req.method === 'HEAD') return res.end()
  await pipeline(createReadStream(asset.path), res)
}

export function createParlinoServer({ distDir = defaultDist, ...apiOptions } = {}) {
  const api = createApi(apiOptions)
  const server = createServer({ headersTimeout: 10_000, requestTimeout: 30_000 }, (req, res) => {
    api(req, res, () => {
      serveDist(req, res, distDir).catch(error => {
        if (res.destroyed || res.headersSent) return res.destroy()
        if (error.code === 'ENOENT') return fail(res, 503, 'Bitte zuerst npm run build ausführen.')
        fail(res, 500, 'Die Datei konnte nicht geladen werden.')
      })
    })
  })
  server.once('close', api.close)
  return server
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const host = process.env.HOST || '127.0.0.1'
  const port = Number(process.env.PORT || 4173)
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Ungültiger PORT.')
  const server = createParlinoServer()
  server.on('error', error => {
    console.error(`Parlino konnte nicht gestartet werden (${error.code}).`)
    process.exitCode = 1
  })
  server.listen(port, host, () => {
    const address = host.includes(':') ? `[${host}]` : host
    console.log(`Parlino: http://${address}:${server.address().port}`)
  })
}
