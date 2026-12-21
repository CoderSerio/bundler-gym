import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { before, test } from 'node:test'
import { rolldown } from '@rolldown/browser'
import { rollup } from '@rollup/browser'
import { build } from 'esbuild'
import { parseConfig } from '../src/config.js'
import { modernCases, runModern } from '../src/modern-cases.js'

const engines = { esbuild: build, Rollup: rollup, Rolldown: rolldown }
const cases = modernCases()
const run = (task, config) => runModern(engines[task.engine], task, config)
const passes = (result) => result.checks.map((check) => check.pass)
const accepted = [true, true, true]

before((t) => {
  // Rollup's browser distribution reads its WASM module with fetch, even under Node.
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(url.href, import.meta.resolve('@rollup/browser/dist/es/bindings_wasm_bg.wasm'))
    return new Response(readFileSync(url), { headers: { 'Content-Type': 'application/wasm' } })
  })
})

for (const task of cases.filter((item) => item.id === '06')) {
  test(task.engine + ' 06 两份产物都需要匹配模块语法，而且要复用宿主依赖', async () => {
    assert.deepEqual(passes(await run(task, parseConfig(task.starter))), [false, true, false])
    const config = parseConfig(task.solution)
    const result = await run(task, config)
    assert.deepEqual(passes(result), accepted)
    const [esm, cjs] = result.builds[0].files
    assert.match(esm.text, /from ['"]tiny-ui['"]/)
    assert.match(cjs.text, /require\(['"]tiny-ui['"]\)/)
    assert.doesNotMatch(esm.text + cjs.text, /<button>/)
    assert.deepEqual(passes(await run(task, { output: config.output })), [true, true, false])
    const reversed = config.output.map((output, i) => ({ ...output, format: config.output[1 - i].format }))
    assert.deepEqual(passes(await run(task, { ...config, output: reversed })), [false, false, true])
    await assert.rejects(run(task, { output: [config.output[0], config.output[0]] }), /同名/)
    await assert.rejects(run(task, { output: { entryFileNames: '../escape.mjs' } }), /output/)
  })
}

for (const task of cases.filter((item) => item.id === '07')) {
  test(task.engine + ' 07 旧语法、自动 JSX 和独立源码映射分别检查', async () => {
    assert.deepEqual(passes(await run(task, parseConfig(task.starter))), [false, false, false])
    const config = parseConfig(task.solution)
    const result = await run(task, config)
    assert.deepEqual(passes(result), accepted)
    const [js, map] = result.builds[0].files
    assert.match(js.text, /from ["']react\/jsx-runtime["']/)
    assert.doesNotMatch(js.text, /type Props|\?\.|\?\?/)
    assert.equal(JSON.parse(map.text).sourcesContent[0], task.files['src/ui/Title.tsx'])
    const options = config.transform ?? config
    options.target = 'esnext'
    assert.deepEqual(passes(await run(task, config)), [true, false, true])
    options.target = 'es2018'
    const output = config.output ?? config
    output.sourcemap = task.engine === 'Rolldown' ? 'hidden' : 'external'
    const hidden = await run(task, config)
    assert.equal(hidden.builds[0].files.length, 2)
    assert.deepEqual(passes(hidden), [true, true, false])
  })
}

test('esbuild 08 环境判断留到运行时，支持 Node 默认格式和外置全部包的等价解', async () => {
  const task = cases.find((item) => item.id === '08')
  assert.deepEqual(passes(await run(task, parseConfig(task.starter))), [false, false, false])
  const config = parseConfig(task.solution)
  const result = await run(task, config)
  assert.deepEqual(passes(result), accepted)
  assert.match(result.builds[0].files[0].text, /require\("tiny-html"\)/)
  assert.deepEqual(passes(await run(task, { platform: 'node', packages: 'external' })), accepted)
  assert.deepEqual(passes(await run(task, { platform: 'node', external: ['tiny-*'] })), accepted)
  assert.deepEqual(passes(await run(task, { platform: 'node', external: ['other'] })), [true, true, false])
  assert.deepEqual(passes(await run(task, { ...config, platform: 'browser' })), [true, false, true])
  await assert.rejects(run(task, { ...config, define: { 'process.env.NODE_ENV': '"production"' } }), /define/)
})
