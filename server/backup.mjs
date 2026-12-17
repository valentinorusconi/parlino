// Writes a consistent copy of the database while the server keeps running.
// Usage: node server/backup.mjs <file>   or   node server/backup.mjs - > backup.sqlite
import { createReadStream, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { pipeline } from 'node:stream/promises'
import { defaultDbPath } from './api.mjs'

// Backups hold password hashes and learning data: readable by their owner only.
process.umask(0o077)
const usage = `Usage: node server/backup.mjs <file>
       node server/backup.mjs - > parlino-backup.sqlite

Copies the database (DB_PATH, by default data/parlino.sqlite) into a new file,
or to standard output with "-". The copy is a consistent snapshot, also while the
server is running. An existing file is never overwritten.`

const args = process.argv.slice(2)
if (args.length !== 1 || args[0] === '-h' || args[0] === '--help') {
  console.error(usage)
  process.exit(args.length === 1 ? 0 : 2)
}
const source = process.env.DB_PATH || defaultDbPath
const toStdout = args[0] === '-'
const scratch = toStdout ? mkdtempSync(join(tmpdir(), 'parlino-backup-')) : null
const target = toStdout ? join(scratch, 'parlino.sqlite') : args[0]
try {
  const db = new DatabaseSync(source, { readOnly: true })
  try {
    db.prepare('VACUUM INTO ?').run(target)
  } finally {
    db.close()
  }
  if (toStdout) await pipeline(createReadStream(target), process.stdout)
  else console.error(`Backup written to ${target}`)
} catch (error) {
  console.error(`Backup failed: ${error.message}`)
  process.exitCode = 1
} finally {
  if (scratch) rmSync(scratch, { recursive: true, force: true })
}
