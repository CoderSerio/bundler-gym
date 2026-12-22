import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rolldown } from '@rolldown/browser'
import { readCases } from '../fixtures.mjs'
import { parseConfig } from '../src/config.js'
import { rolldownCases, runRolldown } from '../src/rolldown-case.js'

const [page, cache, tree, split] = rolldownCases(readCases())
const run = (task, source) => runRolldown(rolldown, task, parseConfig(source))
const passes = (result) => result.checks.map(({ pass }) => pass)

test('Rolldown 00 只改文件名仍然超出预算，压缩后保留原始样式', async () => {
  assert.deepEqual(passes(await run(page, page.starter)), [false, false, false])
  const config = parseConfig(page.solution)
  config.output.minify = false
  assert.deepEqual(passes(await runRolldown(rolldown, page, config)), [true, true, false])
  const result = await run(page, page.solution)
  assert.deepEqual(passes(result), [true, true, true])
  const files = result.builds[0].files
  assert.equal(files.find((f) => f.path === 'output/bundle.css').text, page.files['src/styles.css'])
  assert.match(files.find((f) => f.path === 'output/bundle.js').text, /appendChild/)
})

test('Rolldown 01 按入口内容更新文件名，样式地址稳定', async () => {
  assert.deepEqual(passes(await run(cache, cache.starter)), [true, false, true])
  const result = await run(cache, cache.solution)
  assert.deepEqual(passes(result), [true, true, true])
  const short = await run(cache, cache.solution.replace('[hash]', '[hash:6]'))
  assert.ok(short.builds[0].files.some(({ path }) => /^output\/index-[\w-]{6}\.js$/.test(path)))
  const changed = result.builds[2].files
  assert.match(changed.find((f) => f.path.endsWith('.js')).text, /Build-Gym 2\.0/)
  assert.equal(changed.find((f) => f.path.endsWith('.css')).text, cache.files['src/styles.css'])
})

test('Rolldown 02 可区分未开启摇树与误删 CommonJS 日志', async () => {
  assert.deepEqual(passes(await run(tree, tree.starter)), [true, true, false])
  assert.deepEqual(passes(await run(tree, '{ treeshake: false }')), [true, false, true])
  const result = await run(tree, tree.solution)
  assert.deepEqual(passes(result), [true, true, true])
  assert.match(result.builds[0].files.find((f) => f.path.endsWith('.js')).text, /legacy-init/)
})

test('Rolldown 03 拆出依赖后还需要正确处理依赖升级', async () => {
  assert.deepEqual(passes(await run(split, split.starter)), [false, true, false])
  const config = parseConfig(split.solution)
  config.output.chunkFileNames = 'lib/[name].js'
  assert.deepEqual(passes(await runRolldown(rolldown, split, config)), [true, true, false])
  assert.deepEqual(passes(await run(split, split.solution)), [true, true, true])
})

test('Rolldown 校验配置字段、分组规则和目录', async () => {
  await assert.rejects(run(page, '{ output: { plugins: [] } }'), /plugins/)
  await assert.rejects(run(page, "{ output: { entryFileNames: '../bundle.js' } }"), /output/)
  await assert.rejects(
    run(split, "{ output: { codeSplitting: { groups: [{ name: 'lib', test: [] }] } } }"),
    /test/,
  )
  await assert.rejects(run(split, '{ output: { manualChunks: {} } }'), /manualChunks/)
})
