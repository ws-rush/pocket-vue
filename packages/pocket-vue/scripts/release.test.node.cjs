const assert = require('node:assert/strict')
const { test } = require('node:test')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

function snapshot(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).map((entry) => {
    const file = path.join(directory, entry.name)
    return [entry.name, entry.isDirectory() ? snapshot(file) : entry.isSymbolicLink() ? fs.readlinkSync(file) : fs.readFileSync(file).toString('base64')]
  })
}

function fixture(t, version = '1.2.1') {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'pocket-vue-release-'))
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }))
  const root = path.join(directory, 'repo')
  const pkg = path.join(root, 'packages/pocket-vue')
  const home = path.join(directory, 'home')
  const bin = path.join(directory, 'bin')
  const log = path.join(directory, 'commands.jsonl')
  fs.mkdirSync(path.join(pkg, 'scripts'), { recursive: true })
  fs.mkdirSync(home)
  fs.mkdirSync(bin)
  fs.mkdirSync(path.join(root, 'node_modules'))
  fs.symlinkSync(path.dirname(require.resolve('semver/package.json')), path.join(root, 'node_modules/semver'), 'dir')
  fs.writeFileSync(log, '')
  for (const script of ['release.cjs', 'prepare-package.mjs']) {
    fs.copyFileSync(path.join(__dirname, script), path.join(pkg, 'scripts', script))
  }
  fs.writeFileSync(path.join(pkg, 'package.json'), JSON.stringify({ name: 'pocket-vue', version }) + '\n')
  fs.writeFileSync(path.join(root, 'CHANGELOG.md'), '# Actual root changelog\n\nRelease notes.\n')
  const shim = `#!${process.execPath}
const fs = require('node:fs')
const path = require('node:path')
const command = path.basename(process.argv[1])
const args = process.argv.slice(2)
fs.appendFileSync(process.env.RELEASE_TEST_LOG, JSON.stringify({ command, args }) + '\\n')
if (command === 'git' && args[0] === 'status') {
  process.stdout.write(process.env.RELEASE_TEST_DIRTY || '')
} else if (command === 'pnpm' && args.join(' ') === 'pocket-vue build') {
  process.exitCode = Number(process.env.RELEASE_TEST_BUILD_EXIT || 0)
} else if (command === 'pnpm' && !['conventional-changelog', 'prettier'].includes(args[1])) {
  process.exitCode = 91
} else if (command === 'git' && !['add', 'commit', 'tag', 'push'].includes(args[0])) {
  process.exitCode = 92
}
`
  for (const name of ['git', 'pnpm', 'npm', 'curl', 'ssh']) {
    fs.writeFileSync(path.join(bin, name), ['git', 'pnpm'].includes(name) ? shim : `#!${process.execPath}\nprocess.exit(99)\n`, { mode: 0o755 })
  }
  const env = {
    PATH: bin,
    HOME: home,
    USERPROFILE: home,
    XDG_CONFIG_HOME: home,
    XDG_CACHE_HOME: home,
    NPM_CONFIG_USERCONFIG: path.join(home, '.npmrc'),
    NPM_CONFIG_GLOBALCONFIG: path.join(home, 'global.npmrc'),
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: path.join(home, '.gitconfig'),
    GIT_TERMINAL_PROMPT: '0',
    CI: '1',
    RELEASE_TEST_LOG: log
  }
  return {
    root,
    pkg,
    directory,
    commands: () => fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((line) => JSON.parse(line)),
    run: (args, extraEnv = {}, script = 'release.cjs') => spawnSync(process.execPath, [path.join(pkg, 'scripts', script), ...args], {
      cwd: root,
      env: { ...env, ...extraEnv },
      encoding: 'utf8',
      timeout: 10000
    })
  }
}

function assertSuccess(result) {
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)
}

test('CLI dry-run prints the complete plan without any writes or subprocesses', (t) => {
  const repo = fixture(t)
  const before = snapshot(repo.directory)
  const result = repo.run(['--version', '1.3.0', '--dry-run'])
  assertSuccess(result)
  const plan = JSON.parse(result.stdout)
  assert.equal(plan.version, '1.3.0')
  assert.equal(plan.steps.find((step) => step.kind === 'version').file, 'packages/pocket-vue/package.json')
  assert.ok(plan.steps.some((step) => step.command === 'git' && step.args.includes('refs/tags/v1.3.0')))
  assert.ok(plan.steps.some((step) => step.command === 'pnpm' && step.args.includes('build')))
  assert.deepEqual(repo.commands(), [])
  assert.deepEqual(snapshot(repo.directory), before)
})

test('invalid, equal, and older versions fail without writes or commands', async (t) => {
  for (const version of ['invalid', 'v1.2.2', '1.2', '01.2.2', '1.2.2-01', '1.2.2-', '1.2.2+', '1.2.2\n', '1.2.1', '1.2.1+metadata', '1.2.1-rc.1', '1.2.0', '0.9.9']) {
    await t.test(JSON.stringify(version), (t) => {
      const repo = fixture(t)
      const before = snapshot(repo.directory)
      const result = repo.run(['--version', version, '--dry-run'])
      assert.notEqual(result.status, 0)
      assert.match(result.stderr, /Invalid version|must be newer/)
      assert.deepEqual(repo.commands(), [])
      assert.deepEqual(snapshot(repo.directory), before)
    })
  }
})

test('SemVer prerelease ordering and build metadata are respected', async (t) => {
  for (const [current, target, accepted] of [
    ['1.2.1', '1.2.2-alpha.1', true],
    ['1.2.1', '2.0.0+build.2', true],
    ['1.2.2-rc.2', '1.2.2-rc.10', true],
    ['1.2.2-rc.10', '1.2.2-rc.2', false],
    ['1.2.2-1', '1.2.2-alpha', true],
    ['1.2.2-alpha', '1.2.2-1', false],
    ['1.2.2-alpha', '1.2.2-alpha.1', true],
    ['1.2.2-alpha.1', '1.2.2-alpha', false],
    ['1.2.2-alpha', '1.2.2-beta', true],
    ['1.2.2-rc.1', '1.2.2', true],
    ['1.2.2+old', '1.2.2+new', false]
  ]) {
    await t.test(`${current} to ${target}`, (t) => {
      const repo = fixture(t, current)
      const result = repo.run(['--version', target, '--dry-run'])
      assert.equal(result.status === 0, accepted, result.stderr)
      assert.deepEqual(repo.commands(), [])
    })
  }
})

test('missing arguments and unknown flags fail without commands or writes', async (t) => {
  for (const args of [[], ['--dry-run'], ['--version'], ['--version', ''], ['--unknown']]) {
    await t.test(JSON.stringify(args), (t) => {
      const repo = fixture(t)
      const before = snapshot(repo.directory)
      const result = repo.run(args)
      assert.notEqual(result.status, 0)
      assert.deepEqual(repo.commands(), [])
      assert.deepEqual(snapshot(repo.directory), before)
    })
  }
})

test('dirty tracked, staged, and untracked changes block real preparation before mutation', async (t) => {
  for (const dirty of [' M source.ts\n', 'M  source.ts\n', '?? notes.txt\n']) {
    await t.test(dirty.trim(), (t) => {
      const repo = fixture(t)
      const before = snapshot(repo.root)
      const result = repo.run(['--version', '1.3.0'], { RELEASE_TEST_DIRTY: dirty })
      assert.notEqual(result.status, 0)
      assert.match(result.stderr, /Working tree must be clean/)
      assert.deepEqual(repo.commands(), [{ command: 'git', args: ['status', '--porcelain', '--untracked-files=all'] }])
      assert.deepEqual(snapshot(repo.root), before)
    })
  }
})

test('execution follows the dry-run plan, commits and pushes, and never publishes locally', (t) => {
  const repo = fixture(t)
  const dryRun = repo.run(['--version', '1.3.0', '--dry-run'])
  assertSuccess(dryRun)
  const result = repo.run(['--version', '1.3.0'])
  assertSuccess(result)
  const plan = JSON.parse(dryRun.stdout)
  assert.deepEqual(JSON.parse(result.stdout), plan)
  assert.deepEqual(repo.commands(), plan.steps.filter((step) => step.command).map(({ command, args }) => ({ command, args })))
  assert.equal(JSON.parse(fs.readFileSync(path.join(repo.pkg, 'package.json'), 'utf8')).version, '1.3.0')
  assert.ok(repo.commands().some(({ command, args }) => command === 'git' && args[0] === 'commit'))
  assert.ok(repo.commands().some(({ command, args }) => command === 'git' && args[0] === 'tag'))
  assert.ok(repo.commands().some(({ command, args }) => command === 'git' && args[0] === 'push'))
  assert.ok(!repo.commands().some(({ args }) => args.includes('publish')))
})

test('build failure propagates its exit code and stops changelog, commit, tag, and push', (t) => {
  const repo = fixture(t)
  const changelog = fs.readFileSync(path.join(repo.root, 'CHANGELOG.md'))
  const result = repo.run(['--version', '1.3.0'], { RELEASE_TEST_BUILD_EXIT: '23' })
  assert.equal(result.status, 23, result.stderr)
  assert.match(result.stderr, /pnpm pocket-vue build failed/)
  assert.deepEqual(repo.commands(), [
    { command: 'git', args: ['status', '--porcelain', '--untracked-files=all'] },
    { command: 'pnpm', args: ['pocket-vue', 'build'] }
  ])
  assert.deepEqual(fs.readFileSync(path.join(repo.root, 'CHANGELOG.md')), changelog)
})

test('prepack copies the actual root changelog without changing its source', (t) => {
  const repo = fixture(t)
  const source = fs.readFileSync(path.join(repo.root, 'CHANGELOG.md'))
  assertSuccess(repo.run([], {}, 'prepare-package.mjs'))
  assert.deepEqual(fs.readFileSync(path.join(repo.pkg, 'CHANGELOG.md')), source)
  assert.deepEqual(fs.readFileSync(path.join(repo.root, 'CHANGELOG.md')), source)
  assertSuccess(repo.run([], {}, 'prepare-package.mjs'))
  assert.deepEqual(fs.readFileSync(path.join(repo.pkg, 'CHANGELOG.md')), source)
  assert.deepEqual(repo.commands(), [])
})

test('prepack fails instead of shipping without the root changelog', (t) => {
  const repo = fixture(t)
  fs.unlinkSync(path.join(repo.root, 'CHANGELOG.md'))
  const result = repo.run([], {}, 'prepare-package.mjs')
  assert.notEqual(result.status, 0)
  assert.equal(fs.existsSync(path.join(repo.pkg, 'CHANGELOG.md')), false)
})
