// Use the actual data modules so generated turns and complete stories are included.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runnerImport } from 'vite'

const { module: { course } } = await runnerImport('./src/course/index.ts')
const { module: { scenarios } } = await runnerImport('./src/conversation/scenarios.ts')

const groups = {
  // Path.tsx sayings and Shell.tsx words of the day.
  pino: [
    'Ciao!', 'Un caffè?', 'Salve!', 'Andiamo!', 'Bravo!', 'Ecco!', 'Dai!', 'Forza!',
    'il gelato', 'la casa', 'il libro', 'il cuore', 'la coppa', 'il negozio',
    'il fuoco', 'la bandiera', 'la medaglia',
  ],
}
for (const unit of course.units) {
  const lines = unit.words.map(word => word.it)
  for (const exercise of unit.lessons.flatMap(lesson => lesson.exercises)) {
    lines.push(exercise.it)
    for (const pair of exercise.pairs ?? []) lines.push(pair.it)
    if (exercise.kind === 'dialogue') lines.push(exercise.answer)
  }
  groups[unit.id] = lines
}
for (const scenario of scenarios) {
  const lines = []
  for (const turn of Object.values(scenario.turns)) {
    lines.push(turn.it)
    for (const option of turn.options) {
      lines.push(option.it)
      if (typeof option.next === 'object') lines.push(option.next.it)
    }
  }
  groups[`talk-${scenario.id}`] = lines
}

const seen = new Set()
for (const [id, lines] of Object.entries(groups)) {
  const unique = lines.map(line => line.normalize('NFC').trim()).filter(line => !seen.has(line))
  groups[id] = [...new Set(unique)]
  for (const line of groups[id]) seen.add(line)
}

if (process.argv.includes('--check')) {
  const index = JSON.parse(await readFile('public/voice/index.json', 'utf8'))
  assert.deepEqual(new Set(Object.keys(index)), seen, 'The speech pack is out of date')
  let bytes = 0
  for (const [id, lines] of Object.entries(groups)) {
    const data = await readFile(`public/voice/${id}.mp3`)
    let offset = 0
    for (const text of lines) {
      const [file, start, end] = index[text]
      assert(file === id && start === offset && end > start && end <= data.length, text)
      assert.equal(data.readUInt16BE(start) & 0xffe0, 0xffe0, `Missing MP3 header: ${text}`)
      offset = end
    }
    assert.equal(offset, data.length, id)
    bytes += data.length
  }
  console.log(`${seen.size} phrases, ${Object.keys(groups).length} files, ${bytes} audio bytes`)
} else {
  process.stdout.write(JSON.stringify(groups))
}
