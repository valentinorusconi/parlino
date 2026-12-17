// Lists the phrases of each course's speech pack. It reads the real course modules, so
// conversation branches, closing lines and complete stories are included.
//
//   node audio/phrases.mjs [course-id ...]                         JSON for audio/generate.py
//   node audio/phrases.mjs --check [--allow-missing] [course-id ...]
//
// Without IDs, every course directory src/course/<from>-<to>/ with an index.ts is used.
// --check verifies public/voice/<course>/ against the current text and fails for courses
// without a pack, unless --allow-missing turns that case into a warning.
import { existsSync } from 'node:fs'
import { readdir, readFile, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const LIMIT = 10_000_000 // bytes per course, including index.json

const args = process.argv.slice(2)
const options = args.filter(arg => arg.startsWith('-'))
const unknown = options.find(option => option !== '--check' && option !== '--allow-missing')
if (unknown) {
  console.error(`Unknown option ${unknown}\nUsage: node audio/phrases.mjs [--check [--allow-missing]] [course-id ...]`)
  process.exit(2)
}
const check = options.includes('--check')
const allowMissing = options.includes('--allow-missing')

// The same rule as src/course/index.ts: every `*-*` directory with an index.ts is a course.
const courses = (await readdir('src/course', { withFileTypes: true }))
  .filter(entry => entry.isDirectory() && /^[^.].*-/.test(entry.name) && existsSync(`src/course/${entry.name}/index.ts`))
  .map(entry => entry.name)
  .sort()
const requested = args.filter(arg => !arg.startsWith('-'))
const failures = requested.filter(id => !courses.includes(id)).map(id => `${id}: no course directory src/course/${id}/`)

/** Groups of one course: Pino's sayings and words of the day, each unit and each conversation. */
function collect(course) {
  const lists = new Map([['pino', [...course.sayings, ...course.daily.map(([phrase]) => phrase)]]])
  const add = (id, lines) => {
    if (!/^[a-z0-9-]+$/.test(id) || lists.has(id)) throw new Error(`invalid or duplicate speech group ${JSON.stringify(id)}`)
    lists.set(id, lines)
  }
  for (const unit of course.units) {
    const lines = unit.words.map(word => word.phrase)
    for (const exercise of unit.lessons.flatMap(lesson => lesson.exercises)) {
      lines.push(exercise.phrase, ...(exercise.pairs ?? []).map(pair => pair.phrase))
      if (exercise.kind === 'dialogue') lines.push(exercise.answer)
    }
    add(unit.id, lines)
  }
  for (const scenario of course.talks) {
    const lines = []
    for (const turn of Object.values(scenario.turns)) {
      lines.push(turn.phrase)
      for (const option of turn.options) {
        lines.push(option.phrase)
        if (typeof option.next === 'object') lines.push(option.next.phrase)
      }
    }
    add(`talk-${scenario.id}`, lines)
  }

  // Each phrase is rendered once per course, in the first group that uses it.
  const seen = new Set()
  const groups = {}
  for (const [id, lines] of lists) {
    const unique = []
    for (const line of lines) {
      const text = line.normalize('NFC').trim()
      if (text && !seen.has(text)) unique.push(text)
      seen.add(text)
    }
    if (unique.length) groups[id] = unique
  }
  return groups
}

// A clip is one complete MPEG-2 Layer III stream at 48 kbit/s, 22,050 Hz, mono, without CRC,
// so the player can decode any slice on its own.
function isClip(data) {
  let at = 0
  while (at + 4 <= data.length) {
    if (data[at] !== 0xff || data[at + 1] !== 0xf3 || (data[at + 2] & 0xfc) !== 0x60 || (data[at + 3] & 0xc0) !== 0xc0) {
      return false
    }
    at += 156 + ((data[at + 2] >> 1) & 1)
  }
  return data.length > 0 && at === data.length
}

const quote = list => list.slice(0, 3).map(text => JSON.stringify(text)).join(', ') + (list.length > 3 ? ', …' : '')

/** Problems of public/voice/<id>/, or undefined when the course has no pack yet. */
async function verify(id, groups) {
  const dir = `public/voice/${id}`
  if (!existsSync(dir)) return
  let index
  try {
    index = JSON.parse(await readFile(`${dir}/index.json`, 'utf8'))
  } catch (error) {
    return [`${dir}/index.json: ${error.code === 'ENOENT' ? 'missing' : error.message}`]
  }

  const problems = []
  const expected = new Map(Object.entries(groups).flatMap(([group, lines]) => lines.map(text => [text, group])))
  const missing = [...expected.keys()].filter(text => !Object.hasOwn(index, text))
  const obsolete = Object.keys(index).filter(text => !expected.has(text))
  const moved = []
  const slices = new Map(Object.keys(groups).map(group => [group, []]))
  for (const [text, entry] of Object.entries(index)) {
    // [file, start, end] and optionally the fingerprint generate.py uses to keep unchanged clips.
    if (!Array.isArray(entry) || entry.length < 3 || entry.length > 4 || typeof entry[0] !== 'string'
      || !Number.isInteger(entry[1]) || !Number.isInteger(entry[2])
      || (entry.length === 4 && !/^[0-9a-f]{12}$/.test(entry[3]))) {
      problems.push(`invalid index entry for ${JSON.stringify(text)}`)
      continue
    }
    const [file, start, end] = entry
    if (expected.has(text) && expected.get(text) !== file) moved.push(text)
    slices.get(file)?.push({ text, start, end })
  }
  if (missing.length) problems.push(`phrases without a clip (${missing.length}): ${quote(missing)}`)
  if (obsolete.length) problems.push(`clips no longer used (${obsolete.length}): ${quote(obsolete)}`)
  if (moved.length) problems.push(`clips in another group's file (${moved.length}): ${quote(moved)}`)

  // The clips of a file follow each other without gaps or overlaps; their order doesn't matter.
  let bytes = (await stat(`${dir}/index.json`)).size
  for (const [group, clips] of slices) {
    let data
    try {
      data = await readFile(`${dir}/${group}.mp3`)
    } catch {
      problems.push(`${group}.mp3 is missing`)
      continue
    }
    bytes += data.length
    let offset = 0
    let problem
    for (const { text, start, end } of clips.sort((a, b) => a.start - b.start)) {
      const clip = JSON.stringify(text)
      if (start !== offset) problem = `${clip} starts at byte ${start} instead of ${offset}`
      else if (end <= start || end > data.length) problem = `${clip} ends at byte ${end}, outside the ${data.length}-byte file`
      else if (!isClip(data.subarray(start, end))) problem = `${clip} is not a complete 48 kbit/s mono MP3 at 22,050 Hz`
      if (problem) break
      offset = end
    }
    if (!problem && offset !== data.length) problem = `${data.length - offset} bytes after the last clip`
    if (problem) problems.push(`${group}.mp3: ${problem}`)
  }
  const files = new Set(['index.json', ...[...slices.keys()].map(group => `${group}.mp3`)])
  for (const name of await readdir(dir)) {
    if (!name.startsWith('.') && !files.has(name)) problems.push(`${name} is not part of the pack`)
  }
  if (bytes > LIMIT) problems.push(`${bytes.toLocaleString('en')} bytes exceed the limit of ${LIMIT.toLocaleString('en')}`)
  if (!problems.length) {
    const count = Object.keys(index).length
    console.log(`${id}: ${count} phrases in ${slices.size} files, ${bytes.toLocaleString('en')} bytes`)
  }
  return problems
}

const output = {}
for (const id of requested.length ? requested.filter(id => courses.includes(id)) : courses) {
  try {
    if (!/^[a-z]{2}-[a-z]{2}$/.test(id)) throw new Error('course directories are named <from>-<to>, e.g. de-it')
    const { module: { course } } = await runnerImport(`./src/course/${id}/index.ts`)
    if (course?.id !== id || `${course.from}-${course.to}` !== id) {
      throw new Error(`src/course/${id}/index.ts must export a course with id, from and to matching '${id}'`)
    }
    const groups = collect(course)
    if (!check) {
      output[id] = { to: course.to, groups }
      continue
    }
    const problems = await verify(id, groups)
    const generate = `audio/generate.py --course ${id} (see audio/README.md)`
    if (!problems && allowMissing) console.warn(`${id}: no speech pack yet, skipped. Generate it with ${generate}.`)
    else if (!problems) failures.push(`${id}: no speech pack in public/voice/${id}/. Generate it with ${generate}.`)
    else if (problems.length) failures.push(`${id}: the speech pack is out of date or damaged. Regenerate it with ${generate}.`, ...problems.map(problem => `  ${problem}`))
  } catch (error) {
    failures.push(`${id}: ${error.message}`)
  }
}

// Files outside the course directories would ship with every build.
if (check && !requested.length && existsSync('public/voice')) {
  for (const entry of await readdir('public/voice', { withFileTypes: true })) {
    if (!entry.name.startsWith('.') && !(entry.isDirectory() && courses.includes(entry.name))) {
      failures.push(`public/voice/${entry.name} does not belong to a course in src/course/`)
    }
  }
}

if (failures.length) {
  console.error(failures.join('\n'))
  process.exitCode = 1
} else if (!check) {
  process.stdout.write(JSON.stringify(output))
}
