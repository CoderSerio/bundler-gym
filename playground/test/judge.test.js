import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { readCases } from '../fixtures.mjs'
import { esbuildCases, runEsbuild } from '../src/esbuild-cases.js'
import { parseConfig } from '../src/config.js'
import { migrateDraft } from '../src/paths.js'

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
  for (const { files } of good.builds) {
    assert.ok(files.every(({ path }) => path.startsWith('output/assets/app.')))
  }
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

test('旧模板保留编辑内容，迁移前后都在 output/ 构建', async () => {
  const body = "  // 我的缓存策略\n  bundle: true,\n  entryNames: 'js/[name].[hash]',\n}"
  const original = "{\n  entryPoints: ['src/index.js'],\n  outdir: 'dist',\n" + body
  const migrated = migrateDraft(original)
  assert.ok(migrated.endsWith(body))
  assert.equal(migrateDraft(migrated), migrated)
  const run = (text) => runEsbuild(build, tasks[1], parseConfig(text))
  const result = await run(migrated)
  assert.deepEqual(await run(original), result)
  assert.ok(result.builds.every(({ files }) => files.every(({ path }) => path.startsWith('output/js/'))))
})

test('00 也接受 outfile 单文件命名，并保留旧版路径的等价解', async () => {
  for (const outfile of ['bundle.js', 'output/bundle.js', 'dist/bundle.js']) {
    const result = await runEsbuild(build, tasks[0], { outfile, bundle: true, minify: true })
    assert.ok(result.checks.every((item) => item.pass))
  }
})

test('模板展开后也不能跳出 output/', async () => {
  await assert.rejects(runEsbuild(build, tasks[1], { bundle: true, entryNames: '[dir]../[name]' }), /output/)
})
test('不执行配置代码，拒绝题外字段', async () => {
  assert.throws(() => parseConfig('{ bundle: alert(1) }'))
  const task = tasks[2]
  await assert.rejects(
    runEsbuild(build, task, { ...parseConfig(task.solution), banner: { js: 'arbitrary' } }),
    /banner/,
  )
})
