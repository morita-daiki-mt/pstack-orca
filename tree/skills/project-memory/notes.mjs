// One private directory per canonical workspace. No transcript or network access.
import { createHash } from 'node:crypto'
import { lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const hash = text => createHash('sha256').update(text).digest('hex')
const root = join(homedir(), '.local', 'share', 'pstack-orca', 'decisions')
const dir = join(root, hash(realpathSync(process.cwd())))
const fields = ['decision', 'reason', 'source']

function save() {
  const input = JSON.parse(readFileSync(0, 'utf8'))
  if (!input || Object.keys(input).length !== fields.length || fields.some(key =>
    typeof input[key] !== 'string' || !input[key].trim() || input[key].length > 500)) {
    throw new Error('Expected decision, reason and source (1–500 characters each)')
  }
  const note = Object.fromEntries(fields.map(key => [key, input[key].trim()]))
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const path = join(dir, hash(JSON.stringify(note)) + '.json')
  const data = { saved: new Date().toISOString(), ...note }
  try {
    writeFileSync(path, JSON.stringify(data) + '\n', { flag: 'wx', mode: 0o600 })
    console.log(JSON.stringify({ path, created: true }))
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    console.log(JSON.stringify({ path, created: false }))
  }
}

try {
  const [command, ...extra] = process.argv.slice(2)
  if (extra.length || !['list', 'save'].includes(command)) throw new Error('Use list or save')
  const existing = lstatSync(dir, { throwIfNoEntry: false })
  if (existing && !existing.isDirectory()) throw new Error('Invalid notebook directory')
  if (command === 'save') save()
  else {
    const notes = (existing ? readdirSync(dir, { withFileTypes: true }) : [])
      .filter(file => file.isFile() && /^[a-f0-9]{64}\.json$/.test(file.name))
      .map(file => JSON.parse(readFileSync(join(dir, file.name), 'utf8')))
      .sort((a, b) => a.saved.localeCompare(b.saved))
    console.log(JSON.stringify(notes, null, 2))
  }
} catch (error) {
  console.error(error instanceof SyntaxError ? 'Invalid JSON' : error.message)
  process.exitCode = 1
}
