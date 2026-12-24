import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { projectStatus } from '../tools/project-status.js'

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'astra-status-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  function write(path, data) {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, typeof data === 'string' ? data : JSON.stringify(data))
  }
  const engine = join(dir, 'engine'), root = join(dir, 'projects')
  const pkg = { name: '@astra/engine', version: '1.2.0', exports: { './a': './src/a.js' } }
  write(join(engine, 'package.json'), pkg)
  write(join(engine, 'src/a.js'), 'original')
  function pin(path, version = pkg.version, bytes = 'package') {
    const base = join(root, path)
    const file = 'vendor/astra-engine-' + version + '.tgz'
    const resolved = 'file:' + file
    const manifest = { dependencies: { [pkg.name]: resolved } }
    const integrity = 'sha512-' + createHash('sha512').update(bytes).digest('base64')
    write(join(base, file), bytes)
    write(join(base, 'package.json'), manifest)
    write(join(base, 'package-lock.json'), { packages: {
      '': manifest, 'node_modules/@astra/engine': { version, resolved, integrity }
    } })
    const installed = join(base, 'node_modules/@astra/engine')
    write(join(installed, 'package.json'), { ...pkg, version })
    write(join(installed, 'src/a.js'), 'original')
    return base
  }
  return { pin, write, scan: () => projectStatus(root, engine), engine }
}

test('status finds nested locks and open requests, ignores snapshots and vendor history', t => {
  const { pin, write, scan } = fixture(t)
  const game = pin('game')
  pin('game/labs/demo')
  for (const path of ['Backups/x', '_archive/x', 'game/vendor/locks/x']) pin(path, '0.1.0')
  write(join(game, 'docs/PROGRESS.md'), '- [ ] [Astra] open\n- [x] [Astra] done')
  const result = scan()
  assert.equal(result.aligned, true)
  assert.equal(result.rows.length, 2)
  assert.deepEqual(result.pending, ['game open'])
})

test('version differences and same-version source drift are visible without corrupting pins', t => {
  const { pin, write, scan, engine } = fixture(t)
  pin('a', '1.0.0')
  assert.equal(scan().aligned, false)
  assert.deepEqual(scan().errors, [])
  pin('b')
  write(join(engine, 'src/a.js'), 'edited')
  assert.deepEqual(scan().rows.find(row => row.path === 'b').changes, ['./src/a.js'])
})

test('status reports conflicting archives, corrupt files, stale installs and bad locks independently', t => {
  const { pin, write, scan } = fixture(t)
  pin('a')
  pin('b', '1.2.0', 'other')
  write(join(pin('c'), 'vendor/astra-engine-1.2.0.tgz'), 'broken')
  write(join(pin('d'), 'node_modules/@astra/engine/package.json'), { version: '0.1.0' })
  write(join(pin('e'), 'package-lock.json'), {})
  const result = scan()
  assert.equal(result.aligned, false)
  assert.equal(result.errors.length, 4)
  assert.match(result.errors.join('\n'), /SHA-512/)
})
