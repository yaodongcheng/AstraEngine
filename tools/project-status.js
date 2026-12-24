import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

const skip = new Set(['_archive', 'backups', 'vendor', 'node_modules', 'dist', 'candidate',
  'release', 'assets', 'input', 'coverage', 'build'])
const json = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''))
const dependency = pkg => pkg?.dependencies?.['@astra/engine'] ?? pkg?.devDependencies?.['@astra/engine']

function inspect(dir, spec, engine, target) {
  const { packages } = json(join(dir, 'package-lock.json'))
  const lock = packages?.['node_modules/@astra/engine']
  if (!lock?.version || dependency(packages['']) !== spec || lock.resolved !== spec)
    throw Error('package.json 与独立 npm 锁文件不一致')
  const file = 'astra-engine-' + lock.version + '.tgz'
  if (!/^[\w.+-]+$/.test(lock.version) || spec !== 'file:vendor/' + file)
    throw Error('需锁定本地 vendor/astra-engine-<version>.tgz')
  const digest = createHash('sha512').update(readFileSync(join(dir, 'vendor', file))).digest('base64')
  if (lock.integrity !== 'sha512-' + digest) throw Error('vendor 包与锁文件的 SHA-512 不符')

  const installed = join(dir, 'node_modules', '@astra', 'engine')
  const pkg = json(join(installed, 'package.json'))
  if (pkg.name !== target.name || pkg.version !== lock.version)
    throw Error('本地安装与锁文件不一致')
  const changes = []
  if (pkg.version === target.version) {
    if (!isDeepStrictEqual(pkg.exports, target.exports)) changes.push('exports')
    for (const file of Object.values(target.exports)) {
      if (!readFileSync(join(installed, file)).equals(readFileSync(join(engine, file))))
        changes.push(file)
    }
  }
  return { version: lock.version, digest, changes }
}

// Inspect each package independently. Never load or run project code.
export function projectStatus(root, engine) {
  const target = json(join(engine, 'package.json'))
  const rows = [], pending = [], errors = []
  const hashes = new Map()
  function visit(dir) {
    const path = relative(root, dir) || '.'
    let entries
    try {
      entries = readdirSync(dir, { withFileTypes: true })
      if (entries.some(e => e.name === 'package.json' && e.isFile())) {
        const spec = dependency(json(join(dir, 'package.json')))
        if (spec !== undefined) {
          const { version, digest, changes } = inspect(dir, spec, engine, target)
          if (hashes.has(version) && hashes.get(version).digest !== digest)
            errors.push(path + ' 同版包内容冲突 ' + version + ' ' + hashes.get(version).path)
          else hashes.set(version, { digest, path })
          rows.push({ path, version, changes })
        }
      }
    } catch (e) {
      errors.push(path + ' ' + e.message)
    }
    if (!entries) return
    if (entries.some(e => e.name === 'docs' && e.isDirectory())) {
      const progress = join(dir, 'docs', 'PROGRESS.md')
      try {
        if (existsSync(progress)) {
          for (const line of readFileSync(progress, 'utf8').split(/\r?\n/)) {
            const match = /^- \[ \] \[Astra\] (.+)$/.exec(line)
            if (match) pending.push(path + ' ' + match[1])
          }
        }
      } catch (e) {
        errors.push(path + ' ' + e.message)
      }
    }
    for (const entry of entries) {
      if (entry.isDirectory() && !entry.name.startsWith('.') && !skip.has(entry.name.toLowerCase()))
        visit(join(dir, entry.name))
    }
  }
  visit(root)
  const aligned = rows.length > 0 && !errors.length &&
    rows.every(row => row.version === target.version && !row.changes.length)
  return { version: target.version, rows, pending, errors, aligned }
}
