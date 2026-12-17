// Replaces the database with a backup made by backup.mjs. Stop the server first.
// Usage: node server/restore.mjs <file>   or   node server/restore.mjs - < parlino-backup.sqlite
import { randomBytes } from 'node:crypto'
import { copyFileSync, createReadStream, createWriteStream, existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { pipeline } from 'node:stream/promises'
import { defaultDbPath } from './api.mjs'

process.umask(0o077)
const usage = `Usage: node server/restore.mjs <file>
       node server/restore.mjs - < parlino-backup.sqlite

Replaces the database (DB_PATH, by default data/parlino.sqlite) with a backup after
checking the backup's integrity. The previous database is kept next to it as
parlino.sqlite.before-restore. Stop the server first.`

const args = process.argv.slice(2)
if (args.length !== 1 || args[0] === '-h' || args[0] === '--help') {
  console.error(usage)
  process.exit(args.length === 1 ? 0 : 2)
}
const source = args[0]
const target = process.env.DB_PATH || defaultDbPath
const before = `${target}.before-restore`
const incoming = join(dirname(target), `.restore-${randomBytes(6).toString('hex')}.tmp`)

function check(path) {
  const db = new DatabaseSync(path, { readOnly: true })
  try {
    const problems = db.prepare('PRAGMA integrity_check').all().map(row => row.integrity_check)
    if (problems.join() !== 'ok') throw new Error(`the backup is damaged (${problems.slice(0, 3).join('; ')})`)
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'users'").get()) {
      throw new Error('the file is not a Parlino database')
    }
  } finally {
    db.close()
  }
}

/** Saves a copy of the current database; refuses while another process uses it. */
function keepCurrent() {
  let db = null
  try {
    db = new DatabaseSync(target)
    db.exec('PRAGMA busy_timeout = 0; PRAGMA locking_mode = EXCLUSIVE; BEGIN EXCLUSIVE; COMMIT')
  } catch (error) {
    db?.close()
    db = null
    if (/locked|busy/i.test(error.message)) throw new Error('the database is in use. Stop the server first')
  }
  rmSync(before, { force: true })
  try {
    // A consistent copy that includes the WAL file.
    db?.prepare('VACUUM INTO ?').run(before)
  } catch {
    // A damaged database cannot be copied by SQLite.
  } finally {
    db?.close()
  }
  if (!existsSync(before)) copyFileSync(target, before)
}

try {
  mkdirSync(dirname(target), { recursive: true, mode: 0o700 })
  // Copy next to the database first, so that the final rename cannot fail halfway.
  await pipeline(source === '-' ? process.stdin : createReadStream(source), createWriteStream(incoming, { flags: 'wx' }))
  check(incoming)
  if (existsSync(target)) keepCurrent()
  // The old WAL files belong to the old database and must not be applied to the backup.
  for (const suffix of ['-wal', '-shm']) rmSync(`${target}${suffix}`, { force: true })
  renameSync(incoming, target)
  console.error(`Restored ${source === '-' ? 'the backup' : source} to ${target}.` +
    (existsSync(before) ? ` The previous database is ${before}.` : ''))
} catch (error) {
  rmSync(incoming, { force: true })
  console.error(`Restore failed: ${error.message}.`)
  process.exitCode = 1
}
