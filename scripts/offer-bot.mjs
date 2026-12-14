// Preview by default. Only an existing Orca bot chat can offer a creation card.
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { existsSync } from 'node:fs'

const profiles = new Map([
  ['engineering-lead', {
    name: 'Engineering Lead',
    watches: 'Only the task or GitHub pull requests the owner explicitly selects.',
    does: 'Plan dependencies and check blockers on demand. Never merge, post or schedule.',
    reports: 'Report changed heads, failing checks, decisions and the next action in this chat.',
  }],
  ['samwise', {
    name: 'Samwise',
    watches: 'Only the repository and change range explicitly selected by the owner.',
    does: 'Find repeated defects and propose a regression check. No edits, posting or scheduling.',
    reports: 'Report independent evidence links and one prevention proposal in this chat.',
  }],
])
const [skill, mode, ...extra] = process.argv.slice(2)
const profile = profiles.get(skill)
if (!profile || (mode && mode !== '--offer') || extra.length) {
  console.error('Usage: node scripts/offer-bot.mjs <engineering-lead|samwise> [--offer]')
  process.exit(2)
}
const purpose = `On request, read ~/.pstack-orca/skills/${skill}/SKILL.md and follow it in report-only mode. Stop if unavailable.`
if (!mode) console.log(JSON.stringify({ purpose, ...profile }, null, 2))
else {
  if (!existsSync(join(homedir(), '.pstack-orca', 'skills', skill, 'SKILL.md'))) {
    console.error('Install the skill locally before offering this bot.')
    process.exit(1)
  }
  const orca = process.env.ORCA_CLI_COMMAND ||
    (process.env.ORCA_DEV_REPO_ROOT ? 'orca-dev' : process.platform === 'linux' ? 'orca-ide' : 'orca')
  execFileSync(orca, ['bot', 'create', '--offer', '--purpose', purpose,
    ...Object.entries(profile).flatMap(([key, value]) => ['--' + key, value]), '--json'],
    { stdio: 'inherit' })
}
