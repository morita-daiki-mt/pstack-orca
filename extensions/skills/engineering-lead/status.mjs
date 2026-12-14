// Read a bounded set of PRs. Do not scrape titles, review bodies or CI logs.
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const fields = 'state,isDraft,headRefOid,mergeStateStatus,reviewDecision,statusCheckRollup'
const prURL = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/[1-9]\d*\/?$/
const pass = new Set(['SUCCESS', 'NEUTRAL', 'SKIPPED'])
const pending = new Set(['PENDING', 'EXPECTED', 'QUEUED', 'IN_PROGRESS', 'WAITING', 'REQUESTED'])

export function summarizePR(pr) {
  const { state, headRefOid: head, reviewDecision: review, mergeStateStatus: merge } = pr
  if (state === 'CLOSED' || state === 'MERGED') return { head, state }
  if (state !== 'OPEN' || !head) throw new Error('Incomplete PR metadata')
  const rollup = pr.statusCheckRollup ?? []
  const failed = []
  let running = 0
  for (const check of rollup) {
    const status = check.state || (check.status === 'COMPLETED' ? check.conclusion : check.status)
    if (pending.has(status)) running++
    else if (!pass.has(status)) failed.push(check.name || check.context || 'unknown check')
  }
  return {
    head, state, draft: pr.isDraft, review: review || 'UNKNOWN', merge: merge || 'UNKNOWN',
    checks: !rollup.length ? 'UNKNOWN' : failed.length ? 'NOT_PASSING' : running ? 'PENDING' : 'PASSED',
    running, failed,
  }
}

export function collect(urls, run = execFileSync) {
  if (!urls.length || urls.some(url => !prURL.test(url) || /\/\.{1,2}\//.test(url))) {
    throw new Error('Expected GitHub PR URLs, e.g. https://github.com/owner/repo/pull/42')
  }
  return [...new Set(urls)].map(url => {
    try {
      const json = run('gh', ['pr', 'view', url, '--json', fields], {
        encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, GH_PROMPT_DISABLED: '1' },
      })
      return { url, ...summarizePR(JSON.parse(json)) }
    } catch {
      return { url, state: 'UNKNOWN', error: 'Check gh access and PR metadata' }
    }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const rows = collect(process.argv.slice(2))
    console.log(JSON.stringify(rows, null, 2))
    if (rows.some(row => row.error)) process.exitCode = 1
  } catch (error) {
    console.error(error.message)
    process.exitCode = 2
  }
}
