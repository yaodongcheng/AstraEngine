import test from 'node:test'
import assert from 'node:assert/strict'
import { reviewPath, reviewEntry } from '../tools/policy.js'

test('diagnostics are reported without deleting user files', () => {
  for (const file of ['probe.py','check.png','src/scratch-42.js','assets/world.blend','recheck-9','debug.log'])
    assert.throws(() => reviewPath(file),/Review/)
  for (const file of ['src/fx.js','examples/embers.html','tests/fixtures/check.png','docs/overview.png'])
    assert.doesNotThrow(() => reviewPath(file))
})
test('embedded runtime rejects direct imports, reexports and path coupling', () => {
  for (const source of ["import '../game.js'", "export {foo} from 'game'", "const a = import('game')", "const file = 'D:/game'"])
    assert.throws(() => reviewEntry(source))
  assert.doesNotThrow(() => reviewEntry("export const sum = (x,y) => x+y"))
})
