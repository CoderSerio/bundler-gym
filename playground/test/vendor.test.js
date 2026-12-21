import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { rollup } from '@rollup/browser'
import { vendor, runVendor } from '../src/rollup-case.js'
import { parseConfig } from '../src/config.js'
import { migrateDraft } from '../src/paths.js'

test('03 业务变更复用依赖，依赖升级必须使缓存失效', async (t) => {
  // Node's fetch cannot load the local file: URL used by the browser distribution.
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(url.href, import.meta.resolve('@rollup/browser/dist/es/bindings_wasm_bg.wasm'))
    return new Response(readFileSync(url), { headers: { 'Content-Type': 'application/wasm' } })
  })
  async function check(source) {
    const { checks } = await runVendor(rollup, parseConfig(source))
    return checks.map((c) => c.pass)
  }
  assert.deepEqual(await check(vendor.starter), [false, true, false])
  assert.deepEqual(await check(vendor.solution), [true, true, true])
  assert.deepEqual(await check(vendor.solution.replace('vendor:', 'libs:')), [true, true, true])
  assert.deepEqual(
    await check(vendor.solution.replace("chunkFileNames: '[name]-[hash].js'", "chunkFileNames: 'vendor.js'")),
    [true, true, false],
  )

  const original =
    "{\n  input: 'src/index.js',\n" +
    "  output: { manualChunks: { lib: ['tiny-format'] }, entryFileNames: 'app/[hash].js', chunkFileNames: 'deps/[hash].js' }\n}"
  const nested = await runVendor(rollup, parseConfig(migrateDraft(original)))
  assert.deepEqual(await runVendor(rollup, parseConfig(original)), nested)
  for (const { files } of nested.builds) {
    assert.ok(files.some(({ path }) => path.startsWith('output/app/')))
    assert.ok(files.some(({ path }) => path.startsWith('output/deps/')))
  }
  await assert.rejects(runVendor(rollup, { output: { chunkFileNames: '../assets/[hash].js' } }), /output/)
})
