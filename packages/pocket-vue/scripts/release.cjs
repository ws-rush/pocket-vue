const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const { parseArgs } = require('node:util')
const { createInterface } = require('node:readline/promises')
const semver = require('semver')

const rootDir = path.resolve(__dirname, '../../..')
const pkgFile = 'packages/pocket-vue/package.json'
const pkgPath = path.join(rootDir, pkgFile)

function validateVersion(version) {
  if (typeof version !== 'string' || !/^\d/.test(version) || version !== version.trim() || !semver.valid(version)) {
    throw new Error(`Invalid version: ${version}`)
  }
}

function run(command, args, capture = false) {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    encoding: 'utf8'
  })
  if (result.error) throw result.error
  if (result.status !== 0) {
    const error = new Error(`${command} ${args.join(' ')} failed${result.stderr ? `\n${result.stderr}` : ''}`)
    error.exitCode = result.status || 1
    throw error
  }
  return result.stdout
}

function releasePlan(version, interactive) {
  const command = (bin, ...args) => ({ kind: 'command', command: bin, args })
  return [
    { kind: 'clean', command: 'git', args: ['status', '--porcelain', '--untracked-files=all'] },
    ...(interactive ? [{ kind: 'confirm', message: `Release v${version}, commit, tag, and push?` }] : []),
    { kind: 'version', file: pkgFile, version },
    command('pnpm', 'pocket-vue', 'build'),
    command('pnpm', 'exec', 'conventional-changelog', '-p', 'angular', '-i', 'CHANGELOG.md', '-s', '-k', pkgFile),
    command('pnpm', 'exec', 'prettier', '--write', 'CHANGELOG.md'),
    ...(interactive ? [{ kind: 'confirm', message: 'Changelog generated. Does it look good?' }] : []),
    command('git', 'add', '--', 'CHANGELOG.md', pkgFile),
    command('git', 'commit', '-m', `release: v${version}`),
    command('git', 'tag', `v${version}`),
    command('git', 'push'),
    command('git', 'push', 'origin', `refs/tags/v${version}`)
  ]
}

async function selectTargetVersion(currentVersion, input) {
  const choices = ['patch', 'minor', 'major'].map((increment) => semver.inc(currentVersion, increment))
  const selection = await input.question(`Select release type: 1) patch (${choices[0]}) 2) minor (${choices[1]}) 3) major (${choices[2]}) 4) custom\n> `)
  const version = selection === '4'
    ? (await input.question('Input custom version: ')).trim()
    : choices[Number(selection) - 1]
  if (!version) throw new Error('Select a release type from 1 to 4')
  return version
}

async function executePlan(steps, pkg, input) {
  for (const step of steps) {
    if (step.kind === 'clean') {
      if (run(step.command, step.args, true).trim()) {
        throw new Error('Working tree must be clean before releasing, including untracked files')
      }
    } else if (step.kind === 'version') {
      pkg.version = step.version
      fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n')
    } else if (step.kind === 'confirm') {
      if (!/^y(es)?$/i.test(await input.question(`${step.message} [y/N] `))) return
    } else {
      run(step.command, step.args)
    }
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      version: { type: 'string' },
      'dry-run': { type: 'boolean', default: false },
      help: { type: 'boolean', default: false }
    }
  })
  if (values.help) {
    console.log('Usage: node scripts/release.cjs [--version <new-semver>] [--dry-run]')
    return
  }
  if (values['dry-run'] && !values.version) {
    throw new Error('--dry-run requires --version <new-semver>')
  }

  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
  validateVersion(pkg.version)
  const interactive = values.version === undefined
  if (interactive && !process.stdin.isTTY) {
    throw new Error('Use --version <new-semver> for a noninteractive release')
  }
  const input = interactive ? createInterface({ input: process.stdin, output: process.stdout }) : null
  try {
    const version = interactive ? await selectTargetVersion(pkg.version, input) : values.version
    validateVersion(version)
    if (!semver.gt(version, pkg.version)) {
      throw new Error(`Version ${version} must be newer than ${pkg.version}`)
    }
    const steps = releasePlan(version, interactive)
    console.log(JSON.stringify({ currentVersion: pkg.version, version, steps }, null, 2))
    if (values['dry-run']) return

    await executePlan(steps, pkg, input)
  } finally {
    input?.close()
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = error.exitCode || 1
})
