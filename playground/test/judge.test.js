import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { readCases } from '../fixtures.mjs'
import { esbuildCases, runEsbuild } from '../src/esbuild-cases.js'
import { parseConfig } from '../src/config.js'

const tasks = esbuildCases(readCases())
for (const task of tasks) {
  test(task.id + ' 初始配置有待修复，参考配置满足全部验收项', async () => {
    const run = (text) => runEsbuild(build, task, parseConfig(text))
    const { checks } = await run(task.starter)
    assert.ok(checks.some((check) => !check.pass))
    const result = await run(task.solution)
    assert.equal(result.checks.length, task.checks.length)
    assert.ok(
      result.checks.every((check) => check.pass),
      JSON.stringify(result.checks),
    )
  })
}
test('允许不同的哈希命名，拒绝看起来像哈希的常量', async () => {
  const task = tasks[1]
  const compare = (entryNames) => runEsbuild(build, task, { ...parseConfig(task.starter), entryNames })
  const good = await compare('assets/app.[hash]')
  assert.deepEqual(
    good.checks.map((c) => c.pass),
    [true, true, true],
  )
  const fixed = await compare('assets/app.1234abcd')
  assert.deepEqual(
    fixed.checks.map((c) => c.pass),
    [true, false, true],
  )
})
test('不执行配置代码，拒绝题外字段', async () => {
  assert.throws(() => parseConfig('{ bundle: alert(1) }'))
  const task = tasks[2]
  await assert.rejects(
    runEsbuild(build, task, { ...parseConfig(task.solution), banner: { js: 'arbitrary' } }),
    /banner/,
  )
})
