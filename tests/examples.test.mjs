import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { test } from 'node:test'

test('import keeps row numbers and continues after an invalid field', () => {
  const output = execFileSync(process.execPath, ['examples/import.mjs'], { encoding: 'utf8' })
  const rows = output.trim().split(/\r?\n/).map(line => JSON.parse(line))
  assert.deepEqual(rows.map(row => row.row), [1, 2, 3, 4, 5, 6])
  assert.deepEqual(rows.map(row => row.value), [
    '9007199254740993.01', '9007199254740993.02', undefined, '-0.00', '1.234', '1234.50',
  ])
  assert.deepEqual(rows[2], { row: 3, ok: false, code: 'INVALID_GROUPING', index: 2 })
})
