import { before, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { rollup } from '@rollup/browser'
import { readCases } from '../fixtures.mjs'
import { parseConfig } from '../src/config.js'
import { rollupCases, runRollup } from '../src/rollup-more.js'

const [cache, tree] = rollupCases(readCases())
const run = (task, source) => runRollup(rollup, task, parseConfig(source))
const passes = (result) => result.checks.map(({ pass }) => pass)

// Node cannot fetch file: URLs. Load the browser package's own WASM instead.
before((t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(url.href, import.meta.resolve('@rollup/browser/dist/es/bindings_wasm_bg.wasm'))
    return new Response(readFileSync(url), { headers: { 'Content-Type': 'application/wasm' } })
  })
})

test('Rollup 01 区分脚本与样式，按实际内容验证各轮文件名', async () => {
  assert.deepEqual(passes(await run(cache, cache.starter)), [true, false, true])
  assert.deepEqual(passes(await run(cache, cache.solution)), [true, true, true])
  const result = await runRollup(rollup, cache, {
    output: { entryFileNames: 'js/[hash:9].mjs', assetFileNames: 'css/[name][extname]' },
  })
  assert.deepEqual(passes(result), [true, true, true])
  assert.equal(result.builds.length, 3)
  for (const { files } of result.builds) {
    assert.ok(files.some(({ path }) => /^output\/js\/[\w-]{9}\.mjs$/.test(path)))
    const css = files.find(({ path }) => path === 'output/css/styles.css')
    assert.equal(css.text, cache.files['src/styles.css'])
  }
})

test('Rollup 02 区分关闭优化、过度优化和保留副作用', async () => {
  assert.deepEqual(passes(await run(tree, tree.starter)), [true, true, false])
  assert.deepEqual(passes(await run(tree, '{ treeshake: false }')), [true, false, true])
  const result = await run(tree, tree.solution)
  assert.deepEqual(passes(result), [true, true, true])
  const js = result.builds[0].files.find(({ path }) => path.endsWith('.js'))
  assert.match(js.text, /legacy-init/)
  assert.doesNotMatch(js.text, /require\(|module\.exports/)
})

test('Rollup 两关分别校验字段范围、类型及路径', async () => {
  await assert.rejects(run(cache, "{ output: { entryFileNames: '../escape.js' } }"), /output/)
  await assert.rejects(run(cache, "{ output: { banner: 'unexpected' } }"), /banner/)
  await assert.rejects(run(tree, "{ treeshake: { manualPureFunctions: 'console.log' } }"), /数组/)
  await assert.rejects(run(tree, '{ plugins: [] }'), /plugins/)
})
