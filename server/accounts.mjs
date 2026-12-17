// Lists accounts or deletes them, for example after a wave of spam registrations.
// Usage: node server/accounts.mjs [--json]
//        node server/accounts.mjs --delete <username> [--delete <username> ...]
import { existsSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { parseArgs } from 'node:util'
import { defaultDbPath, deleteUser, openDatabase } from './api.mjs'
import { publicLabel } from './input.mjs'

const usage = `Usage: node server/accounts.mjs [--json]
       node server/accounts.mjs --delete <username> [--delete <username> ...]

Lists the accounts, oldest first, with their creation date, last sign-in or save,
active sessions, size of the saved progress, XP, reports and public name.
--delete removes accounts with their sessions, follows, cheers, reminders and reports;
usernames are not case-sensitive. This works while the server is running.
The database is DB_PATH, by default data/parlino.sqlite in the project.`

function exit(message, code = 2) {
  console.error(code === 2 ? `${message}\n\n${usage}` : message)
  process.exit(code)
}

let options
try {
  options = parseArgs({
    options: {
      json: { type: 'boolean' },
      delete: { type: 'string', multiple: true },
      help: { type: 'boolean', short: 'h' },
    },
  }).values
} catch (error) {
  exit(error.message)
}
if (options.help) {
  console.log(usage)
  process.exit()
}
if (options.json && options.delete) exit('Use --delete without --json.')
const path = process.env.DB_PATH || defaultDbPath
if (!existsSync(path)) exit(`Cannot open the database ${path}: no such file`, 1)

if (options.delete) {
  const db = openDatabase(path)
  let missing = 0
  for (const username of options.delete) {
    const account = db.prepare('SELECT id, username FROM users WHERE username = ?').get(username)
    if (!account) {
      console.error(`No account named ${username}.`)
      missing++
      continue
    }
    db.exec('BEGIN IMMEDIATE')
    try {
      deleteUser(db, account.id)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    console.log(`Deleted ${account.username}.`)
  }
  db.close()
  process.exit(missing ? 1 : 0)
}

let db
try {
  db = new DatabaseSync(path, { readOnly: true })
} catch (error) {
  exit(`Cannot open the database ${path}: ${error.message}`, 1)
}
const tables = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(row => row.name))
const columns = new Set(tables.has('users')
  ? db.prepare("SELECT name FROM pragma_table_info('users')").all().map(row => row.name) : [])
const column = name => columns.has(name) ? `u.${name}` : 'NULL'
const count = (table, where) => tables.has(table) ? `(SELECT count(*) FROM ${table} WHERE ${where})` : '0'
const rows = tables.has('users') ? db.prepare(`
  SELECT u.username, u.name, ${column('created')} AS created, ${column('seen')} AS seen, u.xp,
         coalesce(length(CAST(u.progress AS BLOB)), 0) AS progressBytes,
         ${count('sessions', 'user_id = u.id AND expires > :now')} AS sessions,
         ${count('reports', 'user_id = u.id')} AS reports
  FROM users u ORDER BY u.id
`).all({ now: Date.now() }) : []
db.close()

const accounts = rows.map(row => ({
  username: row.username,
  name: publicLabel(row.name ?? ''),
  created: row.created === null ? null : new Date(row.created).toISOString(),
  seen: row.seen === null ? null : new Date(row.seen).toISOString(),
  sessions: row.sessions,
  progressBytes: row.progressBytes,
  xp: row.xp,
  reports: row.reports,
}))
if (options.json) {
  console.log(JSON.stringify(accounts, null, 2))
  process.exit()
}
if (!accounts.length) {
  console.log('No accounts.')
  process.exit()
}

const pad = value => String(value).padStart(2, '0')
function day(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
const table = [['Username', 'Created', 'Last seen', 'Sessions', 'Progress', 'XP', 'Reports', 'Name'],
  ...accounts.map(account => [
    account.username, day(account.created), day(account.seen), account.sessions,
    `${Math.ceil(account.progressBytes / 1024)} KiB`, account.xp, account.reports, account.name,
  ].map(String))]
const widths = table[0].map((_, i) => Math.max(...table.map(row => row[i].length)))
const right = new Set([3, 4, 5, 6])
for (const row of table) {
  console.log(row.map((text, i) => i === row.length - 1 ? text
    : right.has(i) ? text.padStart(widths[i]) : text.padEnd(widths[i])).join('  '))
}
console.log(`\n${accounts.length} account${accounts.length === 1 ? '' : 's'}`)
