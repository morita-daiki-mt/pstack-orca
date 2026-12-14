import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { collect, summarizePR } from '../tree/skills/engineering-lead/status.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const skills = join(root, 'tree', 'skills')
const notes = join(skills, 'project-memory', 'notes.mjs')
const offer = join(root, 'scripts', 'offer-bot.mjs')
const pr = { headRefOid: 'abc', state: 'OPEN', mergeStateStatus: 'BLOCKED', reviewDecision: 'CHANGES_REQUESTED' }
const url = 'https://github.com/example/code/pull/2'

test('bundled commands match their extension sources and stay opt-in', () => {
  const src = join(root, 'extensions', 'skills')
  for (const name of ['engineering-lead', 'samwise', 'challenge-review', 'project-memory']) {
    for (const file of readdirSync(join(src, name))) {
      assert.deepEqual(readFileSync(join(skills, name, file)), readFileSync(join(src, name, file)))
    }
    assert.match(readFileSync(join(skills, name, 'SKILL.md'), 'utf8'), /^disable-model-invocation: true$/m)
  }
})

test('mixed GitHub rollups preserve running and failed checks and do not imply approval', () => {
  const passed = { status: 'COMPLETED', conclusion: 'SUCCESS' }
  const state = (...statusCheckRollup) => summarizePR({ ...pr, statusCheckRollup })
  assert.equal(state().checks, 'UNKNOWN')
  assert.equal(state(passed, { state: 'SUCCESS' }).checks, 'PASSED')
  assert.equal(state(passed).review, 'CHANGES_REQUESTED')
  assert.equal(state(passed, { state: 'PENDING' }).checks, 'PENDING')
  const failing = state(passed, { state: 'ERROR', context: 'lint' }, { status: 'IN_PROGRESS' })
  assert.equal(failing.running, 1)
  assert.equal(failing.checks, 'NOT_PASSING')
  assert.deepEqual(failing.failed, ['lint'])
  for (const status of ['CLOSED', 'MERGED']) {
    assert.equal(summarizePR({ ...pr, state: status }).state, status)
  }
})

test('PR lookup accepts only explicit URLs and preserves partial results', () => {
  const calls = []
  function run(cmd, args) {
    calls.push([cmd, ...args])
    if (args[2] !== url) throw new Error('private failure')
    return JSON.stringify(pr)
  }
  for (const invalid of ['--repo', 'https://other.example/a/b/pull/2', url + '?token=x', 'https://github.com/../a/pull/1']) {
    assert.throws(() => collect([url, invalid], run))
  }
  assert.equal(calls.length, 0)
  const rows = collect([url, url, url + '3'], run)
  assert.equal(calls.length, 2)
  assert.deepEqual(calls[0].slice(0, 5), ['gh', 'pr', 'view', url, '--json'])
  assert.equal(rows[0].head, 'abc')
  assert.equal(rows[1].state, 'UNKNOWN')
  assert.doesNotMatch(JSON.stringify(rows), /private failure/)
})

test('local memory rejects malformed input, deduplicates and isolates workspaces', t => {
  const home = mkdtempSync(join(tmpdir(), 'pstack-notes-'))
  t.after(() => rmSync(home, { recursive: true, force: true }))
  const other = join(home, 'other')
  mkdirSync(other)
  const env = { ...process.env, HOME: home, USERPROFILE: home }
  const opts = { cwd: home, env, encoding: 'utf8' }
  const run = (op, input, cwd = home) =>
    JSON.parse(execFileSync(process.execPath, [notes, op], { ...opts, cwd, input }))
  assert.deepEqual(run('list'), [])
  for (const input of ['not JSON', '{}', '{"decision":"x","reason":"y","source":"z","extra":"bad"}']) {
    assert.notEqual(spawnSync(process.execPath, [notes, 'save'], { ...opts, input }).status, 0)
  }
  assert.equal(existsSync(join(home, '.local')), false)
  const note = { decision: 'Use a queue', reason: 'Absorb peaks', source: 'TASK-1' }
  const input = JSON.stringify(note)
  const first = run('save', input)
  assert.equal(first.created, true)
  if (process.platform !== 'win32') assert.equal(statSync(first.path).mode & 0o077, 0)
  assert.equal(run('save', input).created, false)
  const entries = run('list')
  assert.equal(entries.length, 1)
  assert.equal(entries[0].reason, note.reason)
  assert.deepEqual(run('list', undefined, other), [])
})

test('bot previews require no Orca runtime and unknown actions cannot submit an offer', () => {
  const env = { ...process.env, ORCA_CLI_COMMAND: '/does/not/exist' }
  for (const name of ['engineering-lead', 'samwise']) {
    const profile = JSON.parse(execFileSync(process.execPath, [offer, name], { env }))
    assert.ok(profile.purpose.includes('/' + name + '/SKILL.md'))
    assert.match(profile.purpose, /report-only/)
  }
  assert.equal(spawnSync(process.execPath, [offer, 'samwise', '--create'], { env }).status, 2)
})
