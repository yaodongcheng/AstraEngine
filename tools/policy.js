import { basename } from 'node:path'

// Detect review candidates, never delete them. Approved fixtures belong under tests/fixtures.
export function reviewPath(file) {
  const name = basename(file)
  if (/^tests\/fixtures\//.test(file)) return
  if (/\.(log|exr|blend\d*|dds|npy|tmp|bak|pyc|tgz)$/i.test(name) ||
      /^(probe|scratch|temp|recheck|screenshot|debug-dump)(?:[_.-]|$)/i.test(name) ||
      (!file.includes('/') && /\.(png|webp|jpe?g|bin|html|py)$/i.test(name)))
    throw Error('Review possible diagnostic or game output: '+file)
}

// The three standalone modules also run as embedded data URLs, without a resolver.
export function reviewEntry(source) {
  if (/\bimport\s*[(.'"{*\w]|\bexport\b[^;\n]*\bfrom\s*['"]/.test(source))
    throw Error('Entry must be self-contained')
  if (/[A-Za-z]:[\\/]|\.\.[\\/]/.test(source)) throw Error('No file system paths in runtime')
}
