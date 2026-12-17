// Lists the content reports learners sent from the app, or deletes old ones.
// Usage: node server/reports.mjs [--json | --csv] [--since YYYY-MM-DD] [--course de-it]
//        node server/reports.mjs --delete-before YYYY-MM-DD [--course de-it]
import { existsSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { parseArgs } from 'node:util'
import { defaultDbPath } from './api.mjs'

const usage = `Usage: node server/reports.mjs [--json | --csv] [--since YYYY-MM-DD] [--course de-it]
       node server/reports.mjs --delete-before YYYY-MM-DD [--course de-it]

Prints the content reports sent from the app, oldest first.
  --json                one JSON array
  --csv                 CSV with a header row (RFC 4180, UTF-8)
  --since DATE          only reports from this local date on (set TZ for another time zone)
  --course ID           only reports for one course, e.g. de-it
  --delete-before DATE  delete the reports from before this local date instead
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
      csv: { type: 'boolean' },
      since: { type: 'string' },
      course: { type: 'string' },
      'delete-before': { type: 'string' },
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
if (options.json && options.csv) exit('Choose either --json or --csv.')
const removing = options['delete-before'] !== undefined
if (removing && (options.json || options.csv || options.since !== undefined)) {
  exit('Use --delete-before alone or with --course.')
}

/** Local midnight at the start of a YYYY-MM-DD date. */
function startOf(text) {
  const [, year, month, day] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)?.map(Number) ?? []
  const date = new Date(2000, 0, 1)
  date.setFullYear(year, month - 1, day)
  if (!year || date.getMonth() !== month - 1 || date.getDate() !== day) exit(`Invalid date: ${text}`)
  return date.getTime()
}
const since = options.since === undefined ? 0 : startOf(options.since)
const course = options.course ?? null
if (course !== null && !/^[a-z]{2}-[a-z]{2}$/.test(course)) exit(`Invalid course: ${course}`)

const path = process.env.DB_PATH || defaultDbPath
let db
try {
  // Opening for writing would create a missing file.
  if (!existsSync(path)) throw new Error('no such file')
  db = new DatabaseSync(path, { readOnly: !removing })
  db.exec('PRAGMA busy_timeout = 5000')
} catch (error) {
  exit(`Cannot open the database ${path}: ${error.message}`, 1)
}
const hasReports = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'reports'").get()

if (removing) {
  const before = startOf(options['delete-before'])
  const { changes } = hasReports ? db.prepare('DELETE FROM reports WHERE created < ? AND (? IS NULL OR course = ?)')
    .run(before, course, course) : { changes: 0 }
  console.log(`Deleted ${changes} report${changes === 1 ? '' : 's'} from before ${options['delete-before']}.`)
  db.close()
  process.exit()
}

const columns = ['id', 'created', 'course', 'exercise', 'reason', 'prompt', 'expected', 'answer', 'comment', 'user']
const rows = hasReports ? db.prepare(`
  SELECT r.id, r.created, r.course, r.exercise, r.reason, r.prompt, r.expected, r.answer, r.comment,
         u.username AS user
  FROM reports r LEFT JOIN users u ON u.id = r.user_id
  WHERE r.created >= ? AND (? IS NULL OR r.course = ?)
  ORDER BY r.id
`).iterate(since, course, course) : []

process.stdout.on('error', error => {
  if (error.code === 'EPIPE') process.exit()
  throw error
})
const out = text => process.stdout.write(text)

// The API rejects these characters; still never pass them to a terminal.
const hidden = /[\p{Cc}\p{Zl}\p{Zp}\p{Bidi_Control}]/gu
function visible(text) {
  return text.replace(hidden, char => `<U+${char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}>`)
}

function localTime(ms) {
  const date = new Date(ms)
  const pad = value => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

// Spreadsheets run cells that start like a formula; prefix those with an apostrophe.
// Quote separators of other locales too: Excel splits on ";" in many of them.
function cell(value) {
  let text = value === null ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",;\t\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

let count = 0
if (options.csv) out(`${columns.join(',')}\r\n`)
if (options.json) out('[')
for (const row of rows) {
  const report = { ...row, created: new Date(row.created).toISOString() }
  if (options.json) {
    out(`${count ? ',' : ''}\n  ${JSON.stringify(report)}`)
  } else if (options.csv) {
    out(`${columns.map(column => cell(report[column])).join(',')}\r\n`)
  } else {
    const field = (label, text) => {
      const [first, ...more] = (text || '—').split('\n').map(visible)
      return [`    ${label.padEnd(10)}${first}`, ...more.map(line => `${' '.repeat(14)}${line}`)].join('\n')
    }
    out(`${count ? '\n' : ''}#${row.id}  ${localTime(row.created)}  ${row.course}  ${row.reason}  ` +
      `${visible(row.exercise)}  (${row.user ?? 'guest'})\n` +
      `${field('Prompt:', row.prompt)}\n${field('Expected:', row.expected)}\n` +
      `${field('Answer:', row.answer)}\n${field('Comment:', row.comment)}\n`)
  }
  count++
}
if (options.json) out(count ? '\n]\n' : ']\n')
if (!options.json && !options.csv) out(count ? `\n${count} report${count === 1 ? '' : 's'}\n` : 'No reports.\n')
db.close()
