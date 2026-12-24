import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readCases } from '../fixtures.mjs'
import { catalog } from '../src/catalog.js'
import { fieldNotes, fieldsOf } from '../src/field-notes.js'

test('每个练习列出的字段都有速查说明', () => {
  for (const task of catalog(readCases()).variants) {
    const explained = new Set(fieldNotes(task).map(([key]) => key))
    const missing = fieldsOf(task)
      .map((field) => field.replace('[]', ''))
      .filter((field) => !explained.has(field))
    assert.deepEqual(missing, [], task.id + ' ' + task.engine)
  }
})
