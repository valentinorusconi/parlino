import { createReadStream } from 'node:fs'
import { realpath, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createApi } from './api.mjs'
import { pickLanguage, translate } from './i18n.mjs'

const defaultDist = fileURLToPath(new URL('../dist', import.meta.url))
// The built app has no inline scripts or styles. Audio plays from blob: URLs.
export const contentSecurityPolicy = [
  "default-src 'self'", "script-src 'self'", "style-src 'self'", "img-src 'self' data: blob:",
  "font-src 'self' data:", "media-src 'self' blob:", "connect-src 'self'", "worker-src 'self'",
  "manifest-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ')
// Speaking exercises use the microphone; invitation links use the clipboard.
export const permissionsPolicy = 'camera=(), geolocation=(), microphone=(self), payment=(), usb=(), clipboard-write=(self)'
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

function fail(req, res, status, key) {
  const lang = pickLanguage(req.headers['accept-language'])
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Language': lang,
  })
  res.end(translate(key, lang))
}

async function serveDist(req, res, distDir) {
  res.on('error', () => res.destroy())
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'same-origin')
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  res.setHeader('Content-Security-Policy', contentSecurityPolicy)
  res.setHeader('Permissions-Policy', permissionsPolicy)
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD')
    return fail(req, res, 405, 'method')
  }
  const name = assetName(req.url)
  if (!name) return fail(req, res, 400, 'address')
  const root = await realpath(distDir)
  let asset = await findAsset(root, name)
  if (!asset && !extname(name) && name !== 'assets' && !name.startsWith('assets/')) {
    asset = await findAsset(root, 'index.html')
  }
  if (!asset) return fail(req, res, 404, 'notFound')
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
        if (error.code === 'ENOENT') return fail(req, res, 503, 'build')
        fail(req, res, 500, 'file')
      })
    })
  })
  server.once('close', api.close)
  return server
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // The database and its WAL files are only for the server's user.
  process.umask(0o077)
  const host = process.env.HOST || '127.0.0.1'
  const port = Number(process.env.PORT || 4317)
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
  // Finish open requests and close the database on `docker stop` or Ctrl+C.
  // As PID 1 in a container, Node would otherwise ignore SIGTERM.
  const stop = () => {
    server.close()
    setTimeout(() => process.exit(), 5_000).unref()
  }
  process.once('SIGTERM', stop)
  process.once('SIGINT', stop)
}
