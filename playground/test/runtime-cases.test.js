import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { before, test } from 'node:test'
import { parseConfig } from '../src/config.js'
import { advancedCases, runAdvanced } from '../src/advanced-cases.js'
import { runtimeCases, runRuntime } from '../src/runtime-cases.js'
import { buildWebpackBrowser } from '../webpack-browser.mjs'

const [runtime, migration, remote] = runtimeCases().filter((task) => task.engine === 'webpack')
let engine
before(async () => {
  const dir = await mkdtemp(join(tmpdir(), 'gym-runtime-'))
  try {
    const file = join(dir, 'webpack.mjs')
    await writeFile(file, await buildWebpackBrowser())
    engine = await import(pathToFileURL(file))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

async function check(task, source) {
  const { checks } = await runRuntime(engine, task, parseConfig(source))
  return checks.map(({ pass }) => pass)
}

test('04 抽离运行时后，全局哈希仍会导致缓存失效', async () => {
  assert.deepEqual(await check(runtime, runtime.starter), [false, true, false])
  assert.deepEqual(await check(runtime, runtime.solution.replace('contenthash', 'fullhash')), [
    true,
    true,
    false,
  ])
  assert.deepEqual(await check(runtime, runtime.solution.replace('.[contenthash:8]', '')), [
    true,
    false,
    true,
  ])
  assert.deepEqual(await check(runtime, runtime.solution), [true, true, true])
  const alternate = runtime.solution
    .replace("'single'", "{ name: 'startup' }")
    .replace('[name]', 'assets/[name]')
  const result = await runRuntime(engine, runtime, parseConfig(alternate))
  assert.ok(result.checks.every(({ pass }) => pass))
  for (const { files } of result.builds) {
    assert.ok(files.some(({ path }) => path.startsWith('output/assets/startup.')))
  }
})

test('05 检查独立映射、调试精度和源码内容，兼容两种行级映射', async () => {
  const devtool = (name) => check(migration, migration.solution.replace('cheap-module-source-map', name))
  assert.deepEqual(await check(migration, migration.starter), [false, true, false])
  assert.deepEqual(await devtool('hidden-cheap-source-map'), [true, false, true])
  assert.deepEqual(await devtool('nosources-cheap-source-map'), [true, true, false])
  assert.deepEqual(await devtool('cheap-source-map'), [true, true, true])
  assert.deepEqual(await check(migration, migration.solution), [true, true, true])
})

test('09 公开名匹配但文件指向另一个组件时不能通过', async () => {
  assert.deepEqual(await check(remote, remote.starter), [false, false, false])
  assert.deepEqual(await check(remote, remote.solution.replace('src/RemoteButton.js', 'src/Badge.js')), [
    true,
    true,
    false,
  ])
  assert.deepEqual(await check(remote, remote.solution.replace("'./RemoteButton'", "'./Button'")), [
    true,
    true,
    false,
  ])
  assert.deepEqual(await check(remote, remote.solution), [true, true, true])
  assert.deepEqual(await check(remote, remote.solution.replace('src/RemoteButton.js', 'src/RemoteButton')), [
    true,
    true,
    true,
  ])
})

test('在调用编译器之前拦截自定义插件、越界路径和题目外的模块', async () => {
  await assert.rejects(runRuntime(null, runtime, { output: { filename: '../escape.js' } }), /output/)
  await assert.rejects(runRuntime(null, migration, { plugins: [] }), /plugins/)
  await assert.rejects(runRuntime(null, migration, { devtool: 'eval' }), /devtool/)
  const config = parseConfig(remote.solution)
  await assert.rejects(runRuntime(null, remote, { ...config, filename: '../escape.js' }), /output/)
  await assert.rejects(
    runRuntime(null, remote, { ...config, exposes: { './Button': './missing.js' } }),
    /模块路径/,
  )
  await assert.rejects(runRuntime(null, remote, { ...config, remotes: {} }), /remotes/)
})

const [dependencies, messages] = advancedCases().filter((task) => task.engine === 'webpack')

test('10 单独修复循环依赖或幽灵依赖时，另一项仍须失败', async () => {
  const run = async (source) => {
    const { checks } = await runAdvanced(engine, dependencies, parseConfig(source))
    return checks.map(({ pass }) => pass)
  }
  assert.deepEqual(await run(dependencies.starter), [false, false, true])
  assert.deepEqual(await run(dependencies.starter.replace('./a.js', './shared.js')), [false, true, true])
  assert.deepEqual(await run(dependencies.solution.replace('./shared.js', './a.js')), [true, false, true])
  assert.deepEqual(await run(dependencies.solution), [true, true, true])
  await assert.rejects(run(dependencies.solution.replace('./chunk.js', '../chunk.js')), /lodash/)
})

test('11 单独改名不能消除调试文案，生产构建从脚本和插件清单中同时移除该文案', async () => {
  const run = async (source) => {
    const { checks, builds } = await runAdvanced(engine, messages, parseConfig(source))
    const file = builds[0].files.find(({ path }) => path === 'output/i18n.keys.json')
    return [checks.map(({ pass }) => pass), JSON.parse(file.text)]
  }
  const debug = ['cart.add', 'debug.panel', 'shop.title']
  assert.deepEqual(await run(messages.starter), [[false, false, false], debug])
  assert.deepEqual(await run(messages.starter.replace('[name]', 'app')), [[true, false, false], debug])
  assert.deepEqual(await run(messages.solution), [
    [true, true, true],
    ['cart.add', 'shop.title'],
  ])
  await assert.rejects(run('{ plugins: [] }'), /plugins/)
})
